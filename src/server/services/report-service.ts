import { and, desc, eq, gte, lte, type SQL } from "drizzle-orm";
import type { AppDatabase } from "@/db";
import { goals, transactions, type TransactionRow } from "@/db/schema";
import { getCategoryMeta, type TransactionType } from "@/lib/categories";
import { calculateGoalProgress, calculateSavingsRate } from "@/lib/money";
import type { ReportQueryInput } from "@/lib/validators";

const MONTH_SHORT_PT = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
] as const;

export interface MonthlyAggregation {
  month: string; // YYYY-MM
  label: string; // Ex.: "Dez/26"
  incomeCents: number;
  expenseCents: number;
  netCents: number;
}

export interface CategoryAggregation {
  category: string;
  label: string;
  color: string;
  type: TransactionType;
  totalCents: number;
  sharePercent: number;
  count: number;
}

export interface FinancialReportResult {
  range: {
    from: string;
    to: string;
    months: number;
  };
  kpis: {
    totalIncomeCents: number;
    totalExpenseCents: number;
    netBalanceCents: number;
    savingsRatePercent: number;
    averageMonthlyExpenseCents: number;
    transactionCount: number;
  };
  monthly: MonthlyAggregation[];
  expensesByCategory: CategoryAggregation[];
  incomeByCategory: CategoryAggregation[];
  goalsSummary: {
    totalTargetCents: number;
    totalSavedCents: number;
    overallProgressPercent: number;
    activeCount: number;
    completedCount: number;
  };
}

function formatMonthLabel(ym: string): string {
  const [yearStr, monthStr] = ym.split("-");
  const monthIdx = Math.max(0, Math.min(11, Number(monthStr) - 1));
  return `${MONTH_SHORT_PT[monthIdx]}/${(yearStr ?? "").slice(-2)}`;
}

function resolveDateRange(query: ReportQueryInput): { from: string; to: string; months: number } {
  if (query.from && query.to) {
    const start = new Date(`${query.from}T00:00:00Z`);
    const end = new Date(`${query.to}T00:00:00Z`);
    const monthDiff = Math.max(
      1,
      (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
        (end.getUTCMonth() - start.getUTCMonth()) +
        1
    );
    return { from: query.from, to: query.to, months: Math.min(24, monthDiff) };
  }

  const now = new Date();
  const months = query.months ?? 6;
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));

  return {
    from: query.from ?? start.toISOString().slice(0, 10),
    to: query.to ?? end.toISOString().slice(0, 10),
    months,
  };
}

