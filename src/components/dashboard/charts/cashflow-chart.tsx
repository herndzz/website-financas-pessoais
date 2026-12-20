"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCentsToBRL } from "@/lib/money";
import type { MonthlyAggregation } from "@/server/services/report-service";

export function CashflowChart({
  data,
  title = "Fluxo de Caixa Mensal",
  description = "Comparativo de receitas e despesas ao longo do período selecionado.",
}: {
  data: MonthlyAggregation[];
  title?: string;
  description?: string;
}) {
  const [showTable, setShowTable] = React.useState(false);

  const chartData = React.useMemo(
    () =>
      data.map((m) => ({
        label: m.label,
        receitas: Number((m.incomeCents / 100).toFixed(2)),
        despesas: Number((m.expenseCents / 100).toFixed(2)),
      })),
    [data]
  );

  const totalIncome = data.reduce((acc, m) => acc + m.incomeCents, 0);
  const totalExpense = data.reduce((acc, m) => acc + m.expenseCents, 0);

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          {showTable ? "Ver gráfico" : "Tabela acessível"}
        </button>
      </CardHeader>

      <CardContent>
        {data.length === 0 ? (
          <p className="py-12 text-center text-sm text-[var(--text-muted)]">
            Sem movimentações registradas no período.
          </p>
        ) : showTable ? (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-2 font-semibold">Mês</th>
                  <th className="px-3 py-2 font-semibold">Receitas</th>
                  <th className="px-3 py-2 font-semibold">Despesas</th>
                  <th className="px-3 py-2 font-semibold">Saldo Líquido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {data.map((row) => (
                  <tr key={row.month}>
                    <td className="px-3 py-2 font-semibold">{row.label}</td>
                    <td className="tabular-nums px-3 py-2 text-emerald-700 dark:text-emerald-400">
                      {formatCentsToBRL(row.incomeCents)}
                    </td>
                    <td className="tabular-nums px-3 py-2 text-red-600 dark:text-red-400">
                      {formatCentsToBRL(row.expenseCents)}
                    </td>
                    <td className="tabular-nums px-3 py-2 font-bold">
                      {formatCentsToBRL(row.netCents, { signed: true })}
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
              aria-label={`Gráfico de barras do fluxo mensal: total de receitas ${formatCentsToBRL(totalIncome)} e despesas ${formatCentsToBRL(totalExpense)} em ${data.length} meses.`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    tickFormatter={(v) => `R$ ${Math.round(Number(v) / 1000)}k`}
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
                  <Bar
                    dataKey="receitas"
                    name="Receitas"
                    fill="#059669"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="despesas"
                    name="Despesas"
                    fill="#e11d48"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <figcaption className="sr-only">
              Totais no período: Receitas {formatCentsToBRL(totalIncome)} e Despesas{" "}
              {formatCentsToBRL(totalExpense)}.
            </figcaption>
          </figure>
        )}
      </CardContent>
    </Card>
  );
}
