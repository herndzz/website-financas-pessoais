"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  PiggyBank,
  Plus,
  RefreshCw,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { CashflowChart } from "@/components/dashboard/charts/cashflow-chart";
import { CategoryChart } from "@/components/dashboard/charts/category-chart";
import { TransactionFormModal } from "@/components/dashboard/transaction-form-modal";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { TransactionRow } from "@/db/schema";
import { getCategoryMeta } from "@/lib/categories";
import { formatCentsToBRL } from "@/lib/money";
import type { GoalWithMetrics } from "@/server/services/goal-service";
import type { FinancialReportResult } from "@/server/services/report-service";

function formatBrDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

export function OverviewClient() {
  const [report, setReport] = React.useState<FinancialReportResult | null>(null);
  const [recentTx, setRecentTx] = React.useState<TransactionRow[]>([]);
  const [goals, setGoals] = React.useState<GoalWithMetrics[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [repRes, txRes, goalsRes] = await Promise.all([
        fetch("/api/reports/summary?months=6"),
        fetch("/api/transactions?page=1&pageSize=6"),
        fetch("/api/goals"),
      ]);

      if (!repRes.ok || !txRes.ok || !goalsRes.ok) {
        throw new Error("Não foi possível carregar os dados do painel.");
      }

      const [repJson, txJson, goalsJson] = await Promise.all([
        repRes.json(),
        txRes.json(),
        goalsRes.json(),
      ]);

      setReport(repJson);
      setRecentTx(txJson.items ?? []);
      setGoals(goalsJson.goals ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar o painel.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Visão Geral</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Resumo dos últimos 6 meses de movimentações, categorias e progresso de metas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Atualizar
          </Button>
          <Button size="md" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nova Transação
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="error" title="Falha ao carregar">
          <div className="flex flex-wrap items-center gap-3">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => void loadData()}>
              Tentar novamente
            </Button>
          </div>
        </Alert>
      )}

      {/* KPIs */}
      {loading && !report ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="surface-card h-28 animate-pulse rounded-2xl bg-[var(--bg-subtle)]"
            />
          ))}
        </div>
      ) : (
        report && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                  <span>Saldo Líquido (6m)</span>
                  <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p
                  className={`tabular-nums mt-2 text-2xl font-extrabold ${
                    report.kpis.netBalanceCents >= 0
                      ? "text-[var(--text-primary)]"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {formatCentsToBRL(report.kpis.netBalanceCents)}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {report.kpis.transactionCount} lançamento(s) no período
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                  <span>Receitas Totais</span>
                  <ArrowUpRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="tabular-nums mt-2 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                  {formatCentsToBRL(report.kpis.totalIncomeCents)}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Entradas acumuladas nos últimos 6 meses
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                  <span>Despesas Totais</span>
                  <ArrowDownRight className="h-4 w-4 text-red-600 dark:text-red-400" />
                </div>
                <p className="tabular-nums mt-2 text-2xl font-extrabold text-red-600 dark:text-red-400">
                  {formatCentsToBRL(report.kpis.totalExpenseCents)}
                </p>
                <p className="tabular-nums mt-1 text-xs text-[var(--text-muted)]">
                  Média mensal: {formatCentsToBRL(report.kpis.averageMonthlyExpenseCents)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
                  <span>Taxa de Poupança</span>
                  <TrendingUp className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                </div>
                <p className="tabular-nums mt-2 text-2xl font-extrabold text-[var(--text-primary)]">
                  {report.kpis.savingsRatePercent}%
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Meta saudável (50/30/20): 20%+
                </p>
              </CardContent>
            </Card>
          </div>
        )
      )}

      {/* Gráficos */}
      {report && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <CashflowChart data={report.monthly} />
          </div>
          <div className="lg:col-span-5">
            <CategoryChart data={report.expensesByCategory} />
          </div>
        </div>
      )}

      {/* Transações Recentes + Metas */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Últimas Transações</CardTitle>
              <CardDescription>Lançamentos mais recentes da sua conta.</CardDescription>
            </div>
            <Link
              href="/painel/transacoes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Ver todas
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {recentTx.length === 0 ? (
              <EmptyState
                icon={<PiggyBank className="h-6 w-6" />}
                title="Nenhuma transação registrada"
                description="Adicione sua primeira receita ou despesa para começar a acompanhar seu fluxo financeiro."
                action={
                  <Button size="sm" onClick={() => setModalOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Registrar primeira transação
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {recentTx.map((tx) => {
                  const cat = getCategoryMeta(tx.category);
                  return (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {tx.title}
                        </p>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                          <span>{cat.label}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatBrDate(tx.date)}</span>
                        </div>
                      </div>
                      <span
                        className={`tabular-nums shrink-0 text-sm font-bold ${
                          tx.type === "INCOME"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        }`}
                      >
                        {tx.type === "INCOME" ? "+" : "-"}
                        {formatCentsToBRL(tx.amountCents)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Metas Financeiras</CardTitle>
              <CardDescription>Acompanhe seus objetivos de economia.</CardDescription>
            </div>
            <Link
              href="/painel/metas"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Gerenciar
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {goals.length === 0 ? (
              <EmptyState
                icon={<Target className="h-6 w-6" />}
                title="Sem metas cadastradas"
                description="Crie sua meta de reserva de emergência ou viagem e registre aportes mensais."
                action={
                  <Link
                    href="/painel/metas"
                    className="inline-flex h-9 items-center rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white"
                  >
                    Criar meta
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">
                {goals.slice(0, 3).map((goal) => (
                  <div
                    key={goal.id}
                    className="rounded-xl border border-[var(--border-subtle)] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                        {goal.title}
                      </p>
                      <Badge variant={goal.isCompleted ? "success" : "info"}>
                        {goal.progressPercent}%
                      </Badge>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${goal.progressPercent}%` }}
                      />
                    </div>
                    <p className="tabular-nums mt-1.5 text-xs text-[var(--text-muted)]">
                      {formatCentsToBRL(goal.currentCents)} de {formatCentsToBRL(goal.targetCents)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <TransactionFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => void loadData()}
      />
    </div>
  );
}
