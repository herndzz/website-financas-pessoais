import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AUTH_RATE_LIMITS, buildRateLimitHeaders, checkRateLimit } from "@/server/auth/rate-limit";
import {
  attachAuthCookies,
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  rotateRefreshSession,
} from "@/server/auth/session";
import { assertSameOrigin, getClientIp, handleApiError } from "@/server/http";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const ip = getClientIp(request);
    const rl = checkRateLimit(ip, AUTH_RATE_LIMITS.refresh);
    const rlHeaders = buildRateLimitHeaders(rl);

    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: `Limite de renovação atingido. Aguarde ${rl.retryAfterSeconds}s.`,
          },
        },
        { status: 429, headers: rlHeaders }
      );
    }

    const cookieStore = await cookies();
    const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;

    if (!refreshToken) {
      const res = NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Sessão expirada. Faça login novamente." } },
        { status: 401, headers: rlHeaders }
      );
      clearAuthCookies(res);
      return res;
    }

    const rotated = await rotateRefreshSession(getDb(), refreshToken, {
      userAgent: request.headers.get("user-agent"),
      ipAddress: ip,
    });

    if (!rotated) {
      const res = NextResponse.json(
        {
          error: {
            code: "SESSION_REVOKED",
            message: "Sessão inválida ou expirada. Faça login novamente.",
          },
        },
        { status: 401, headers: rlHeaders }
      );
      clearAuthCookies(res);
      return res;
    }

    const response = NextResponse.json({ user: rotated.user }, { status: 200, headers: rlHeaders });
    attachAuthCookies(response, rotated.tokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
