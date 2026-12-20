import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { AppDatabase } from "@/db";
import { goalContributions, goals, type GoalContributionRow, type GoalRow } from "@/db/schema";
import { calculateGoalProgress } from "@/lib/money";
import type { GoalContributionInput, GoalCreateInput, GoalUpdateInput } from "@/lib/validators";
import { AppError } from "@/server/http";

export interface GoalWithMetrics extends GoalRow {
  progressPercent: number;
  remainingCents: number;
  isCompleted: boolean;
  contributions: GoalContributionRow[];
}

function enrichGoal(goal: GoalRow, contributions: GoalContributionRow[]): GoalWithMetrics {
  const remainingCents = Math.max(0, goal.targetCents - goal.currentCents);
  const progressPercent = calculateGoalProgress(goal.currentCents, goal.targetCents);

  return {
    ...goal,
    progressPercent,
    remainingCents,
    isCompleted: goal.currentCents >= goal.targetCents,
    contributions,
  };
}

export async function listGoals(db: AppDatabase, userId: string): Promise<GoalWithMetrics[]> {
  const userGoals = await db
    .select()
    .from(goals)
    .where(eq(goals.userId, userId))
    .orderBy(desc(goals.createdAt));

  if (userGoals.length === 0) {
    return [];
  }

  const goalIds = userGoals.map((g) => g.id);
  const allContributions = await db
    .select()
    .from(goalContributions)
    .where(and(eq(goalContributions.userId, userId), inArray(goalContributions.goalId, goalIds)))
    .orderBy(desc(goalContributions.date), desc(goalContributions.createdAt));

  const byGoal = new Map<string, GoalContributionRow[]>();
  for (const contrib of allContributions) {
    const list = byGoal.get(contrib.goalId) ?? [];
    list.push(contrib);
    byGoal.set(contrib.goalId, list);
  }

  return userGoals.map((goal) => enrichGoal(goal, byGoal.get(goal.id) ?? []));
}

export async function getGoalById(
  db: AppDatabase,
  userId: string,
  goalId: string
): Promise<GoalWithMetrics> {
  const [goal] = await db
    .select()
    .from(goals)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
    .limit(1);

  if (!goal) {
    throw new AppError(404, "GOAL_NOT_FOUND", "Meta financeira não encontrada.");
  }

  const contributions = await db
    .select()
    .from(goalContributions)
    .where(and(eq(goalContributions.goalId, goal.id), eq(goalContributions.userId, userId)))
    .orderBy(desc(goalContributions.date), desc(goalContributions.createdAt));

  return enrichGoal(goal, contributions);
}

export async function createGoal(
  db: AppDatabase,
  userId: string,
  input: GoalCreateInput
): Promise<GoalWithMetrics> {
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(goals)
      .values({
        userId,
        title: input.title,
        targetCents: input.targetCents,
        currentCents: input.currentCents ?? 0,
        category: input.category ?? "emergencia",
        targetDate: input.targetDate ?? null,
        notes: input.notes ?? "",
      })
      .returning();

    if (!created) {
      throw new AppError(500, "GOAL_CREATE_FAILED", "Não foi possível criar a meta financeira.");
    }

    const contributions: GoalContributionRow[] = [];
    if ((input.currentCents ?? 0) > 0) {
      const [initialContrib] = await tx
        .insert(goalContributions)
        .values({
          goalId: created.id,
          userId,
          amountCents: input.currentCents,
          date: new Date().toISOString().slice(0, 10),
          note: "Saldo inicial da meta",
        })
        .returning();

      if (initialContrib) {
        contributions.push(initialContrib);
      }
    }

    return enrichGoal(created, contributions);
  });
}

export async function updateGoal(
  db: AppDatabase,
  userId: string,
  goalId: string,
  input: GoalUpdateInput
): Promise<GoalWithMetrics> {
  const patch: Partial<typeof goals.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) patch.title = input.title;
  if (input.targetCents !== undefined) patch.targetCents = input.targetCents;
  if (input.category !== undefined) patch.category = input.category;
  if (input.targetDate !== undefined) patch.targetDate = input.targetDate;
  if (input.notes !== undefined) patch.notes = input.notes;

  const [updated] = await db
    .update(goals)
    .set(patch)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
    .returning();

  if (!updated) {
    throw new AppError(404, "GOAL_NOT_FOUND", "Meta financeira não encontrada.");
  }

  const contributions = await db
    .select()
    .from(goalContributions)
    .where(and(eq(goalContributions.goalId, goalId), eq(goalContributions.userId, userId)))
    .orderBy(desc(goalContributions.date), desc(goalContributions.createdAt));

  return enrichGoal(updated, contributions);
}

export async function deleteGoal(db: AppDatabase, userId: string, goalId: string): Promise<void> {
  const deleted = await db
    .delete(goals)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
    .returning({ id: goals.id });

  if (deleted.length === 0) {
    throw new AppError(404, "GOAL_NOT_FOUND", "Meta financeira não encontrada.");
  }
}

export async function addGoalContribution(
  db: AppDatabase,
  userId: string,
  goalId: string,
  input: GoalContributionInput
): Promise<{ goal: GoalWithMetrics; contribution: GoalContributionRow }> {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(goals)
      .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
      .limit(1);

    if (!existing) {
      throw new AppError(404, "GOAL_NOT_FOUND", "Meta financeira não encontrada.");
    }

    const [contribution] = await tx
      .insert(goalContributions)
      .values({
        goalId,
        userId,
        amountCents: input.amountCents,
        date: input.date,
        note: input.note ?? "",
      })
      .returning();

    const [updatedGoal] = await tx
      .update(goals)
      .set({
        currentCents: sql`${goals.currentCents} + ${input.amountCents}`,
        updatedAt: new Date(),
      })
      .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
      .returning();

    if (!contribution || !updatedGoal) {
      throw new AppError(500, "CONTRIBUTION_FAILED", "Falha ao registrar aporte na meta.");
    }

    const contributions = await tx
      .select()
      .from(goalContributions)
      .where(and(eq(goalContributions.goalId, goalId), eq(goalContributions.userId, userId)))
      .orderBy(desc(goalContributions.date), desc(goalContributions.createdAt));

    return {
      goal: enrichGoal(updatedGoal, contributions),
      contribution,
    };
  });
}
