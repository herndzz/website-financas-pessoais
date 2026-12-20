import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { goalCreateSchema } from "@/lib/validators";
import { attachAuthCookies, resolveApiSession } from "@/server/auth/session";
import { AppError, assertSameOrigin, handleApiError, parseJsonBody } from "@/server/http";
import { createGoal, listGoals } from "@/server/services/goal-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await resolveApiSession(request);
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Faça login para visualizar suas metas.");
    }

    const goals = await listGoals(getDb(), session.user.id);
    const response = NextResponse.json({ goals }, { status: 200 });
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
      throw new AppError(401, "UNAUTHORIZED", "Faça login para criar metas financeiras.");
    }

    const body = await parseJsonBody(request);
    const input = goalCreateSchema.parse(body);

    const goal = await createGoal(getDb(), session.user.id, input);
    const response = NextResponse.json({ goal }, { status: 201 });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
