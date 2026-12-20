import { describe, expect, it } from "vitest";
import { parseCsvTransactions, parseLegacyOrModernJson, transactionsToCsv } from "@/lib/csv";

describe("exportação CSV e importação CSV/JSON legado UEMG", () => {
  it("gera CSV com UTF-8 BOM, neutraliza fórmulas e faz round-trip fiel", () => {
    const csv = transactionsToCsv([
      {
        date: "2026-12-10",
        type: "INCOME",
        title: "Salário Mensal",
        category: "salario",
        amountCents: 650050,
        recurrence: "MONTHLY",
        tags: ["trabalho", "fixo"],
        description: "=SUM(A1:A2) teste, com vírgula",
      },
      {
        date: "2026-12-12",
        type: "EXPENSE",
        title: "Supermercado",
        category: "alimentacao",
        amountCents: 32590,
        recurrence: "NONE",
        tags: ["essencial"],
        description: "Compras da semana",
      },
    ]);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("'=SUM(A1:A2)");

    const imported = parseCsvTransactions(csv);
    expect(imported).toHaveLength(2);
    expect(imported[0]).toMatchObject({
      date: "2026-12-10",
      type: "INCOME",
      title: "Salário Mensal",
      amountCents: 650050,
      recurrence: "MONTHLY",
      tags: ["trabalho", "fixo"],
    });
    expect(imported[1]).toMatchObject({
      date: "2026-12-12",
      type: "EXPENSE",
      title: "Supermercado",
      amountCents: 32590,
    });
  });

  it("aceita CSV pt-BR delimitado por ponto-e-vírgula e data DD/MM/AAAA", () => {
    const raw = [
      "data;tipo;nome;categoria;valor;descricao",
      "15/11/2026;Saída;Aluguel;moradia;1.850,00;Apartamento",
      "05/11/2026;Entrada;Freelance;freelance;950,50;Site",
    ].join("\n");

    const parsed = parseCsvTransactions(raw);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      date: "2026-11-15",
      type: "EXPENSE",
      title: "Aluguel",
      amountCents: 185000,
    });
    expect(parsed[1]).toMatchObject({
      date: "2026-11-05",
      type: "INCOME",
      title: "Freelance",
      amountCents: 95050,
    });
  });

  it("interpreta JSON legado do IndexedDB/localStorage da UEMG (receitas + saidas)", () => {
    const legacySessionJson = JSON.stringify({
      logado: true,
      usuario: {
        email: "aluno@uemg.br",
        nome: "Estudante UEMG",
        receitas: [
          {
            nomeOperacao: "Bolsa Iniciação Científica",
            valor: 700,
            descricao: "FAPEMIG",
            data: "2024-10-05T00:00:00.000Z",
            tags: "uemg, bolsa",
          },
        ],
        saidas: [
          {
            nomeOperacao: "Livros e Xerox",
            valor: "85,40",
            descricao: "Material da disciplina",
            data: "2024-10-12",
            tags: ["estudos"],
          },
        ],
      },
    });

    const parsed = parseLegacyOrModernJson(legacySessionJson);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toMatchObject({
      type: "INCOME",
      title: "Bolsa Iniciação Científica",
      amountCents: 70000,
      date: "2024-10-05",
      tags: ["uemg", "bolsa"],
    });
    expect(parsed[1]).toMatchObject({
      type: "EXPENSE",
      title: "Livros e Xerox",
      amountCents: 8540,
      date: "2024-10-12",
      tags: ["estudos"],
    });
  });
});
