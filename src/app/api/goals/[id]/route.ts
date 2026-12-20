import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { goalUpdateSchema } from "@/lib/validators";
import { attachAuthCookies, resolveApiSession } from "@/server/auth/session";
import { AppError, assertSameOrigin, handleApiError, parseJsonBody } from "@/server/http";
import { deleteGoal, getGoalById, updateGoal } from "@/server/services/goal-service";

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
    const goal = await getGoalById(getDb(), session.user.id, id);
    const response = NextResponse.json({ goal }, { status: 200 });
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
    const input = goalUpdateSchema.parse(body);

    const goal = await updateGoal(getDb(), session.user.id, id, input);
    const response = NextResponse.json({ goal }, { status: 200 });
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
    await deleteGoal(getDb(), session.user.id, id);
    const response = NextResponse.json({ ok: true }, { status: 200 });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
