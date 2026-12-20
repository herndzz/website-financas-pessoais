import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { reportQuerySchema } from "@/lib/validators";
import { attachAuthCookies, resolveApiSession } from "@/server/auth/session";
import { AppError, handleApiError } from "@/server/http";
import { getFinancialReport } from "@/server/services/report-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await resolveApiSession(request);
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Faça login para visualizar seus relatórios.");
    }

    const { searchParams } = new URL(request.url);
    const query = reportQuerySchema.parse({
      months: searchParams.get("months") ?? undefined,
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
    });

    const report = await getFinancialReport(getDb(), session.user.id, query);
    const response = NextResponse.json(report, { status: 200 });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
