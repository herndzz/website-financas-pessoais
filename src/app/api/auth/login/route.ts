import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { loginSchema } from "@/lib/validators";
import { AUTH_RATE_LIMITS, buildRateLimitHeaders, checkRateLimit } from "@/server/auth/rate-limit";
import { attachAuthCookies } from "@/server/auth/session";
import { assertSameOrigin, getClientIp, handleApiError, parseJsonBody } from "@/server/http";
import { loginUser } from "@/server/services/auth-service";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const ip = getClientIp(request);
    const rl = checkRateLimit(ip, AUTH_RATE_LIMITS.login);
    const rlHeaders = buildRateLimitHeaders(rl);

    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: `Muitas tentativas de login. Aguarde ${rl.retryAfterSeconds}s e tente novamente.`,
          },
        },
        { status: 429, headers: rlHeaders }
      );
    }

    const body = await parseJsonBody(request);
    const input = loginSchema.parse(body);

    const { user, tokens } = await loginUser(getDb(), input, {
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
