import { eq } from "drizzle-orm";
import type { AppDatabase } from "@/db";
import { users } from "@/db/schema";
import { ensureDemoUserSeeded } from "@/db/seed";
import type { LoginInput, RegisterInput } from "@/lib/validators";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, type AuthenticatedUser, type SessionTokens } from "@/server/auth/session";
import { AppError } from "@/server/http";

export interface AuthSessionMeta {
  userAgent?: string | null;
  ipAddress?: string | null;
}

export interface AuthResult {
  user: AuthenticatedUser;
  tokens: SessionTokens;
}

// Hash dummy usado quando o e-mail não existe, reduzindo diferença de latência no login
const DUMMY_PASSWORD_HASH =
  "scrypt$00000000000000000000000000000000$000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000";

function toPublicUser(row: {
  id: string;
  name: string;
  email: string;
  isDemo: boolean;
  createdAt: Date;
}): AuthenticatedUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    isDemo: row.isDemo,
    createdAt: row.createdAt,
  };
}

export async function registerUser(
  db: AppDatabase,
  input: RegisterInput,
  meta: AuthSessionMeta = {}
): Promise<AuthResult> {
  const email = input.email.toLowerCase().trim();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    throw new AppError(
      409,
      "EMAIL_ALREADY_EXISTS",
      "Já existe uma conta cadastrada com este e-mail."
    );
  }

  const passwordHash = await hashPassword(input.password);

  const [created] = await db
    .insert(users)
    .values({
      name: input.name.trim(),
      email,
      passwordHash,
      isDemo: false,
    })
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      isDemo: users.isDemo,
      createdAt: users.createdAt,
    });

  if (!created) {
    throw new AppError(500, "USER_CREATION_FAILED", "Não foi possível criar a conta.");
  }

  const tokens = await createSession(db, {
    userId: created.id,
    userAgent: meta.userAgent,
    ipAddress: meta.ipAddress,
  });

  return {
    user: toPublicUser(created),
    tokens,
  };
}

export async function loginUser(
  db: AppDatabase,
  input: LoginInput,
  meta: AuthSessionMeta = {}
): Promise<AuthResult> {
  const email = input.email.toLowerCase().trim();

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (!user) {
    await verifyPassword(input.password, DUMMY_PASSWORD_HASH);
    throw new AppError(401, "INVALID_CREDENTIALS", "E-mail ou senha incorretos.");
  }

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "E-mail ou senha incorretos.");
  }

  const tokens = await createSession(db, {
    userId: user.id,
    userAgent: meta.userAgent,
    ipAddress: meta.ipAddress,
  });

  return {
    user: toPublicUser(user),
    tokens,
  };
}

export async function loginDemoUser(
  db: AppDatabase,
  meta: AuthSessionMeta = {}
): Promise<AuthResult> {
  const demoUser = await ensureDemoUserSeeded(db);

  const tokens = await createSession(db, {
    userId: demoUser.id,
    userAgent: meta.userAgent,
    ipAddress: meta.ipAddress,
  });

  return {
    user: toPublicUser(demoUser),
    tokens,
  };
}
