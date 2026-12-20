import { and, count, desc, eq, gte, ilike, lte, or, sql, type SQL } from "drizzle-orm";
import type { AppDatabase } from "@/db";
import { transactions, type TransactionRow } from "@/db/schema";
import type {
  TransactionCreateInput,
  TransactionQueryInput,
  TransactionUpdateInput,
} from "@/lib/validators";
import { AppError } from "@/server/http";

export interface TransactionListResult {
  items: TransactionRow[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
  summary: {
    incomeCents: number;
    expenseCents: number;
    balanceCents: number;
  };
}

function buildFilterConditions(
  userId: string,
  filters: Pick<TransactionQueryInput, "type" | "category" | "from" | "to" | "search">
): SQL[] {
  const conditions: SQL[] = [eq(transactions.userId, userId)];

  if (filters.type) {
    conditions.push(eq(transactions.type, filters.type));
  }
  if (filters.category) {
    conditions.push(eq(transactions.category, filters.category.toLowerCase()));
  }
  if (filters.from) {
    conditions.push(gte(transactions.date, filters.from));
  }
  if (filters.to) {
    conditions.push(lte(transactions.date, filters.to));
  }
  if (filters.search) {
    const pattern = `%${filters.search}%`;
    const searchCond = or(
      ilike(transactions.title, pattern),
      ilike(transactions.description, pattern),
      ilike(transactions.category, pattern)
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  return conditions;
}

export async function listTransactions(
  db: AppDatabase,
  userId: string,
  query: TransactionQueryInput
): Promise<TransactionListResult> {
  const conditions = buildFilterConditions(userId, query);
  const whereClause = and(...conditions);

  const offset = (query.page - 1) * query.pageSize;

  const [items, countRows, aggregateRows] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(whereClause)
      .orderBy(desc(transactions.date), desc(transactions.createdAt))
      .limit(query.pageSize)
      .offset(offset),
    db.select({ total: count() }).from(transactions).where(whereClause),
    db
      .select({
        type: transactions.type,
        totalCents: sql<number>`coalesce(sum(${transactions.amountCents}), 0)::int`,
      })
      .from(transactions)
      .where(whereClause)
      .groupBy(transactions.type),
  ]);

  const totalItems = Number(countRows[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalItems / query.pageSize));

  let incomeCents = 0;
  let expenseCents = 0;
  for (const row of aggregateRows) {
    if (row.type === "INCOME") incomeCents = Number(row.totalCents ?? 0);
    if (row.type === "EXPENSE") expenseCents = Number(row.totalCents ?? 0);
  }

  return {
    items,
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      totalItems,
      totalPages,
    },
    summary: {
      incomeCents,
      expenseCents,
      balanceCents: incomeCents - expenseCents,
    },
  };
}

export async function getTransactionById(
  db: AppDatabase,
  userId: string,
  id: string
): Promise<TransactionRow> {
  const [tx] = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .limit(1);

  if (!tx) {
    throw new AppError(404, "TRANSACTION_NOT_FOUND", "Transação não encontrada.");
  }

  return tx;
}

export async function createTransaction(
  db: AppDatabase,
  userId: string,
  input: TransactionCreateInput
): Promise<TransactionRow> {
  const [created] = await db
    .insert(transactions)
    .values({
      userId,
      type: input.type,
      title: input.title,
      amountCents: input.amountCents,
      category: input.category.toLowerCase(),
      description: input.description ?? "",
      date: input.date,
      recurrence: input.recurrence ?? "NONE",
      tags: input.tags ?? [],
    })
    .returning();

  if (!created) {
    throw new AppError(500, "TRANSACTION_CREATE_FAILED", "Não foi possível salvar a transação.");
  }

  return created;
}

export async function updateTransaction(
  db: AppDatabase,
  userId: string,
  id: string,
  input: TransactionUpdateInput
): Promise<TransactionRow> {
  const updatePayload: Partial<typeof transactions.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.type !== undefined) updatePayload.type = input.type;
  if (input.title !== undefined) updatePayload.title = input.title;
  if (input.amountCents !== undefined) updatePayload.amountCents = input.amountCents;
  if (input.category !== undefined) updatePayload.category = input.category.toLowerCase();
  if (input.description !== undefined) updatePayload.description = input.description;
  if (input.date !== undefined) updatePayload.date = input.date;
  if (input.recurrence !== undefined) updatePayload.recurrence = input.recurrence;
  if (input.tags !== undefined) updatePayload.tags = input.tags;

  const [updated] = await db
    .update(transactions)
    .set(updatePayload)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .returning();

  if (!updated) {
    throw new AppError(404, "TRANSACTION_NOT_FOUND", "Transação não encontrada.");
  }

  return updated;
}

export async function deleteTransaction(
  db: AppDatabase,
  userId: string,
  id: string
): Promise<void> {
  const deleted = await db
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, userId)))
    .returning({ id: transactions.id });

  if (deleted.length === 0) {
    throw new AppError(404, "TRANSACTION_NOT_FOUND", "Transação não encontrada.");
  }
}

export async function bulkImportTransactions(
  db: AppDatabase,
  userId: string,
  items: TransactionCreateInput[]
): Promise<{ importedCount: number }> {
  if (items.length === 0) {
    return { importedCount: 0 };
  }

  const values = items.map((item) => ({
    userId,
    type: item.type,
    title: item.title,
    amountCents: item.amountCents,
    category: item.category.toLowerCase(),
    description: item.description ?? "",
    date: item.date,
    recurrence: item.recurrence ?? "NONE",
    tags: item.tags ?? [],
  }));

  const inserted = await db.transaction(async (tx) => {
    return tx.insert(transactions).values(values).returning({ id: transactions.id });
  });

  return { importedCount: inserted.length };
}
