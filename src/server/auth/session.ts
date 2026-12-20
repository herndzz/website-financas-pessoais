import { createHmac, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getDb, type AppDatabase } from "@/db";
import { sessions, users } from "@/db/schema";

export const ACCESS_COOKIE_NAME = "fp_access_token";
export const REFRESH_COOKIE_NAME = "fp_refresh_token";

export const ACCESS_TTL_SECONDS = 15 * 60; // 15 minutos
export const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 dias

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  isDemo: boolean;
  createdAt: Date;
}

export interface SessionTokens {
  sessionId: string;
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: Date;
  refreshExpiresAt: Date;
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET deve ser definida em produção com pelo menos 32 caracteres.");
  }
  return "dev-only-fallback-auth-secret-change-in-production-0123456789";
}

export function hashSessionToken(rawToken: string): string {
  return createHmac("sha256", getAuthSecret()).update(rawToken).digest("hex");
}

function generateOpaqueToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function createSession(
  db: AppDatabase,
  params: { userId: string; userAgent?: string | null; ipAddress?: string | null }
): Promise<SessionTokens> {
  const accessToken = generateOpaqueToken();
  const refreshToken = generateOpaqueToken();

  const now = Date.now();
  const accessExpiresAt = new Date(now + ACCESS_TTL_SECONDS * 1000);
  const refreshExpiresAt = new Date(now + REFRESH_TTL_SECONDS * 1000);

  const [created] = await db
    .insert(sessions)
    .values({
      userId: params.userId,
      accessTokenHash: hashSessionToken(accessToken),
      refreshTokenHash: hashSessionToken(refreshToken),
      accessExpiresAt,
      refreshExpiresAt,
      userAgent: params.userAgent?.slice(0, 255) ?? null,
      ipAddress: params.ipAddress?.slice(0, 64) ?? null,
    })
    .returning({ id: sessions.id });

  if (!created) {
    throw new Error("Falha ao persistir sessão de autenticação.");
  }

  return {
    sessionId: created.id,
    accessToken,
    refreshToken,
    accessExpiresAt,
    refreshExpiresAt,
  };
}

export async function getUserByAccessToken(
  db: AppDatabase,
  rawAccessToken: string
): Promise<AuthenticatedUser | null> {
  if (!rawAccessToken) return null;

  const tokenHash = hashSessionToken(rawAccessToken);
  const now = new Date();

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      isDemo: users.isDemo,
      createdAt: users.createdAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.accessTokenHash, tokenHash),
        isNull(sessions.revokedAt),
        gt(sessions.accessExpiresAt, now)
      )
    )
    .limit(1);

  return rows[0] ?? null;
}

/**
 * Rotaciona o refresh token de forma segura:
 * - Se o refresh token já foi revogado (suspeita de roubo/reuso), revoga todas as sessões do usuário.
 * - Caso válido, revoga a sessão anterior e emite novo par access + refresh atomicamente.
 */
