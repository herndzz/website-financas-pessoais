"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCentsToBRL } from "@/lib/money";
import type { CategoryAggregation } from "@/server/services/report-service";

export function CategoryChart({
  data,
  title = "Despesas por Categoria",
  description = "Distribuição proporcional dos seus gastos no período.",
}: {
  data: CategoryAggregation[];
  title?: string;
  description?: string;
}) {
  const [showTable, setShowTable] = React.useState(false);

  const chartData = React.useMemo(
    () =>
      data.map((c) => ({
        name: c.label,
        value: Number((c.totalCents / 100).toFixed(2)),
        color: c.color,
        sharePercent: c.sharePercent,
      })),
    [data]
  );

  const grandTotal = data.reduce((acc, c) => acc + c.totalCents, 0);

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
            Nenhum lançamento encontrado nesta categoria.
          </p>
        ) : showTable ? (
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-2 font-semibold">Categoria</th>
                  <th className="px-3 py-2 font-semibold">Lançamentos</th>
                  <th className="px-3 py-2 font-semibold">Participação</th>
                  <th className="px-3 py-2 font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {data.map((row) => (
                  <tr key={row.category}>
                    <td className="px-3 py-2 font-semibold">
                      <span
                        className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: row.color }}
                        aria-hidden="true"
                      />
                      {row.label}
                    </td>
                    <td className="tabular-nums px-3 py-2">{row.count}</td>
                    <td className="tabular-nums px-3 py-2">{row.sharePercent}%</td>
                    <td className="tabular-nums px-3 py-2 font-bold">
                      {formatCentsToBRL(row.totalCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-12 sm:items-center">
            <figure className="sm:col-span-5">
              <div
                className="h-56 w-full"
                role="img"
                aria-label={`${title}: total ${formatCentsToBRL(grandTotal)} distribuído em ${data.length} categorias.`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {chartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatCentsToBRL(Math.round(Number(value ?? 0) * 100))}
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-subtle)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <figcaption className="text-center text-xs font-semibold text-[var(--text-muted)]">
                Total: <span className="tabular-nums">{formatCentsToBRL(grandTotal)}</span>
              </figcaption>
            </figure>

            <ul className="space-y-2.5 sm:col-span-7">
              {data.slice(0, 6).map((item) => (
                <li key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      {item.label}
                    </span>
                    <span className="tabular-nums text-[var(--text-secondary)]">
                      {formatCentsToBRL(item.totalCents)}{" "}
                      <span className="text-[var(--text-muted)]">({item.sharePercent}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${item.sharePercent}%`, backgroundColor: item.color }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
