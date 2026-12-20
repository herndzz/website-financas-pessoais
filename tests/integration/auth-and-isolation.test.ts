import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  getUserByAccessToken,
  revokeSessionByTokens,
  rotateRefreshSession,
} from "@/server/auth/session";
import { loginDemoUser, loginUser, registerUser } from "@/server/services/auth-service";
import {
  addGoalContribution,
  createGoal,
  deleteGoal,
  getGoalById,
  listGoals,
} from "@/server/services/goal-service";
import {
  createTransaction,
  deleteTransaction,
  getTransactionById,
  listTransactions,
  updateTransaction,
} from "@/server/services/transaction-service";
import { createTestDb, type TestDbContext } from "./test-db";

describe("integração: autenticação, rotação de refresh e isolamento por usuário", () => {
  let ctx: TestDbContext;

  beforeAll(async () => {
    ctx = await createTestDb();
  });

  afterAll(async () => {
    await ctx.cleanup();
  });

  it("registra, impede e-mail duplicado, faz login, rotaciona refresh e detecta reuso", async () => {
    const reg = await registerUser(ctx.db, {
      name: "Maria Silva",
      email: "maria@exemplo.dev",
      password: "Password123",
    });

    expect(reg.user.email).toBe("maria@exemplo.dev");

    // E-mail duplicado deve falhar com 409
    await expect(
      registerUser(ctx.db, {
        name: "Outra Maria",
        email: "MARIA@exemplo.dev",
        password: "Password123",
      })
    ).rejects.toMatchObject({ status: 409, code: "EMAIL_ALREADY_EXISTS" });

    // Senha errada deve falhar com 401
    await expect(
      loginUser(ctx.db, {
        email: "maria@exemplo.dev",
        password: "WrongPassword1",
      })
    ).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });

    // Login válido gera sessão funcional
    const logged = await loginUser(ctx.db, {
      email: "maria@exemplo.dev",
      password: "Password123",
    });

    const resolved = await getUserByAccessToken(ctx.db, logged.tokens.accessToken);
    expect(resolved?.id).toBe(reg.user.id);

    // Rotação de refresh token revoga o par anterior e emite um novo par
    const rotated = await rotateRefreshSession(ctx.db, logged.tokens.refreshToken, {
      ipAddress: "127.0.0.1",
    });
    expect(rotated).not.toBeNull();
    expect(rotated!.tokens.accessToken).not.toBe(logged.tokens.accessToken);

    // Token de acesso antigo não funciona mais
    await expect(getUserByAccessToken(ctx.db, logged.tokens.accessToken)).resolves.toBeNull();
    // Novo token de acesso funciona
    await expect(getUserByAccessToken(ctx.db, rotated!.tokens.accessToken)).resolves.toMatchObject({
      id: reg.user.id,
    });

    // REUSO do refresh token antigo dispara revogação global por segurança
    const reused = await rotateRefreshSession(ctx.db, logged.tokens.refreshToken, {});
    expect(reused).toBeNull();
    await expect(getUserByAccessToken(ctx.db, rotated!.tokens.accessToken)).resolves.toBeNull();

    // Logout revoga sessão ativa
    await revokeSessionByTokens(ctx.db, reg.tokens.accessToken, reg.tokens.refreshToken);
    await expect(getUserByAccessToken(ctx.db, reg.tokens.accessToken)).resolves.toBeNull();
  });

  it("faz login na conta demo de forma idempotente (seed automático sem duplicar dados)", async () => {
    const first = await loginDemoUser(ctx.db);
    expect(first.user.isDemo).toBe(true);

    const txFirst = await listTransactions(ctx.db, first.user.id, { page: 1, pageSize: 100 });
    const goalsFirst = await listGoals(ctx.db, first.user.id);
    expect(txFirst.pagination.totalItems).toBeGreaterThan(20);
    expect(goalsFirst.length).toBeGreaterThanOrEqual(3);

    // Segunda chamada não deve duplicar transações nem metas
    const second = await loginDemoUser(ctx.db);
    const txSecond = await listTransactions(ctx.db, second.user.id, { page: 1, pageSize: 100 });
    expect(txSecond.pagination.totalItems).toBe(txFirst.pagination.totalItems);
  });

  it("garante isolamento estrito por userId em transações e metas (anti-IDOR)", async () => {
    const userA = await registerUser(ctx.db, {
      name: "Alice",
      email: "alice@exemplo.dev",
      password: "Password123",
    });
    const userB = await registerUser(ctx.db, {
      name: "Bruno",
      email: "bruno@exemplo.dev",
      password: "Password123",
    });

    const txA = await createTransaction(ctx.db, userA.user.id, {
      type: "INCOME",
      title: "Salário Secreto de Alice",
      amountCents: 900000,
      category: "salario",
      description: "Confidencial",
      date: "2026-12-05",
      recurrence: "MONTHLY",
      tags: ["fixo"],
    });

    const goalA = await createGoal(ctx.db, userA.user.id, {
      title: "Reserva Privada de Alice",
      targetCents: 1500000,
      currentCents: 300000,
      category: "emergencia",
      notes: "",
    });

    // Bruno não enxerga nada de Alice na listagem
    const listB = await listTransactions(ctx.db, userB.user.id, { page: 1, pageSize: 20 });
    expect(listB.items).toHaveLength(0);
    const goalsB = await listGoals(ctx.db, userB.user.id);
    expect(goalsB).toHaveLength(0);

    // Bruno não consegue ler, editar ou deletar a transação de Alice
    await expect(getTransactionById(ctx.db, userB.user.id, txA.id)).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      updateTransaction(ctx.db, userB.user.id, txA.id, { title: "Hackeado" })
    ).rejects.toMatchObject({ status: 404 });
    await expect(deleteTransaction(ctx.db, userB.user.id, txA.id)).rejects.toMatchObject({
      status: 404,
    });

    // Bruno não consegue acessar, aportar ou excluir a meta de Alice
    await expect(getGoalById(ctx.db, userB.user.id, goalA.id)).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      addGoalContribution(ctx.db, userB.user.id, goalA.id, {
        amountCents: 10000,
        date: "2026-12-10",
        note: "Tentativa indevida",
      })
    ).rejects.toMatchObject({ status: 404 });
    await expect(deleteGoal(ctx.db, userB.user.id, goalA.id)).rejects.toMatchObject({
      status: 404,
    });

    // Dados de Alice permanecem intactos
    const verifyTxA = await getTransactionById(ctx.db, userA.user.id, txA.id);
    expect(verifyTxA.title).toBe("Salário Secreto de Alice");
  });
});
