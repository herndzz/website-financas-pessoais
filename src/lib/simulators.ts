/**
 * Funções puras para os simuladores de Educação Financeira:
 * 1. Reserva de Emergência
 * 2. Juros Compostos (com taxa equivalente mensal e ajuste opcional de inflação)
 */

export interface EmergencyFundInput {
  monthlyEssentialExpensesCents: number;
  coverageMonths: number; // ex.: 3 (servidor), 6 (CLT), 12 (autônomo)
  currentReserveCents: number;
  monthlyDepositCents: number;
  annualYieldPercent: number; // ex.: 10.5 (% a.a.)
}

export interface EmergencyFundPoint {
  month: number;
  balanceCents: number;
  targetCents: number;
}

export interface EmergencyFundResult {
  targetReserveCents: number;
  remainingCents: number;
  progressPercent: number;
  monthsWithoutYield: number | null;
  monthsWithYield: number | null;
  timeline: EmergencyFundPoint[];
}

export function annualToMonthlyRate(annualPercent: number): number {
  if (annualPercent <= 0) return 0;
  return Math.pow(1 + annualPercent / 100, 1 / 12) - 1;
}

export function simulateEmergencyFund(input: EmergencyFundInput): EmergencyFundResult {
  const expenses = Math.max(0, Math.trunc(input.monthlyEssentialExpensesCents));
  const coverageMonths = Math.max(1, Math.min(36, Math.trunc(input.coverageMonths)));
  const current = Math.max(0, Math.trunc(input.currentReserveCents));
  const monthlyDeposit = Math.max(0, Math.trunc(input.monthlyDepositCents));
  const monthlyRate = annualToMonthlyRate(Math.max(0, input.annualYieldPercent));

  const targetReserveCents = expenses * coverageMonths;
  const remainingCents = Math.max(0, targetReserveCents - current);
  const progressPercent =
    targetReserveCents > 0
      ? Math.min(100, Math.round((current / targetReserveCents) * 1000) / 10)
      : 100;

  if (remainingCents === 0) {
    return {
      targetReserveCents,
      remainingCents: 0,
      progressPercent: 100,
      monthsWithoutYield: 0,
      monthsWithYield: 0,
      timeline: [{ month: 0, balanceCents: current, targetCents: targetReserveCents }],
    };
  }

  const monthsWithoutYield = monthlyDeposit > 0 ? Math.ceil(remainingCents / monthlyDeposit) : null;

  const timeline: EmergencyFundPoint[] = [
    { month: 0, balanceCents: current, targetCents: targetReserveCents },
  ];

  let balance = current;
  let monthsWithYield: number | null = null;
  const maxSimulationMonths = 240;

  if (monthlyDeposit > 0 || (current > 0 && monthlyRate > 0)) {
    for (let month = 1; month <= maxSimulationMonths; month++) {
      balance = Math.round(balance * (1 + monthlyRate)) + monthlyDeposit;
      timeline.push({
        month,
        balanceCents: balance,
        targetCents: targetReserveCents,
      });

      if (balance >= targetReserveCents) {
        monthsWithYield = month;
        break;
      }
    }
  }

  return {
    targetReserveCents,
    remainingCents,
    progressPercent,
    monthsWithoutYield,
    monthsWithYield,
    timeline,
  };
}

export interface CompoundInterestInput {
  initialCents: number;
  monthlyContributionCents: number;
  annualInterestPercent: number;
  months: number;
  annualInflationPercent?: number;
}

export interface CompoundInterestPoint {
  month: number;
  label: string;
  investedCents: number;
  interestCents: number;
  totalCents: number;
  realTotalCents: number;
}

export interface CompoundInterestResult {
  finalBalanceCents: number;
  totalInvestedCents: number;
  totalInterestCents: number;
  realFinalBalanceCents: number;
  monthlyRatePercent: number;
  series: CompoundInterestPoint[];
}

export function simulateCompoundInterest(input: CompoundInterestInput): CompoundInterestResult {
  const initial = Math.max(0, Math.trunc(input.initialCents));
  const monthlyDeposit = Math.max(0, Math.trunc(input.monthlyContributionCents));
  const totalMonths = Math.max(1, Math.min(600, Math.trunc(input.months)));
  const monthlyRate = annualToMonthlyRate(Math.max(0, input.annualInterestPercent));
  const monthlyInflation = annualToMonthlyRate(Math.max(0, input.annualInflationPercent ?? 0));

  let balance = initial;
  let invested = initial;
  let inflationFactor = 1;

  const series: CompoundInterestPoint[] = [
    {
      month: 0,
      label: "Início",
      investedCents: initial,
      interestCents: 0,
      totalCents: initial,
      realTotalCents: initial,
    },
  ];

  // Amostragem limpa para gráficos (mensal até 24m, semestral/anual em horizontes longos)
  const sampleStep = totalMonths <= 24 ? 1 : totalMonths <= 120 ? 6 : 12;

  for (let month = 1; month <= totalMonths; month++) {
    balance = Math.round(balance * (1 + monthlyRate)) + monthlyDeposit;
    invested += monthlyDeposit;
    inflationFactor *= 1 + monthlyInflation;

    if (month % sampleStep === 0 || month === totalMonths) {
      const years = month / 12;
      const label =
        totalMonths <= 24 ? `${month}m` : Number.isInteger(years) ? `${years}a` : `${month}m`;

      series.push({
        month,
        label,
        investedCents: invested,
        interestCents: Math.max(0, balance - invested),
        totalCents: balance,
        realTotalCents: Math.round(balance / inflationFactor),
      });
    }
  }

  return {
    finalBalanceCents: balance,
    totalInvestedCents: invested,
    totalInterestCents: Math.max(0, balance - invested),
    realFinalBalanceCents: Math.round(balance / inflationFactor),
    monthlyRatePercent: Math.round(monthlyRate * 10000) / 100,
    series,
  };
}
