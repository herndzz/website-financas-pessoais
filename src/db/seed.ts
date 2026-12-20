import { eq } from "drizzle-orm";
import { closeDb, getDb, type AppDatabase } from "@/db";
import { goalContributions, goals, transactions, users } from "@/db/schema";
import { hashPassword } from "@/server/auth/password";

export const DEMO_EMAIL = (
  process.env.DEMO_USER_EMAIL ?? "demo@financaspessoais.dev"
).toLowerCase();
export const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD ?? "Demo@2026!";
export const DEMO_NAME = process.env.DEMO_USER_NAME ?? "Ana Clara (Conta Demo)";

function shiftMonthDate(monthsAgo: number, day: number): string {
  const now = new Date();
  const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
  ).getUTCDate();
  const safeDay = Math.min(day, lastDay);
  target.setUTCDate(safeDay);
  return target.toISOString().slice(0, 10);
}

function shiftMonthsForward(monthsAhead: number, day: number): string {
  const now = new Date();
  const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + monthsAhead, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

/**
 * Garante que a conta demo exista com 6 meses de histórico financeiro realista,
 * metas e aportes. Operação idempotente: se já houver transações, apenas retorna o usuário.
 */
export async function ensureDemoUserSeeded(db: AppDatabase) {
  let [demoUser] = await db.select().from(users).where(eq(users.email, DEMO_EMAIL)).limit(1);

  if (!demoUser) {
    const passwordHash = await hashPassword(DEMO_PASSWORD);
    const [inserted] = await db
      .insert(users)
      .values({
        name: DEMO_NAME,
        email: DEMO_EMAIL,
        passwordHash,
        isDemo: true,
      })
      .returning();

    if (!inserted) {
      throw new Error("Não foi possível criar a conta demo.");
    }
    demoUser = inserted;
  }

  const existingTx = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(eq(transactions.userId, demoUser.id))
    .limit(1);

  if (existingTx.length === 0) {
    const seededTransactions: Array<typeof transactions.$inferInsert> = [];

    for (let m = 5; m >= 0; m--) {
      const freelanceBonus = m % 2 === 0 ? 115000 : 78000;
      const groceryDelta = (5 - m) * 2800;

      seededTransactions.push(
        {
          userId: demoUser.id,
          type: "INCOME",
          title: "Salário Mensal",
          amountCents: 640000,
          category: "salario",
          description: "Remuneração líquida mensal",
          date: shiftMonthDate(m, 5),
          recurrence: "MONTHLY",
          tags: ["trabalho", "fixo"],
        },
        {
          userId: demoUser.id,
          type: "INCOME",
          title: m % 2 === 0 ? "Consultoria UI/Frontend" : "Projeto Freelance Web",
          amountCents: freelanceBonus,
          category: "freelance",
          description: "Renda extra de projetos independentes",
          date: shiftMonthDate(m, 18),
          recurrence: "NONE",
          tags: ["extra", "tech"],
        },
        {
          userId: demoUser.id,
          type: "INCOME",
          title: "Rendimento Tesouro Selic",
          amountCents: 14500 + (5 - m) * 1900,
          category: "investimentos",
          description: "Liquidez diária da reserva de emergência",
          date: shiftMonthDate(m, 26),
          recurrence: "MONTHLY",
          tags: ["renda-fixa"],
        },
        {
          userId: demoUser.id,
          type: "EXPENSE",
          title: "Aluguel + Condomínio",
          amountCents: 185000,
          category: "moradia",
          description: "Apartamento mensal com condomínio incluso",
          date: shiftMonthDate(m, 7),
          recurrence: "MONTHLY",
          tags: ["essencial", "fixo"],
        },
        {
          userId: demoUser.id,
          type: "EXPENSE",
          title: "Supermercado do Mês",
          amountCents: 89000 + groceryDelta,
          category: "alimentacao",
          description: "Compras mensais de alimentação e hortifruti",
          date: shiftMonthDate(m, 10),
          recurrence: "MONTHLY",
          tags: ["essencial"],
        },
        {
          userId: demoUser.id,
          type: "EXPENSE",
          title: "Energia, Internet e Celular",
          amountCents: 31500 + (m % 3) * 1400,
          category: "assinaturas",
          description: "Contas de consumo residencial e fibra óptica",
          date: shiftMonthDate(m, 12),
          recurrence: "MONTHLY",
          tags: ["fixo"],
        },
        {
          userId: demoUser.id,
          type: "EXPENSE",
          title: "Transporte e Combustível",
          amountCents: 38000 + (m % 2) * 3500,
          category: "transporte",
          description: "Deslocamento diário e aplicativos",
          date: shiftMonthDate(m, 14),
          recurrence: "NONE",
          tags: ["mobilidade"],
        },
        {
          userId: demoUser.id,
          type: "EXPENSE",
          title: "Plano de Saúde e Farmácia",
          amountCents: 42000,
          category: "saude",
          description: "Convênio e cuidados preventivos",
          date: shiftMonthDate(m, 15),
          recurrence: "MONTHLY",
          tags: ["saude", "essencial"],
        },
        {
          userId: demoUser.id,
          type: "EXPENSE",
          title: "Cursos e Livros Técnicos",
          amountCents: 19900,
          category: "educacao",
          description: "Plataforma de engenharia de software e livros",
          date: shiftMonthDate(m, 20),
          recurrence: "MONTHLY",
          tags: ["carreira"],
        },
        {
          userId: demoUser.id,
          type: "EXPENSE",
          title: "Restaurantes e Cinema",
          amountCents: 34000 + (m % 3) * 4500,
          category: "lazer",
          description: "Saídas de fim de semana e streaming",
          date: shiftMonthDate(m, 22),
          recurrence: "NONE",
          tags: ["lazer"],
        },
        {
          userId: demoUser.id,
          type: "EXPENSE",
          title: "Aporte Mensal — Reserva",
          amountCents: 120000,
          category: "reserva",
          description: "Transferência automática (regra pague-se primeiro)",
          date: shiftMonthDate(m, 6),
          recurrence: "MONTHLY",
          tags: ["pague-se-primeiro", "meta"],
        }
      );
    }

    await db.insert(transactions).values(seededTransactions);
  }

  const existingGoals = await db
    .select({ id: goals.id })
    .from(goals)
    .where(eq(goals.userId, demoUser.id))
    .limit(1);

  if (existingGoals.length === 0) {
    const [goalReserva, goalNotebook, goalViagem] = await db
      .insert(goals)
      .values([
        {
          userId: demoUser.id,
          title: "Reserva de Emergência (6 meses)",
          targetCents: 2400000, // R$ 24.000,00
          currentCents: 1680000, // R$ 16.800,00 (70%)
          category: "emergencia",
          targetDate: shiftMonthsForward(6, 15),
          notes: "6 meses de despesas essenciais aplicados em Tesouro Selic com liquidez diária.",
        },
        {
          userId: demoUser.id,
          title: "Upgrade de Setup & Workstation",
          targetCents: 750000, // R$ 7.500,00
          currentCents: 525000, // R$ 5.250,00 (70%)
          category: "educacao",
          targetDate: shiftMonthsForward(4, 10),
          notes: "Notebook novo e monitor 4K para trabalho e estudos.",
        },
        {
          userId: demoUser.id,
          title: "Viagem de Férias — Patagônia",
          targetCents: 900000, // R$ 9.000,00
          currentCents: 315000, // R$ 3.150,00 (35%)
          category: "viagem",
          targetDate: shiftMonthsForward(11, 20),
          notes: "Passagens, hospedagem e seguro viagem sem parcelar no cartão.",
        },
      ])
      .returning();

    if (goalReserva && goalNotebook && goalViagem) {
      await db.insert(goalContributions).values([
        {
          goalId: goalReserva.id,
          userId: demoUser.id,
          amountCents: 1200000,
          date: shiftMonthDate(4, 6),
          note: "Saldo inicial consolidado na reserva",
        },
        {
          goalId: goalReserva.id,
          userId: demoUser.id,
          amountCents: 120000,
          date: shiftMonthDate(3, 6),
          note: "Aporte mensal programado",
        },
        {
          goalId: goalReserva.id,
          userId: demoUser.id,
          amountCents: 120000,
          date: shiftMonthDate(2, 6),
          note: "Aporte mensal programado",
        },
        {
          goalId: goalReserva.id,
          userId: demoUser.id,
          amountCents: 120000,
          date: shiftMonthDate(1, 6),
          note: "Aporte mensal programado",
        },
        {
          goalId: goalReserva.id,
          userId: demoUser.id,
          amountCents: 120000,
          date: shiftMonthDate(0, 6),
          note: "Aporte mensal programado",
        },
        {
          goalId: goalNotebook.id,
          userId: demoUser.id,
          amountCents: 350000,
          date: shiftMonthDate(2, 19),
          note: "Parte de consultoria freelance",
        },
        {
          goalId: goalNotebook.id,
          userId: demoUser.id,
          amountCents: 175000,
          date: shiftMonthDate(0, 19),
          note: "Economia extra do mês",
        },
        {
          goalId: goalViagem.id,
          userId: demoUser.id,
          amountCents: 165000,
          date: shiftMonthDate(1, 25),
          note: "Primeiro aporte férias",
        },
        {
          goalId: goalViagem.id,
          userId: demoUser.id,
          amountCents: 150000,
          date: shiftMonthDate(0, 15),
          note: "Segundo aporte férias",
        },
      ]);
    }
  }

  return demoUser;
}

// Execução direta via CLI (`npm run db:seed`)
const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  (process.argv[1].endsWith("seed.ts") || process.argv[1].endsWith("seed.js"));

if (isDirectRun) {
  (async () => {
    try {
      const db = getDb();
      const user = await ensureDemoUserSeeded(db);
      console.info(`Seed concluído! Conta demo pronta: ${user.email} (${user.name})`);
    } catch (err) {
      console.error("Erro ao executar seed:", err);
      process.exitCode = 1;
    } finally {
      await closeDb();
    }
  })();
}
