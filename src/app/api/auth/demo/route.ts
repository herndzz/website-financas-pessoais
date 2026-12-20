import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { AUTH_RATE_LIMITS, buildRateLimitHeaders, checkRateLimit } from "@/server/auth/rate-limit";
import { attachAuthCookies } from "@/server/auth/session";
import { assertSameOrigin, getClientIp, handleApiError } from "@/server/http";
import { loginDemoUser } from "@/server/services/auth-service";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const ip = getClientIp(request);
    const rl = checkRateLimit(ip, AUTH_RATE_LIMITS.demo);
    const rlHeaders = buildRateLimitHeaders(rl);

    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: `Muitas requisições de acesso demo. Aguarde ${rl.retryAfterSeconds}s.`,
          },
        },
        { status: 429, headers: rlHeaders }
      );
    }

    const { user, tokens } = await loginDemoUser(getDb(), {
      userAgent: request.headers.get("user-agent"),
      ipAddress: ip,
    });

    const response = NextResponse.json({ user }, { status: 200, headers: rlHeaders });
    attachAuthCookies(response, tokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
