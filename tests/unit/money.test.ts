import { describe, expect, it } from "vitest";
import {
  calculateGoalProgress,
  calculateSavingsRate,
  centsToDecimalString,
  formatCentsToBRL,
  formatCentsToInput,
  parseCurrencyToCents,
  sumCents,
} from "@/lib/money";

describe("money helpers (precisão em centavos)", () => {
  it("evita imprecisão de ponto flutuante (0.1 + 0.2 === 0.3)", () => {
    const a = parseCurrencyToCents("0,10");
    const b = parseCurrencyToCents("0,20");
    expect(sumCents([a, b])).toBe(30);
    expect(centsToDecimalString(sumCents([a, b]))).toBe("0.30");
  });

  it("interpreta formatos pt-BR, en-US e com prefixo R$", () => {
    expect(parseCurrencyToCents("1.234,56")).toBe(123456);
    expect(parseCurrencyToCents("R$ 89,90")).toBe(8990);
    expect(parseCurrencyToCents("1234.56")).toBe(123456);
    expect(parseCurrencyToCents("1,250.75")).toBe(125075);
    expect(parseCurrencyToCents("1.500")).toBe(150000);
    expect(parseCurrencyToCents(42.99)).toBe(4299);
  });

  it("rejeita valores inválidos ou malformados", () => {
    expect(() => parseCurrencyToCents("")).toThrow();
    expect(() => parseCurrencyToCents("abc")).toThrow();
    expect(() => parseCurrencyToCents(Number.NaN)).toThrow();
    expect(() => parseCurrencyToCents(Number.POSITIVE_INFINITY)).toThrow();
  });

  it("formata BRL e inputs corretamente", () => {
    expect(formatCentsToBRL(123456)).toMatch(/R\$\s*1\.234,56/);
    expect(formatCentsToBRL(-5000)).toMatch(/-R\$\s*50,00/);
    expect(formatCentsToBRL(5000, { signed: true })).toMatch(/\+R\$\s*50,00/);
    expect(formatCentsToInput(123456)).toBe("1234,56");
    expect(centsToDecimalString(505)).toBe("5.05");
  });

  it("calcula taxa de poupança e progresso de metas", () => {
    expect(calculateSavingsRate(100000, 75000)).toBe(25);
    expect(calculateSavingsRate(0, 5000)).toBe(0);
    expect(calculateGoalProgress(1680000, 2400000)).toBe(70);
    expect(calculateGoalProgress(3000000, 2400000)).toBe(100);
    expect(calculateGoalProgress(0, 0)).toBe(0);
  });
});
