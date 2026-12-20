import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { goalContributionSchema } from "@/lib/validators";
import { attachAuthCookies, resolveApiSession } from "@/server/auth/session";
import { AppError, assertSameOrigin, handleApiError, parseJsonBody } from "@/server/http";
import { addGoalContribution } from "@/server/services/goal-service";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: RouteParams) {
  try {
    assertSameOrigin(request);
    const session = await resolveApiSession(request);
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Faça login para registrar aportes.");
    }

    const { id } = await params;
    const body = await parseJsonBody(request);
    const input = goalContributionSchema.parse(body);

    const result = await addGoalContribution(getDb(), session.user.id, id, input);
    const response = NextResponse.json(result, { status: 201 });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
