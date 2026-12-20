export type TransactionType = "INCOME" | "EXPENSE";
export type RecurrenceType = "NONE" | "WEEKLY" | "MONTHLY" | "YEARLY";

export interface CategoryMeta {
  slug: string;
  label: string;
  type: TransactionType | "BOTH";
  color: string;
}

export const CATEGORIES: readonly CategoryMeta[] = [
  // Receitas
  { slug: "salario", label: "Salário", type: "INCOME", color: "#059669" },
  { slug: "freelance", label: "Freelance / Extra", type: "INCOME", color: "#0d9488" },
  { slug: "investimentos", label: "Rendimentos", type: "INCOME", color: "#0284c7" },
  { slug: "outros-ganhos", label: "Outras Receitas", type: "INCOME", color: "#16a34a" },

  // Despesas
  { slug: "moradia", label: "Moradia", type: "EXPENSE", color: "#2563eb" },
  { slug: "alimentacao", label: "Alimentação", type: "EXPENSE", color: "#ea580c" },
  { slug: "transporte", label: "Transporte", type: "EXPENSE", color: "#7c3aed" },
  { slug: "saude", label: "Saúde", type: "EXPENSE", color: "#dc2626" },
  { slug: "educacao", label: "Educação", type: "EXPENSE", color: "#4f46e5" },
  { slug: "lazer", label: "Lazer", type: "EXPENSE", color: "#db2777" },
  { slug: "assinaturas", label: "Assinaturas & Contas", type: "EXPENSE", color: "#0891b2" },
  { slug: "reserva", label: "Aporte / Reserva", type: "EXPENSE", color: "#15803d" },
  { slug: "outros", label: "Outros", type: "BOTH", color: "#64748b" },
] as const;

export const GOAL_CATEGORIES = [
  { slug: "emergencia", label: "Reserva de Emergência" },
  { slug: "moradia", label: "Casa Própria / Reforma" },
  { slug: "viagem", label: "Viagem" },
  { slug: "educacao", label: "Estudos & Carreira" },
  { slug: "aposentadoria", label: "Independência Financeira" },
  { slug: "veiculo", label: "Veículo" },
  { slug: "outros", label: "Outro Objetivo" },
] as const;

export const RECURRENCE_LABELS: Record<RecurrenceType, string> = {
  NONE: "Única",
  WEEKLY: "Semanal",
  MONTHLY: "Mensal",
  YEARLY: "Anual",
};

const categoryMap = new Map<string, CategoryMeta>(CATEGORIES.map((c) => [c.slug, c]));

export function getCategoryMeta(slug: string): CategoryMeta {
  const normalized = slug.toLowerCase().trim();
  return (
    categoryMap.get(normalized) ?? {
      slug: normalized || "outros",
      label: slug || "Outros",
      type: "BOTH",
      color: "#64748b",
    }
  );
}

export function getCategoriesByType(type: TransactionType): CategoryMeta[] {
  return CATEGORIES.filter((c) => c.type === type || c.type === "BOTH");
}
