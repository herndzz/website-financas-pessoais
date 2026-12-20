import { NextResponse } from "next/server";
import { attachAuthCookies, resolveApiSession } from "@/server/auth/session";
import { handleApiError } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const resolved = await resolveApiSession(request);
    if (!resolved) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Autenticação necessária." } },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ user: resolved.user }, { status: 200 });
    if (resolved.refreshedTokens) {
      attachAuthCookies(response, resolved.refreshedTokens);
    }
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
