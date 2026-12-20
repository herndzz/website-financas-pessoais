"use client";

import * as React from "react";
import { ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCentsToBRL } from "@/lib/money";
import { simulateEmergencyFund } from "@/lib/simulators";

const PROFILES = [
  { label: "Servidor Público (3 meses)", months: 3 },
  { label: "CLT / Estável (6 meses)", months: 6 },
  { label: "Autônomo / PJ (12 meses)", months: 12 },
] as const;

export function EmergencyFundSimulator() {
  const [monthlyExpensesReais, setMonthlyExpensesReais] = React.useState(3500);
  const [coverageMonths, setCoverageMonths] = React.useState(6);
  const [currentReserveReais, setCurrentReserveReais] = React.useState(4000);
  const [monthlyDepositReais, setMonthlyDepositReais] = React.useState(800);
  const [annualYieldPercent, setAnnualYieldPercent] = React.useState(10.5);

  const result = React.useMemo(
    () =>
      simulateEmergencyFund({
        monthlyEssentialExpensesCents: Math.round(monthlyExpensesReais * 100),
        coverageMonths,
        currentReserveCents: Math.round(currentReserveReais * 100),
        monthlyDepositCents: Math.round(monthlyDepositReais * 100),
        annualYieldPercent,
      }),
    [
      monthlyExpensesReais,
      coverageMonths,
      currentReserveReais,
      monthlyDepositReais,
      annualYieldPercent,
    ]
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          <CardTitle className="text-lg">Simulador de Reserva de Emergência</CardTitle>
        </div>
        <CardDescription>
          Descubra o tamanho ideal do seu colchão financeiro e em quantos meses você o alcança
          aplicando em liquidez diária.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Perfis de cobertura">
          {PROFILES.map((profile) => (
            <button
              key={profile.months}
              type="button"
              onClick={() => setCoverageMonths(profile.months)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                coverageMonths === profile.months
                  ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {profile.label}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="ef-expenses"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Gastos essenciais mensais (R$)
            </label>
            <input
              id="ef-expenses"
              type="number"
              min={0}
              step={100}
              value={monthlyExpensesReais}
              onChange={(e) => setMonthlyExpensesReais(Math.max(0, Number(e.target.value) || 0))}
              className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="ef-months"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Meses de cobertura ({coverageMonths} meses)
            </label>
            <input
              id="ef-months"
              type="range"
              min={1}
              max={18}
              value={coverageMonths}
              onChange={(e) => setCoverageMonths(Number(e.target.value))}
              className="mt-2 w-full accent-emerald-600"
            />
          </div>

          <div>
            <label
              htmlFor="ef-current"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Valor já guardado (R$)
            </label>
            <input
              id="ef-current"
              type="number"
              min={0}
              step={100}
              value={currentReserveReais}
              onChange={(e) => setCurrentReserveReais(Math.max(0, Number(e.target.value) || 0))}
              className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="ef-deposit"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Aporte mensal planejado (R$)
            </label>
            <input
              id="ef-deposit"
              type="number"
              min={0}
              step={50}
              value={monthlyDepositReais}
              onChange={(e) => setMonthlyDepositReais(Math.max(0, Number(e.target.value) || 0))}
              className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="ef-yield"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Rendimento líquido estimado (% ao ano — ex.: Tesouro Selic / CDB 100% CDI)
            </label>
            <input
              id="ef-yield"
              type="number"
              min={0}
              max={30}
              step={0.5}
              value={annualYieldPercent}
              onChange={(e) => setAnnualYieldPercent(Math.max(0, Number(e.target.value) || 0))}
              className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm sm:max-w-xs"
            />
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl bg-[var(--bg-subtle)] p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Meta da Reserva</p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-[var(--text-primary)]">
              {formatCentsToBRL(result.targetReserveCents)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Falta acumular</p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-amber-600 dark:text-amber-400">
              {formatCentsToBRL(result.remainingCents)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Prazo estimado</p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
              {result.monthsWithYield === 0
                ? "Meta atingida!"
                : result.monthsWithYield !== null
                  ? `${result.monthsWithYield} ${result.monthsWithYield === 1 ? "mês" : "meses"}`
                  : "Defina um aporte"}
            </p>
            {result.monthsWithoutYield !== null &&
              result.monthsWithYield !== null &&
              result.monthsWithoutYield > result.monthsWithYield && (
                <p className="text-[11px] text-[var(--text-muted)]">
                  {result.monthsWithoutYield - result.monthsWithYield} meses mais rápido com
                  rendimento
                </p>
              )}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
            <span className="text-[var(--text-secondary)]">Progresso atual da reserva</span>
            <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
              {result.progressPercent}%
            </span>
          </div>
          <div
            className="h-3 overflow-hidden rounded-full bg-[var(--bg-subtle)]"
            role="progressbar"
            aria-valuenow={result.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progresso atual da reserva de emergência"
          >
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${result.progressPercent}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