function enumerateMonths(from: string, to: string): string[] {
  const start = new Date(`${from.slice(0, 7)}-01T00:00:00Z`);
  const end = new Date(`${to.slice(0, 7)}-01T00:00:00Z`);
  const result: string[] = [];

  const cursor = new Date(start);
  while (cursor <= end && result.length < 36) {
    const ym = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}`;
    result.push(ym);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return result;
}

export async function getFinancialReport(
  db: AppDatabase,
  userId: string,
  query: ReportQueryInput
): Promise<FinancialReportResult> {
  const range = resolveDateRange(query);

  const [periodTransactions, userGoals] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.date, range.from),
          lte(transactions.date, range.to)
        )
      )
      .orderBy(desc(transactions.date)),
    db.select().from(goals).where(eq(goals.userId, userId)),
  ]);

  const monthKeys = enumerateMonths(range.from, range.to);
  const monthlyMap = new Map<string, MonthlyAggregation>(
    monthKeys.map((ym) => [
      ym,
      {
        month: ym,
        label: formatMonthLabel(ym),
        incomeCents: 0,
        expenseCents: 0,
        netCents: 0,
      },
    ])
  );

  const expenseCategoryMap = new Map<string, { totalCents: number; count: number }>();
  const incomeCategoryMap = new Map<string, { totalCents: number; count: number }>();

  let totalIncomeCents = 0;
  let totalExpenseCents = 0;

  for (const tx of periodTransactions) {
    const ym = tx.date.slice(0, 7);
    let bucket = monthlyMap.get(ym);
    if (!bucket) {
      bucket = {
        month: ym,
        label: formatMonthLabel(ym),
        incomeCents: 0,
        expenseCents: 0,
        netCents: 0,
      };
      monthlyMap.set(ym, bucket);
    }

    if (tx.type === "INCOME") {
      totalIncomeCents += tx.amountCents;
      bucket.incomeCents += tx.amountCents;

      const cat = incomeCategoryMap.get(tx.category) ?? { totalCents: 0, count: 0 };
      cat.totalCents += tx.amountCents;
      cat.count += 1;
      incomeCategoryMap.set(tx.category, cat);
    } else {
      totalExpenseCents += tx.amountCents;
      bucket.expenseCents += tx.amountCents;

      const cat = expenseCategoryMap.get(tx.category) ?? { totalCents: 0, count: 0 };
      cat.totalCents += tx.amountCents;
      cat.count += 1;
      expenseCategoryMap.set(tx.category, cat);
    }
  }

  const monthly = Array.from(monthlyMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({
      ...m,
      netCents: m.incomeCents - m.expenseCents,
    }));

  const buildCategoryList = (
    map: Map<string, { totalCents: number; count: number }>,
    type: TransactionType,
    grandTotal: number
  ): CategoryAggregation[] =>
    Array.from(map.entries())
      .map(([slug, data]) => {
        const meta = getCategoryMeta(slug);
        return {
          category: slug,
          label: meta.label,
          color: meta.color,
          type,
          totalCents: data.totalCents,
          sharePercent: grandTotal > 0 ? Math.round((data.totalCents / grandTotal) * 1000) / 10 : 0,
          count: data.count,
        };
      })
      .sort((a, b) => b.totalCents - a.totalCents);

  const expensesByCategory = buildCategoryList(expenseCategoryMap, "EXPENSE", totalExpenseCents);
  const incomeByCategory = buildCategoryList(incomeCategoryMap, "INCOME", totalIncomeCents);

  const activeMonths = Math.max(1, monthly.length);
  const netBalanceCents = totalIncomeCents - totalExpenseCents;

  let totalTargetCents = 0;
  let totalSavedCents = 0;
  let completedCount = 0;

  for (const goal of userGoals) {
    totalTargetCents += goal.targetCents;
    totalSavedCents += goal.currentCents;
    if (goal.currentCents >= goal.targetCents) {
      completedCount += 1;
    }
  }

  return {
    range,
    kpis: {
      totalIncomeCents,
      totalExpenseCents,
      netBalanceCents,
      savingsRatePercent: calculateSavingsRate(totalIncomeCents, totalExpenseCents),
      averageMonthlyExpenseCents: Math.round(totalExpenseCents / activeMonths),
      transactionCount: periodTransactions.length,
    },
    monthly,
    expensesByCategory,
    incomeByCategory,
    goalsSummary: {
      totalTargetCents,
      totalSavedCents,
      overallProgressPercent: calculateGoalProgress(totalSavedCents, totalTargetCents),
      activeCount: userGoals.length - completedCount,
      completedCount,
    },
  };
}

export async function getTransactionsForExport(
  db: AppDatabase,
  userId: string,
  filters: { from?: string; to?: string; type?: TransactionType; category?: string }
): Promise<TransactionRow[]> {
  const conditions: SQL[] = [eq(transactions.userId, userId)];

  if (filters.from) conditions.push(gte(transactions.date, filters.from));
  if (filters.to) conditions.push(lte(transactions.date, filters.to));
  if (filters.type) conditions.push(eq(transactions.type, filters.type));
  if (filters.category) conditions.push(eq(transactions.category, filters.category.toLowerCase()));

  return db
    .select()
    .from(transactions)
    .where(and(...conditions))
    .orderBy(desc(transactions.date), desc(transactions.createdAt));
}
