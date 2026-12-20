"use client";

import * as React from "react";
import { FileJson, FileSpreadsheet } from "lucide-react";
import { CashflowChart } from "@/components/dashboard/charts/cashflow-chart";
import { CategoryChart } from "@/components/dashboard/charts/category-chart";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateSavingsRate, formatCentsToBRL } from "@/lib/money";
import type { FinancialReportResult } from "@/server/services/report-service";

const PRESETS = [
  { label: "Últimos 3 meses", months: 3 },
  { label: "Últimos 6 meses", months: 6 },
  { label: "Últimos 12 meses", months: 12 },
] as const;

export function ReportsClient() {
  const [months, setMonths] = React.useState(6);
  const [customFrom, setCustomFrom] = React.useState("");
  const [customTo, setCustomTo] = React.useState("");
  const [report, setReport] = React.useState<FinancialReportResult | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadReport = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (customFrom && customTo) {
        params.set("from", customFrom);
        params.set("to", customTo);
      } else {
        params.set("months", String(months));
      }

      const res = await fetch(`/api/reports/summary?${params.toString()}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error?.message ?? "Erro ao gerar relatório.");
      setReport(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao gerar relatório.");
    } finally {
      setLoading(false);
    }
  }, [months, customFrom, customTo]);

  React.useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const buildExportHref = (format: "csv" | "json") => {
    const params = new URLSearchParams({ format });
    if (report?.range.from) params.set("from", report.range.from);
    if (report?.range.to) params.set("to", report.range.to);
    return `/api/reports/export?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            Relatórios &amp; Exportação
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Agregações mensais, breakdown por categoria e exportação CSV compatível com Excel.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={buildExportHref("csv")}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950"
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Exportar CSV
          </a>
          <a
            href={buildExportHref("json")}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <FileJson className="h-4 w-4" aria-hidden="true" />
            Exportar JSON
          </a>
        </div>
      </div>

      {/* Filtro de período */}
      <Card>
        <CardContent className="flex flex-wrap items-end justify-between gap-4 p-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Períodos rápidos">
            {PRESETS.map((preset) => (
              <button
                key={preset.months}
                type="button"
                onClick={() => {
                  setCustomFrom("");
                  setCustomTo("");
                  setMonths(preset.months);
                }}
                className={`h-9 rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  !customFrom && !customTo && months === preset.months
                    ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label
                htmlFor="rep-from"
                className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]"
              >
                De
              </label>
              <input
                id="rep-from"
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="rep-to"
                className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]"
              >
                Até
              </label>
              <input
                id="rep-to"
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="error">{error}</Alert>}

      {loading && !report ? (
        <div className="h-72 animate-pulse rounded-2xl bg-[var(--bg-subtle)]" aria-busy="true" />
      ) : (
        report && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">Receitas</p>
                  <p className="tabular-nums mt-1 text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                    {formatCentsToBRL(report.kpis.totalIncomeCents)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">Despesas</p>
                  <p className="tabular-nums mt-1 text-xl font-extrabold text-red-600 dark:text-red-400">
                    {formatCentsToBRL(report.kpis.totalExpenseCents)}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    Resultado Líquido
                  </p>
                  <p className="tabular-nums mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                    {formatCentsToBRL(report.kpis.netBalanceCents, { signed: true })}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">Taxa de Poupança</p>
                  <p className="tabular-nums mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                    {report.kpis.savingsRatePercent}%
                  </p>
                </CardContent>
              </Card>
            </div>

            <CashflowChart
              data={report.monthly}
              title="Evolução Mensal do Período"
              description={`Período analisado: ${report.range.from} até ${report.range.to}.`}
            />

            <div className="grid gap-6 lg:grid-cols-2">
              <CategoryChart
                data={report.expensesByCategory}
                title="Despesas por Categoria"
                description="Onde seu dinheiro está concentrado."
              />
              <CategoryChart
                data={report.incomeByCategory}
                title="Receitas por Categoria"
                description="Fontes de entrada no período."
              />
            </div>

            {/* Tabela Consolidada Mensal */}
            <Card>
              <CardHeader>
                <CardTitle>Consolidado Mensal</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-y border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Mês</th>
                        <th className="px-4 py-3 text-right font-semibold">Receitas</th>
                        <th className="px-4 py-3 text-right font-semibold">Despesas</th>
                        <th className="px-4 py-3 text-right font-semibold">Saldo</th>
                        <th className="px-4 py-3 text-right font-semibold">Poupança</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {report.monthly.map((row) => {
                        const rate = calculateSavingsRate(row.incomeCents, row.expenseCents);
                        return (
                          <tr key={row.month}>
                            <td className="px-4 py-3 font-semibold">{row.label}</td>
                            <td className="tabular-nums px-4 py-3 text-right text-emerald-700 dark:text-emerald-400">
                              {formatCentsToBRL(row.incomeCents)}
                            </td>
                            <td className="tabular-nums px-4 py-3 text-right text-red-600 dark:text-red-400">
                              {formatCentsToBRL(row.expenseCents)}
                            </td>
                            <td className="tabular-nums px-4 py-3 text-right font-bold">
                              {formatCentsToBRL(row.netCents, { signed: true })}
                            </td>
                            <td className="tabular-nums px-4 py-3 text-right text-xs font-semibold text-[var(--text-secondary)]">
                              {rate}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )
      )}
    </div>
  );
}
