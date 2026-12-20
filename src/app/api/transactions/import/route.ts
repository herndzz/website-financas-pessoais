import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { importTransactionsSchema } from "@/lib/validators";
import { attachAuthCookies, resolveApiSession } from "@/server/auth/session";
import { AppError, assertSameOrigin, handleApiError, parseJsonBody } from "@/server/http";
import { bulkImportTransactions } from "@/server/services/transaction-service";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await resolveApiSession(request);
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Faça login para importar transações.");
    }

    const body = await parseJsonBody(request);
    const { transactions } = importTransactionsSchema.parse(body);

    const result = await bulkImportTransactions(getDb(), session.user.id, transactions);
    const response = NextResponse.json(result, { status: 201 });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