export async function rotateRefreshSession(
  db: AppDatabase,
  rawRefreshToken: string,
  meta: { userAgent?: string | null; ipAddress?: string | null }
): Promise<{ user: AuthenticatedUser; tokens: SessionTokens } | null> {
  if (!rawRefreshToken) return null;

  const tokenHash = hashSessionToken(rawRefreshToken);
  const now = new Date();

  const [existing] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.refreshTokenHash, tokenHash))
    .limit(1);

  if (!existing) {
    return null;
  }

  // Detecção de reuso de refresh token revogado
  if (existing.revokedAt !== null) {
    await db
      .update(sessions)
      .set({ revokedAt: now })
      .where(and(eq(sessions.userId, existing.userId), isNull(sessions.revokedAt)));
    return null;
  }

  if (existing.refreshExpiresAt <= now) {
    await db.update(sessions).set({ revokedAt: now }).where(eq(sessions.id, existing.id));
    return null;
  }

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      isDemo: users.isDemo,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, existing.userId))
    .limit(1);

  if (!user) {
    return null;
  }

  const accessToken = generateOpaqueToken();
  const refreshToken = generateOpaqueToken();
  const accessExpiresAt = new Date(now.getTime() + ACCESS_TTL_SECONDS * 1000);
  const refreshExpiresAt = new Date(now.getTime() + REFRESH_TTL_SECONDS * 1000);

  const createdSession = await db.transaction(async (tx) => {
    await tx.update(sessions).set({ revokedAt: now }).where(eq(sessions.id, existing.id));

    const [inserted] = await tx
      .insert(sessions)
      .values({
        userId: user.id,
        accessTokenHash: hashSessionToken(accessToken),
        refreshTokenHash: hashSessionToken(refreshToken),
        accessExpiresAt,
        refreshExpiresAt,
        userAgent: meta.userAgent?.slice(0, 255) ?? existing.userAgent,
        ipAddress: meta.ipAddress?.slice(0, 64) ?? existing.ipAddress,
      })
      .returning({ id: sessions.id });

    return inserted;
  });

  if (!createdSession) {
    return null;
  }

  return {
    user,
    tokens: {
      sessionId: createdSession.id,
      accessToken,
      refreshToken,
      accessExpiresAt,
      refreshExpiresAt,
    },
  };
}

export async function revokeSessionByTokens(
  db: AppDatabase,
  rawAccessToken?: string | null,
  rawRefreshToken?: string | null
): Promise<void> {
  const now = new Date();
  if (rawAccessToken) {
    await db
      .update(sessions)
      .set({ revokedAt: now })
      .where(eq(sessions.accessTokenHash, hashSessionToken(rawAccessToken)));
  }
  if (rawRefreshToken) {
    await db
      .update(sessions)
      .set({ revokedAt: now })
      .where(eq(sessions.refreshTokenHash, hashSessionToken(rawRefreshToken)));
  }
}

export function attachAuthCookies(response: NextResponse, tokens: SessionTokens): void {
  const isProd = process.env.NODE_ENV === "production";

  response.cookies.set(ACCESS_COOKIE_NAME, tokens.accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: ACCESS_TTL_SECONDS,
  });

  response.cookies.set(REFRESH_COOKIE_NAME, tokens.refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: REFRESH_TTL_SECONDS,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  const isProd = process.env.NODE_ENV === "production";
  const base = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProd,
    path: "/",
    maxAge: 0,
  };
  response.cookies.set(ACCESS_COOKIE_NAME, "", base);
  response.cookies.set(REFRESH_COOKIE_NAME, "", base);
}

/**
 * Obtém o usuário autenticado atual a partir dos cookies HttpOnly da requisição Next.js.
 * Nunca aceita userId vindo do cliente.
 */
export async function getCurrentSessionUser(
  db: AppDatabase = getDb()
): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (!accessToken) {
    return null;
  }
  return getUserByAccessToken(db, accessToken);
}

/**
 * Resolve o usuário autenticado para Route Handlers (tenta access token;
 * se ausente/expirado e houver refresh cookie válido, rotaciona silenciosamente
 * devolvendo `refreshedTokens` para o caller anexar nos cookies da resposta).
 */
export async function resolveApiSession(
  request: Request,
  db: AppDatabase = getDb()
): Promise<{
  user: AuthenticatedUser;
  refreshedTokens?: SessionTokens;
} | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;

  if (accessToken) {
    const user = await getUserByAccessToken(db, accessToken);
    if (user) {
      return { user };
    }
  }

  const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
  if (!refreshToken) {
    return null;
  }

  const rotated = await rotateRefreshSession(db, refreshToken, {
    userAgent: request.headers.get("user-agent"),
    ipAddress: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  });

  if (!rotated) {
    return null;
  }

  return {
    user: rotated.user,
    refreshedTokens: rotated.tokens,
  };
}
