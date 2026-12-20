"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Pencil, Plus, Search, Trash2, Upload, Wallet } from "lucide-react";
import { LegacyImportModal } from "@/components/dashboard/legacy-import-modal";
import { TransactionFormModal } from "@/components/dashboard/transaction-form-modal";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { TransactionRow } from "@/db/schema";
import { CATEGORIES, getCategoryMeta, RECURRENCE_LABELS } from "@/lib/categories";
import { formatCentsToBRL } from "@/lib/money";
import type { TransactionListResult } from "@/server/services/transaction-service";

function formatBrDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

export function TransactionsClient() {
  const [data, setData] = React.useState<TransactionListResult | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Filtros e paginação
  const [page, setPage] = React.useState(1);
  const [typeFilter, setTypeFilter] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [fromFilter, setFromFilter] = React.useState("");
  const [toFilter, setToFilter] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  // Modais
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TransactionRow | null>(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchList = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: "12" });
      if (typeFilter) params.set("type", typeFilter);
      if (categoryFilter) params.set("category", categoryFilter);
      if (fromFilter) params.set("from", fromFilter);
      if (toFilter) params.set("to", toFilter);
      if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());

      const res = await fetch(`/api/transactions?${params.toString()}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error?.message ?? "Erro ao carregar transações.");
      }
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar transações.");
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter, categoryFilter, fromFilter, toFilter, debouncedSearch]);

  React.useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const handleDelete = async (tx: TransactionRow) => {
    if (!window.confirm(`Deseja realmente excluir "${tx.title}"?`)) return;
    setDeletingId(tx.id);
    try {
      const res = await fetch(`/api/transactions/${tx.id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json?.error?.message ?? "Não foi possível excluir a transação.");
        return;
      }
      void fetchList();
    } finally {
      setDeletingId(null);
    }
  };

  const clearFilters = () => {
    setTypeFilter("");
    setCategoryFilter("");
    setFromFilter("");
    setToFilter("");
    setSearch("");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Transações</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Gerencie receitas, despesas, recorrências e importe ou exporte backups em CSV/JSON.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="md" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" aria-hidden="true" />
            Importar / Exportar
          </Button>
          <Button
            size="md"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nova Transação
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <label htmlFor="tx-search" className="sr-only">
                Buscar por título ou descrição
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="tx-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por título, descrição..."
                  className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-9 pr-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="tx-filter-type" className="sr-only">
                Filtrar por tipo
              </label>
              <select
                id="tx-filter-type"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                <option value="">Todos os tipos</option>
                <option value="INCOME">Receitas</option>
                <option value="EXPENSE">Despesas</option>
              </select>
            </div>

            <div>
              <label htmlFor="tx-filter-cat" className="sr-only">
                Filtrar por categoria
              </label>
              <select
                id="tx-filter-cat"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                <option value="">Todas categorias</option>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tx-filter-from" className="sr-only">
                Data inicial
              </label>
              <input
                id="tx-filter-from"
                type="date"
                value={fromFilter}
                onChange={(e) => {
                  setFromFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Data inicial"
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="tx-filter-to" className="sr-only">
                Data final
              </label>
              <input
                id="tx-filter-to"
                type="date"
                value={toFilter}
                onChange={(e) => {
                  setToFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Data final"
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
          </div>

          {(typeFilter || categoryFilter || fromFilter || toFilter || search) && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400 cursor-pointer"
              >
                Limpar filtros
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Totais do filtro atual */}
      {data && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="surface-card rounded-2xl p-4">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Receitas (filtro)</p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
              {formatCentsToBRL(data.summary.incomeCents)}
            </p>
          </div>
          <div className="surface-card rounded-2xl p-4">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Despesas (filtro)</p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-red-600 dark:text-red-400">
              {formatCentsToBRL(data.summary.expenseCents)}
            </p>
          </div>
          <div className="surface-card rounded-2xl p-4">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Saldo (filtro)</p>
            <p className="tabular-nums mt-1 text-lg font-extrabold text-[var(--text-primary)]">
              {formatCentsToBRL(data.summary.balanceCents, { signed: true })}
            </p>
          </div>
        </div>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {/* Lista / Tabela */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-6" aria-busy="true">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
              ))}
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Wallet className="h-6 w-6" />}
                title="Nenhuma transação encontrada"
                description="Ajuste os filtros ou registre um novo lançamento financeiro."
                action={
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditing(null);
                      setFormOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Nova Transação
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Data</th>
                      <th className="px-4 py-3 font-semibold">Título &amp; Tags</th>
                      <th className="px-4 py-3 font-semibold">Categoria</th>
                      <th className="px-4 py-3 font-semibold">Recorrência</th>
                      <th className="px-4 py-3 text-right font-semibold">Valor</th>
                      <th className="px-4 py-3 text-right font-semibold">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {data.items.map((tx) => {
                      const cat = getCategoryMeta(tx.category);
                      return (
                        <tr
                          key={tx.id}
                          className="transition-colors hover:bg-[var(--bg-subtle)]/50"
                        >
                          <td className="tabular-nums whitespace-nowrap px-4 py-3 text-xs font-medium text-[var(--text-muted)]">
                            {formatBrDate(tx.date)}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[var(--text-primary)]">{tx.title}</p>
                            {tx.description && (
                              <p className="line-clamp-1 text-xs text-[var(--text-muted)]">
                                {tx.description}
                              </p>
                            )}
                            {tx.tags && tx.tags.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {tx.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]"
                                  >
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <Badge variant="neutral">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: cat.color }}
                                aria-hidden="true"
                              />
                              {cat.label}
                            </Badge>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-[var(--text-muted)]">
                            {RECURRENCE_LABELS[tx.recurrence]}
                          </td>
                          <td
                            className={`tabular-nums whitespace-nowrap px-4 py-3 text-right font-bold ${
                              tx.type === "INCOME"
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-red-600 dark:text-red-400"
                            }`}
                          >
                            {tx.type === "INCOME" ? "+" : "-"}
                            {formatCentsToBRL(tx.amountCents)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditing(tx);
                                  setFormOpen(true);
                                }}
                                aria-label={`Editar ${tx.title}`}
                                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === tx.id}
                                onClick={() => void handleDelete(tx)}
                                aria-label={`Excluir ${tx.title}`}
                                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginação */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-muted)]">
                <span>
                  Página <strong>{data.pagination.page}</strong> de{" "}
                  <strong>{data.pagination.totalPages}</strong> ({data.pagination.totalItems}{" "}
                  registro(s))
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Anterior
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= data.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Próxima
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <TransactionFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        initial={editing}
        onSaved={() => void fetchList()}
      />

      <LegacyImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => void fetchList()}
      />
    </div>
  );
}
