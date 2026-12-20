"use client";

import * as React from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { TransactionRow } from "@/db/schema";
import {
  getCategoriesByType,
  RECURRENCE_LABELS,
  type RecurrenceType,
  type TransactionType,
} from "@/lib/categories";
import { formatCentsToInput, parseCurrencyToCents } from "@/lib/money";

export function TransactionFormModal({
  open,
  onClose,
  initial,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initial?: TransactionRow | null;
  onSaved: () => void;
}) {
  const isEditing = Boolean(initial);
  const [type, setType] = React.useState<TransactionType>("EXPENSE");
  const [title, setTitle] = React.useState("");
  const [amountText, setAmountText] = React.useState("");
  const [category, setCategory] = React.useState("alimentacao");
  const [date, setDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [recurrence, setRecurrence] = React.useState<RecurrenceType>("NONE");
  const [tagsText, setTagsText] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setType(initial.type);
      setTitle(initial.title);
      setAmountText(formatCentsToInput(initial.amountCents));
      setCategory(initial.category);
      setDate(initial.date);
      setRecurrence(initial.recurrence);
      setTagsText((initial.tags ?? []).join(", "));
      setDescription(initial.description ?? "");
    } else {
      setType("EXPENSE");
      setTitle("");
      setAmountText("");
      setCategory("alimentacao");
      setDate(new Date().toISOString().slice(0, 10));
      setRecurrence("NONE");
      setTagsText("");
      setDescription("");
    }
  }, [open, initial]);

  const categories = React.useMemo(() => getCategoriesByType(type), [type]);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const nextCats = getCategoriesByType(nextType);
    if (!nextCats.some((c) => c.slug === category) && nextCats[0]) {
      setCategory(nextCats[0].slug);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let amountCents: number;
    try {
      amountCents = parseCurrencyToCents(amountText);
      if (amountCents <= 0) {
        setError("Informe um valor maior que zero.");
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Valor inválido.");
      return;
    }

    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    setSaving(true);
    try {
      const endpoint = isEditing ? `/api/transactions/${initial!.id}` : "/api/transactions";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title,
          amountCents,
          category,
          date,
          recurrence,
          tags,
          description,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error?.message ?? "Não foi possível salvar a transação.");
        return;
      }

      onSaved();
      onClose();
    } catch {
      setError("Erro de conexão ao salvar transação.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Editar Transação" : "Nova Transação"}
      description="Valores são armazenados em centavos inteiros para precisão exata."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de lançamento">
          <button
            type="button"
            role="radio"
            aria-checked={type === "EXPENSE"}
            onClick={() => handleTypeSwitch("EXPENSE")}
            className={`h-10 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              type === "EXPENSE"
                ? "bg-red-600 text-white"
                : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            Despesa (Saída)
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={type === "INCOME"}
            onClick={() => handleTypeSwitch("INCOME")}
            className={`h-10 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              type === "INCOME"
                ? "bg-emerald-600 text-white"
                : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            Receita (Entrada)
          </button>
        </div>

        <div>
          <label
            htmlFor="tx-title"
            className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
          >
            Título *
          </label>
          <input
            id="tx-title"
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={type === "INCOME" ? "Ex.: Salário mensal" : "Ex.: Supermercado"}
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="tx-amount"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Valor (R$) *
            </label>
            <input
              id="tx-amount"
              type="text"
              inputMode="decimal"
              required
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
              placeholder="0,00"
              className="tabular-nums h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="tx-date"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Data *
            </label>
            <input
              id="tx-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="tx-category"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Categoria *
            </label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            >
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tx-recurrence"
              className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Recorrência
            </label>
            <select
              id="tx-recurrence"
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as RecurrenceType)}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
            >
              {(Object.keys(RECURRENCE_LABELS) as RecurrenceType[]).map((key) => (
                <option key={key} value={key}>
                  {RECURRENCE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="tx-tags"
            className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
          >
            Tags (separadas por vírgula)
          </label>
          <input
            id="tx-tags"
            type="text"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="essencial, fixo, cartao"
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="tx-desc"
            className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]"
          >
            Descrição (opcional)
          </label>
          <textarea
            id="tx-desc"
            rows={2}
            maxLength={400}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detalhes adicionais do lançamento"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving}>
            {isEditing ? "Salvar alterações" : "Adicionar transação"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
