import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { transactionCreateSchema, transactionQuerySchema } from "@/lib/validators";
import { attachAuthCookies, resolveApiSession } from "@/server/auth/session";
import { AppError, assertSameOrigin, handleApiError, parseJsonBody } from "@/server/http";
import { createTransaction, listTransactions } from "@/server/services/transaction-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await resolveApiSession(request);
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Faça login para acessar suas transações.");
    }

    const { searchParams } = new URL(request.url);
    const query = transactionQuerySchema.parse({
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
      type: searchParams.get("type") || undefined,
      category: searchParams.get("category") || undefined,
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
      search: searchParams.get("search") || undefined,
    });

    const data = await listTransactions(getDb(), session.user.id, query);
    const response = NextResponse.json(data, { status: 200 });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const session = await resolveApiSession(request);
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Faça login para registrar transações.");
    }

    const body = await parseJsonBody(request);
    const input = transactionCreateSchema.parse(body);

    const transaction = await createTransaction(getDb(), session.user.id, input);
    const response = NextResponse.json({ transaction }, { status: 201 });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
