import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { transactionUpdateSchema } from "@/lib/validators";
import { attachAuthCookies, resolveApiSession } from "@/server/auth/session";
import { AppError, assertSameOrigin, handleApiError, parseJsonBody } from "@/server/http";
import {
  deleteTransaction,
  getTransactionById,
  updateTransaction,
} from "@/server/services/transaction-service";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const session = await resolveApiSession(request);
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Autenticação necessária.");
    }

    const { id } = await params;
    const transaction = await getTransactionById(getDb(), session.user.id, id);
    const response = NextResponse.json({ transaction }, { status: 200 });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    assertSameOrigin(request);
    const session = await resolveApiSession(request);
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Autenticação necessária.");
    }

    const { id } = await params;
    const body = await parseJsonBody(request);
    const input = transactionUpdateSchema.parse(body);

    const transaction = await updateTransaction(getDb(), session.user.id, id, input);
    const response = NextResponse.json({ transaction }, { status: 200 });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    assertSameOrigin(request);
    const session = await resolveApiSession(request);
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Autenticação necessária.");
    }

    const { id } = await params;
    await deleteTransaction(getDb(), session.user.id, id);
    const response = NextResponse.json({ ok: true }, { status: 200 });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
