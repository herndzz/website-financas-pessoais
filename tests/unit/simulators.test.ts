import { describe, expect, it } from "vitest";
import { simulateCompoundInterest, simulateEmergencyFund } from "@/lib/simulators";

describe("simuladores de educação financeira", () => {
  it("calcula reserva de emergência e aceleração por rendimento", () => {
    const res = simulateEmergencyFund({
      monthlyEssentialExpensesCents: 300000, // R$ 3.000
      coverageMonths: 6, // meta: R$ 18.000
      currentReserveCents: 300000, // já tem R$ 3.000
      monthlyDepositCents: 100000, // R$ 1.000/mês
      annualYieldPercent: 12,
    });

    expect(res.targetReserveCents).toBe(1800000);
    expect(res.remainingCents).toBe(1500000);
    expect(res.progressPercent).toBe(16.7);
    expect(res.monthsWithoutYield).toBe(15);
    expect(res.monthsWithYield).not.toBeNull();
    expect(res.monthsWithYield!).toBeLessThan(15);
  });

  it("retorna 0 meses quando a reserva já foi atingida", () => {
    const res = simulateEmergencyFund({
      monthlyEssentialExpensesCents: 200000,
      coverageMonths: 6,
      currentReserveCents: 1500000,
      monthlyDepositCents: 50000,
      annualYieldPercent: 10,
    });

    expect(res.remainingCents).toBe(0);
    expect(res.progressPercent).toBe(100);
    expect(res.monthsWithYield).toBe(0);
  });

  it("projeta juros compostos e poder de compra descontando inflação", () => {
    const res = simulateCompoundInterest({
      initialCents: 1000000, // R$ 10.000
      monthlyContributionCents: 50000, // R$ 500/mês
      annualInterestPercent: 12,
      months: 120, // 10 anos
      annualInflationPercent: 4.5,
    });

    expect(res.totalInvestedCents).toBe(1000000 + 50000 * 120);
    expect(res.totalInterestCents).toBeGreaterThan(0);
    expect(res.finalBalanceCents).toBe(res.totalInvestedCents + res.totalInterestCents);
    expect(res.realFinalBalanceCents).toBeLessThan(res.finalBalanceCents);
    expect(res.realFinalBalanceCents).toBeGreaterThan(res.totalInvestedCents);
    expect(res.series.length).toBeGreaterThan(5);
  });
});
