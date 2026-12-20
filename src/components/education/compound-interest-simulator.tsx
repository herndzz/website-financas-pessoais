"use client";

import * as React from "react";
import { TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCentsToBRL } from "@/lib/money";
import { simulateCompoundInterest } from "@/lib/simulators";

export function CompoundInterestSimulator() {
  const [initialReais, setInitialReais] = React.useState(5000);
  const [monthlyReais, setMonthlyReais] = React.useState(600);
  const [annualRate, setAnnualRate] = React.useState(11);
  const [years, setYears] = React.useState(10);
  const [inflationRate, setInflationRate] = React.useState(4.5);
  const [showTable, setShowTable] = React.useState(false);

  const result = React.useMemo(
    () =>
      simulateCompoundInterest({
        initialCents: Math.round(initialReais * 100),
        monthlyContributionCents: Math.round(monthlyReais * 100),
        annualInterestPercent: annualRate,
        months: years * 12,
        annualInflationPercent: inflationRate,
      }),
    [initialReais, monthlyReais, annualRate, years, inflationRate]
  );

  const chartData = React.useMemo(
    () =>
      result.series.map((p) => ({
        label: p.label,
        investido: Number((p.investedCents / 100).toFixed(2)),
        total: Number((p.totalCents / 100).toFixed(2)),
        poderCompra: Number((p.realTotalCents / 100).toFixed(2)),
      })),
    [result.series]
  );

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <TrendingUp className="h-5 w-5" aria-hidden="true" />
            <CardTitle className="text-lg">Simulador de Juros Compostos</CardTitle>
          </div>
          <CardDescription>
            Compare total aportado, juros acumulados e poder de compra descontando a inflação.
          </CardDescription>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          {showTable ? "Ver gráfico" : "Ver tabela acessível"}
        </button>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label
              htmlFor="ci-initial"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Aporte inicial (R$)
            </label>
            <input
              id="ci-initial"
              type="number"
              min={0}
              step={500}
              value={initialReais}
              onChange={(e) => setInitialReais(Math.max(0, Number(e.target.value) || 0))}
              className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="ci-monthly"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Aporte mensal (R$)
            </label>
            <input
              id="ci-monthly"
              type="number"
              min={0}
              step={100}
              value={monthlyReais}
              onChange={(e) => setMonthlyReais(Math.max(0, Number(e.target.value) || 0))}
              className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="ci-rate"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Taxa (% a.a.)
            </label>
            <input
              id="ci-rate"
              type="number"
              min={0}
              max={40}
              step={0.5}
              value={annualRate}
              onChange={(e) => setAnnualRate(Math.max(0, Number(e.target.value) || 0))}
              className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="ci-years"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Prazo (anos)
            </label>
            <input
              id="ci-years"
              type="number"
              min={1}
              max={45}
              value={years}
              onChange={(e) => setYears(Math.max(1, Math.min(45, Number(e.target.value) || 1)))}
              className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="ci-inflation"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Inflação (% a.a.)
            </label>
            <input
              id="ci-inflation"
              type="number"
              min={0}
              max={20}
              step={0.5}
              value={inflationRate}
              onChange={(e) => setInflationRate(Math.max(0, Number(e.target.value) || 0))}
              className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl bg-[var(--bg-subtle)] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Total Investido</p>
            <p className="tabular-nums mt-1 text-base font-extrabold text-[var(--text-primary)]">
              {formatCentsToBRL(result.totalInvestedCents)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Juros Acumulados</p>
            <p className="tabular-nums mt-1 text-base font-extrabold text-emerald-600 dark:text-emerald-400">
              {formatCentsToBRL(result.totalInterestCents)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Patrimônio Nominal</p>
            <p className="tabular-nums mt-1 text-base font-extrabold text-[var(--text-primary)]">
              {formatCentsToBRL(result.finalBalanceCents)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">Poder de Compra Real</p>
            <p className="tabular-nums mt-1 text-base font-extrabold text-sky-600 dark:text-sky-400">
              {formatCentsToBRL(result.realFinalBalanceCents)}
            </p>
          </div>
        </div>

        {showTable ? (
          <div className="max-h-72 overflow-auto rounded-xl border border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-2 font-semibold">Período</th>
                  <th className="px-3 py-2 font-semibold">Investido</th>
                  <th className="px-3 py-2 font-semibold">Juros</th>
                  <th className="px-3 py-2 font-semibold">Total Nominal</th>
                  <th className="px-3 py-2 font-semibold">Valor Real</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {result.series.map((p) => (
                  <tr key={p.month}>
                    <td className="px-3 py-2 font-medium">{p.label}</td>
                    <td className="tabular-nums px-3 py-2">{formatCentsToBRL(p.investedCents)}</td>
                    <td className="tabular-nums px-3 py-2 text-emerald-600 dark:text-emerald-400">
                      {formatCentsToBRL(p.interestCents)}
                    </td>
                    <td className="tabular-nums px-3 py-2 font-semibold">
                      {formatCentsToBRL(p.totalCents)}
                    </td>
                    <td className="tabular-nums px-3 py-2 text-sky-600 dark:text-sky-400">
                      {formatCentsToBRL(p.realTotalCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <figure>
            <div
              className="h-72 w-full"
              role="img"
              aria-label={`Gráfico de evolução de juros compostos em ${years} anos: total nominal ${formatCentsToBRL(result.finalBalanceCents)}, sendo ${formatCentsToBRL(result.totalInvestedCents)} aportados e ${formatCentsToBRL(result.totalInterestCents)} em juros.`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fpTotalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    tickFormatter={(v) => `R$ ${Math.round(v / 1000)}k`}
                  />
                  <Tooltip
                    formatter={(value) => formatCentsToBRL(Math.round(Number(value ?? 0) * 100))}
                    contentStyle={{
                      backgroundColor: "var(--bg-surface)",
                      borderColor: "var(--border-subtle)",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Patrimônio Nominal"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fill="url(#fpTotalGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="poderCompra"
                    name="Poder de Compra Real"
                    stroke="#0284c7"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                  <Area
                    type="monotone"
                    dataKey="investido"
                    name="Total Aportado"
                    stroke="#64748b"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <figcaption className="mt-2 text-center text-xs text-[var(--text-muted)]">
              Taxa mensal equivalente: {result.monthlyRatePercent.toFixed(2)}% a.m. (capitalização
              composta).
            </figcaption>
          </figure>
        )}
      </CardContent>
    </Card>
  );
}
