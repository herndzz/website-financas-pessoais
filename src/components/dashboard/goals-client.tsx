"use client";

import * as React from "react";
import { Calendar, CheckCircle2, Coins, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { GOAL_CATEGORIES } from "@/lib/categories";
import { formatCentsToBRL, formatCentsToInput, parseCurrencyToCents } from "@/lib/money";
import type { GoalWithMetrics } from "@/server/services/goal-service";

function formatBrDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

export function GoalsClient() {
  const [goals, setGoals] = React.useState<GoalWithMetrics[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Modal Criar/Editar Meta
  const [goalModalOpen, setGoalModalOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] = React.useState<GoalWithMetrics | null>(null);
  const [title, setTitle] = React.useState("");
  const [targetText, setTargetText] = React.useState("");
  const [initialText, setInitialText] = React.useState("0,00");
  const [category, setCategory] = React.useState("emergencia");
  const [targetDate, setTargetDate] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [savingGoal, setSavingGoal] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  // Modal Aporte
  const [contribGoal, setContribGoal] = React.useState<GoalWithMetrics | null>(null);
  const [contribAmountText, setContribAmountText] = React.useState("");
  const [contribDate, setContribDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [contribNote, setContribNote] = React.useState("");
  const [savingContrib, setSavingContrib] = React.useState(false);
  const [contribError, setContribError] = React.useState<string | null>(null);

  const loadGoals = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/goals");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message ?? "Erro ao carregar metas.");
      setGoals(data.goals ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar metas.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadGoals();
  }, [loadGoals]);

  const openCreateModal = () => {
    setEditingGoal(null);
    setTitle("");
    setTargetText("");
    setInitialText("0,00");
    setCategory("emergencia");
    setTargetDate("");
    setNotes("");
    setFormError(null);
    setGoalModalOpen(true);
  };

  const openEditModal = (goal: GoalWithMetrics) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setTargetText(formatCentsToInput(goal.targetCents));
    setInitialText(formatCentsToInput(goal.currentCents));
    setCategory(goal.category);
    setTargetDate(goal.targetDate ?? "");
    setNotes(goal.notes ?? "");
    setFormError(null);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    let targetCents: number;
    let currentCents = 0;
    try {
      targetCents = parseCurrencyToCents(targetText);
      if (targetCents <= 0) {
        setFormError("O valor alvo deve ser maior que zero.");
        return;
      }
      if (!editingGoal && initialText.trim()) {
        currentCents = Math.max(0, parseCurrencyToCents(initialText));
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Valor inválido.");
      return;
    }

    setSavingGoal(true);
    try {
      const endpoint = editingGoal ? `/api/goals/${editingGoal.id}` : "/api/goals";
      const method = editingGoal ? "PATCH" : "POST";
      const payload = editingGoal
        ? {
            title,
            targetCents,
            category,
            targetDate: targetDate || null,
            notes,
          }
        : {
            title,
            targetCents,
            currentCents,
            category,
            targetDate: targetDate || null,
            notes,
          };

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(json?.error?.message ?? "Não foi possível salvar a meta.");
        return;
      }
      setGoalModalOpen(false);
      void loadGoals();
    } catch {
      setFormError("Erro de conexão ao salvar meta.");
    } finally {
      setSavingGoal(false);
    }
  };

  const handleDeleteGoal = async (goal: GoalWithMetrics) => {
    if (!window.confirm(`Excluir a meta "${goal.title}" e seu histórico de aportes?`)) return;
    const res = await fetch(`/api/goals/${goal.id}`, { method: "DELETE" });
    if (res.ok) {
      void loadGoals();
    } else {
      const json = await res.json().catch(() => ({}));
      setError(json?.error?.message ?? "Falha ao excluir meta.");
    }
  };

  const handleSaveContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    setContribError(null);

    let amountCents: number;
    try {
      amountCents = parseCurrencyToCents(contribAmountText);
      if (amountCents <= 0) {
        setContribError("Informe um aporte maior que zero.");
        return;
      }
    } catch (err) {
      setContribError(err instanceof Error ? err.message : "Valor inválido.");
      return;
    }

    setSavingContrib(true);
    try {
      const res = await fetch(`/api/goals/${contribGoal.id}/contributions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountCents,
          date: contribDate,
          note: contribNote,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setContribError(json?.error?.message ?? "Não foi possível registrar o aporte.");
        return;
      }
      setContribGoal(null);
      setContribAmountText("");
      setContribNote("");
      void loadGoals();
    } catch {
      setContribError("Erro de conexão ao registrar aporte.");
    } finally {
      setSavingContrib(false);
    }
  };

  const totalSaved = goals.reduce((acc, g) => acc + g.currentCents, 0);
  const totalTarget = goals.reduce((acc, g) => acc + g.targetCents, 0);
  const completedCount = goals.filter((g) => g.isCompleted).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Metas Financeiras</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Defina objetivos claros, registre aportes e acompanhe seu progresso até 100%.
          </p>
        </div>

        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova Meta
        </Button>
      </div>

      {/* Resumo */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Total Acumulado</p>
            <p className="tabular-nums mt-1 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {formatCentsToBRL(totalSaved)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Soma dos Objetivos</p>
            <p className="tabular-nums mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
              {formatCentsToBRL(totalTarget)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Metas Concluídas</p>
            <p className="tabular-nums mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
              {completedCount} de {goals.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2" aria-busy="true">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="surface-card h-56 animate-pulse rounded-2xl bg-[var(--bg-subtle)]"
            />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="Nenhuma meta criada ainda"
          description="Comece criando sua reserva de emergência ou um objetivo de curto prazo para acompanhar cada aporte."
          action={
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Criar primeira meta
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {goals.map((goal) => {
            const catLabel =
              GOAL_CATEGORIES.find((c) => c.slug === goal.category)?.label ?? goal.category;
            return (
              <Card key={goal.id}>
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <Badge variant={goal.isCompleted ? "success" : "info"}>
                        {goal.isCompleted ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> Concluída
                          </>
                        ) : (
                          catLabel
                        )}
                      </Badge>
                      {goal.targetDate && (
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          Alvo: {formatBrDate(goal.targetDate)}
                        </span>
                      )}
                    </div>
                    <CardTitle className="text-lg">{goal.title}</CardTitle>
                    {goal.notes && <CardDescription className="mt-1">{goal.notes}</CardDescription>}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(goal)}
                      aria-label={`Editar meta ${goal.title}`}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteGoal(goal)}
                      aria-label={`Excluir meta ${goal.title}`}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div>
                    <div className="mb-1.5 flex items-baseline justify-between">
                      <span className="tabular-nums text-lg font-extrabold text-[var(--text-primary)]">
                        {formatCentsToBRL(goal.currentCents)}
                      </span>
                      <span className="tabular-nums text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        {goal.progressPercent}% de {formatCentsToBRL(goal.targetCents)}
                      </span>
                    </div>
                    <div
                      className="h-2.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]"
                      role="progressbar"
                      aria-valuenow={goal.progressPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progresso da meta ${goal.title}`}
                    >
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${goal.progressPercent}%` }}
                      />
                    </div>
                    <p className="tabular-nums mt-1.5 text-xs text-[var(--text-muted)]">
                      {goal.remainingCents > 0
                        ? `Faltam ${formatCentsToBRL(goal.remainingCents)} para concluir`
                        : "Parabéns! Objetivo financeiro atingido."}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <span className="text-xs font-medium text-[var(--text-muted)]">
                      {goal.contributions.length} aporte(s) registrado(s)
                    </span>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setContribGoal(goal);
                        setContribAmountText("");
                        setContribDate(new Date().toISOString().slice(0, 10));
                        setContribNote("");
                        setContribError(null);
                      }}
                    >
                      <Coins className="h-4 w-4" aria-hidden="true" />
                      Registrar Aporte
                    </Button>
                  </div>

                  {goal.contributions.length > 0 && (
                    <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Últimos Aportes
                      </p>
                      <ul className="space-y-1.5 text-xs">
                        {goal.contributions.slice(0, 3).map((c) => (
                          <li key={c.id} className="flex items-center justify-between gap-2">
                            <span className="truncate text-[var(--text-secondary)]">
                              <span className="tabular-nums font-medium">
                                {formatBrDate(c.date)}
                              </span>
                              {c.note ? ` · ${c.note}` : ""}
                            </span>
                            <span className="tabular-nums shrink-0 font-bold text-emerald-700 dark:text-emerald-400">
                              +{formatCentsToBRL(c.amountCents)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal Criar/Editar Meta */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? "Editar Meta Financeira" : "Nova Meta Financeira"}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          {formError && <Alert variant="error">{formError}</Alert>}

          <div>
            <label
              htmlFor="goal-title"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Nome da meta *
            </label>
            <input
              id="goal-title"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Reserva de Emergência (6 meses)"
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="goal-target"
                className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Valor alvo (R$) *
              </label>
              <input
                id="goal-target"
                type="text"
                inputMode="decimal"
                required
                value={targetText}
                onChange={(e) => setTargetText(e.target.value)}
                placeholder="20000,00"
                className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>

            {!editingGoal && (
              <div>
                <label
                  htmlFor="goal-initial"
                  className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Valor já guardado (R$)
                </label>
                <input
                  id="goal-initial"
                  type="text"
                  inputMode="decimal"
                  value={initialText}
                  onChange={(e) => setInitialText(e.target.value)}
                  placeholder="0,00"
                  className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
                />
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="goal-category"
                className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Categoria
              </label>
              <select
                id="goal-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              >
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="goal-date"
                className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Data alvo (opcional)
              </label>
              <input
                id="goal-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-notes"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Observações (opcional)
            </label>
            <textarea
              id="goal-notes"
              rows={2}
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Onde o dinheiro será aplicado, estratégia de aportes..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setGoalModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={savingGoal}>
              {editingGoal ? "Salvar alterações" : "Criar meta"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Registrar Aporte */}
      <Modal
        open={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title={`Registrar Aporte — ${contribGoal?.title ?? ""}`}
        description="O saldo acumulado da meta é atualizado atomicamente no PostgreSQL."
      >
        <form onSubmit={handleSaveContribution} className="space-y-4">
          {contribError && <Alert variant="error">{contribError}</Alert>}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contrib-amount"
                className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Valor do aporte (R$) *
              </label>
              <input
                id="contrib-amount"
                type="text"
                inputMode="decimal"
                required
                value={contribAmountText}
                onChange={(e) => setContribAmountText(e.target.value)}
                placeholder="500,00"
                className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="contrib-date"
                className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Data do aporte *
              </label>
              <input
                id="contrib-date"
                type="date"
                required
                value={contribDate}
                onChange={(e) => setContribDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contrib-note"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Nota (opcional)
            </label>
            <input
              id="contrib-note"
              type="text"
              maxLength={200}
              value={contribNote}
              onChange={(e) => setContribNote(e.target.value)}
              placeholder="Ex.: Aporte mensal automático"
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setContribGoal(null)}>
              Cancelar
            </Button>
            <Button type="submit" loading={savingContrib}>
              Confirmar aporte
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
