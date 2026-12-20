import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { transactionsToCsv } from "@/lib/csv";
import { registerUser } from "@/server/services/auth-service";
import {
  addGoalContribution,
  createGoal,
  deleteGoal,
  updateGoal,
} from "@/server/services/goal-service";
import { getFinancialReport, getTransactionsForExport } from "@/server/services/report-service";
import {
  bulkImportTransactions,
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from "@/server/services/transaction-service";
import { createTestDb, type TestDbContext } from "./test-db";

describe("integração: domínio financeiro (CRUD, metas, aportes e relatórios)", () => {
  let ctx: TestDbContext;
  let userId: string;

  beforeAll(async () => {
    ctx = await createTestDb();
    const { user } = await registerUser(ctx.db, {
      name: "Carlos Eduardo",
      email: "carlos@exemplo.dev",
      password: "Password123",
    });
    userId = user.id;
  });

  afterAll(async () => {
    await ctx.cleanup();
  });

  it("executa CRUD de transações com filtros, paginação, importação em lote e centavos exatos", async () => {
    const created = await createTransaction(ctx.db, userId, {
      type: "INCOME",
      title: "Salário Outubro",
      amountCents: 550000,
      category: "salario",
      description: "Pagamento mensal",
      date: "2026-10-05",
      recurrence: "MONTHLY",
      tags: ["fixo"],
    });

    const updated = await updateTransaction(ctx.db, userId, created.id, {
      amountCents: 580000,
      title: "Salário Outubro Reajustado",
    });
    expect(updated.amountCents).toBe(580000);

    const imported = await bulkImportTransactions(ctx.db, userId, [
      {
        type: "EXPENSE",
        title: "Aluguel Outubro",
        amountCents: 180000,
        category: "moradia",
        description: "",
        date: "2026-10-08",
        recurrence: "MONTHLY",
        tags: ["essencial"],
      },
      {
        type: "EXPENSE",
        title: "Mercado Outubro",
        amountCents: 72050,
        category: "alimentacao",
        description: "Supermercado central",
        date: "2026-10-12",
        recurrence: "NONE",
        tags: [],
      },
      {
        type: "EXPENSE",
        title: "Cinema Novembro",
        amountCents: 9500,
        category: "lazer",
        description: "Ingresso e pipoca",
        date: "2026-11-04",
        recurrence: "NONE",
        tags: ["lazer"],
      },
    ]);
    expect(imported.importedCount).toBe(3);

    // Filtro por tipo e busca + resumo preciso
    const expensesOnly = await listTransactions(ctx.db, userId, {
      page: 1,
      pageSize: 2,
      type: "EXPENSE",
    });
    expect(expensesOnly.items).toHaveLength(2);
    expect(expensesOnly.pagination.totalItems).toBe(3);
    expect(expensesOnly.pagination.totalPages).toBe(2);
    expect(expensesOnly.summary.expenseCents).toBe(180000 + 72050 + 9500);

    const searchResult = await listTransactions(ctx.db, userId, {
      page: 1,
      pageSize: 10,
      search: "mercado",
    });
    expect(searchResult.items).toHaveLength(1);
    expect(searchResult.items[0]?.amountCents).toBe(72050);

    // Exclusão
    const temp = await createTransaction(ctx.db, userId, {
      type: "EXPENSE",
      title: "Lançamento Temporário",
      amountCents: 1000,
      category: "outros",
      description: "",
      date: "2026-11-10",
      recurrence: "NONE",
      tags: [],
    });
    await deleteTransaction(ctx.db, userId, temp.id);
  });

  it("cria meta, atualiza e registra aportes incrementando currentCents atomicamente", async () => {
    const goal = await createGoal(ctx.db, userId, {
      title: "Reserva de Emergência",
      targetCents: 1000000,
      currentCents: 200000,
      category: "emergencia",
      targetDate: "2027-06-01",
      notes: "Tesouro Selic",
    });

    expect(goal.progressPercent).toBe(20);
    expect(goal.contributions).toHaveLength(1);

    const afterFirst = await addGoalContribution(ctx.db, userId, goal.id, {
      amountCents: 300000,
      date: "2026-10-15",
      note: "Aporte de outubro",
    });
    expect(afterFirst.goal.currentCents).toBe(500000);
    expect(afterFirst.goal.progressPercent).toBe(50);
    expect(afterFirst.goal.isCompleted).toBe(false);

    const afterSecond = await addGoalContribution(ctx.db, userId, goal.id, {
      amountCents: 500000,
      date: "2026-11-15",
      note: "Quitação da meta",
    });
    expect(afterSecond.goal.currentCents).toBe(1000000);
    expect(afterSecond.goal.progressPercent).toBe(100);
    expect(afterSecond.goal.isCompleted).toBe(true);
    expect(afterSecond.goal.contributions).toHaveLength(3);

    const renamed = await updateGoal(ctx.db, userId, goal.id, {
      title: "Reserva Concluída",
    });
    expect(renamed.title).toBe("Reserva Concluída");

    // Cria e deleta meta secundária
    const extra = await createGoal(ctx.db, userId, {
      title: "Meta Temporária",
      targetCents: 50000,
      currentCents: 0,
      category: "outros",
      notes: "",
    });
    await deleteGoal(ctx.db, userId, extra.id);
  });

  it("agrega relatórios por mês e categoria e exporta CSV válido", async () => {
    const report = await getFinancialReport(ctx.db, userId, {
      months: 3,
      from: "2026-10-01",
      to: "2026-11-30",
    });

    expect(report.kpis.totalIncomeCents).toBe(580000);
    expect(report.kpis.totalExpenseCents).toBe(261550);
    expect(report.kpis.netBalanceCents).toBe(318450);
    expect(report.monthly).toHaveLength(2);
    expect(report.expensesByCategory[0]?.category).toBe("moradia");
    expect(report.goalsSummary.completedCount).toBe(1);

    const rows = await getTransactionsForExport(ctx.db, userId, {
      from: "2026-10-01",
      to: "2026-11-30",
    });
    const csv = transactionsToCsv(rows);
    expect(csv).toContain("Salário Outubro Reajustado");
    expect(csv).toContain("5800.00");
    expect(csv).toContain("720.50");
  });
});
