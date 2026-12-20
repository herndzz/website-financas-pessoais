import { centsToDecimalString, parseCurrencyToCents } from "@/lib/money";
import type { RecurrenceType, TransactionType } from "@/lib/categories";
import type { TransactionCreateInput } from "@/lib/validators";

export interface ExportableTransaction {
  date: string;
  type: TransactionType;
  title: string;
  category: string;
  amountCents: number;
  description?: string | null;
  recurrence?: RecurrenceType;
  tags?: string[];
}

/**
 * Neutraliza injeção de fórmulas em planilhas (Excel/Sheets) e aplica escape RFC 4180.
 */
function escapeCsvCell(raw: string): string {
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n;]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/** Gera CSV UTF-8 com BOM para abertura sem perda de acentuação no Excel pt-BR. */
export function transactionsToCsv(rows: readonly ExportableTransaction[]): string {
  const headers = [
    "data",
    "tipo",
    "titulo",
    "categoria",
    "valor_brl",
    "valor_centavos",
    "recorrencia",
    "tags",
    "descricao",
  ];

  const lines = [
    headers.join(","),
    ...rows.map((tx) => {
      const cells = [
        tx.date,
        tx.type === "INCOME" ? "RECEITA" : "DESPESA",
        tx.title,
        tx.category,
        centsToDecimalString(tx.amountCents),
        String(tx.amountCents),
        tx.recurrence ?? "NONE",
        (tx.tags ?? []).join("|"),
        tx.description ?? "",
      ];
      return cells.map((cell) => escapeCsvCell(cell)).join(",");
    }),
  ];

  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeDate(value: unknown): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    // YYYY-MM-DD ou ISO timestamp
    const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoMatch?.[1]) return isoMatch[1];

    // DD/MM/YYYY (formato brasileiro comum em planilhas)
    const brMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (brMatch) {
      return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
    }

    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return new Date().toISOString().slice(0, 10);
}

function normalizeType(value: unknown): TransactionType {
  const s = String(value ?? "")
    .trim()
    .toLowerCase();
  if (["income", "receita", "entrada", "entry", "credito", "crédito"].includes(s)) {
    return "INCOME";
  }
  return "EXPENSE";
}

function normalizeRecurrence(value: unknown): RecurrenceType {
  const s = String(value ?? "")
    .trim()
    .toUpperCase();
  if (s === "WEEKLY" || s === "SEMANAL") return "WEEKLY";
  if (s === "MONTHLY" || s === "MENSAL") return "MONTHLY";
  if (s === "YEARLY" || s === "ANUAL") return "YEARLY";
  return "NONE";
}

/**
 * Faz parse de CSV (exportado desta plataforma ou planilha pt-BR) em transações prontas para validação Zod.
 */
export function parseCsvTransactions(csvText: string): TransactionCreateInput[] {
  const cleaned = csvText.replace(/^\uFEFF/, "").trim();
  if (!cleaned) return [];

  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error("O arquivo CSV precisa conter cabeçalho e ao menos uma linha de dados.");
  }

  const headerLine = lines[0] ?? "";
  const delimiter = headerLine.split(";").length > headerLine.split(",").length ? ";" : ",";
  const headers = splitCsvLine(headerLine, delimiter).map((h) =>
    h
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9_]/g, "")
  );

  const findCol = (aliases: string[]): number => headers.findIndex((h) => aliases.includes(h));

  const idxDate = findCol(["data", "date"]);
  const idxType = findCol(["tipo", "type", "tipooperacao", "operacao"]);
  const idxTitle = findCol(["titulo", "title", "nome", "nomeoperacao"]);
  const idxCategory = findCol(["categoria", "category"]);
  const idxCents = findCol(["valor_centavos", "amountcents", "centavos"]);
  const idxAmount = findCol(["valor_brl", "valor", "amount"]);
  const idxRecurrence = findCol(["recorrencia", "recurrence"]);
  const idxTags = findCol(["tags"]);
  const idxDesc = findCol(["descricao", "description"]);

  if (idxTitle === -1 || (idxCents === -1 && idxAmount === -1)) {
    throw new Error(
      "Cabeçalho CSV inválido. Inclua ao menos as colunas 'titulo' (ou 'nome') e 'valor' (ou 'valor_brl')."
    );
  }

  const items: TransactionCreateInput[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const cols = splitCsvLine(line, delimiter);

    const rawTitle = (cols[idxTitle] ?? "").replace(/^'/, "").trim();
    if (!rawTitle) continue;

    let amountCents = 0;
    if (idxCents !== -1 && cols[idxCents]) {
      amountCents = Math.abs(Number.parseInt(cols[idxCents] ?? "0", 10));
    } else if (idxAmount !== -1 && cols[idxAmount]) {
      amountCents = Math.abs(parseCurrencyToCents(cols[idxAmount] ?? "0"));
    }

    if (!Number.isFinite(amountCents) || amountCents <= 0) continue;

    const rawTags = idxTags !== -1 ? (cols[idxTags] ?? "") : "";
    const tags = rawTags
      .split(/[|,]/)
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    items.push({
      date: normalizeDate(idxDate !== -1 ? cols[idxDate] : undefined),
      type: normalizeType(idxType !== -1 ? cols[idxType] : "EXPENSE"),
      title: rawTitle.slice(0, 120),
      category: (idxCategory !== -1 && cols[idxCategory]?.trim().toLowerCase()) || "outros",
      amountCents,
      recurrence: normalizeRecurrence(idxRecurrence !== -1 ? cols[idxRecurrence] : "NONE"),
      tags,
      description: (idxDesc !== -1 ? (cols[idxDesc] ?? "") : "").replace(/^'/, "").slice(0, 400),
    });
  }

  return items;
}

/**
 * Faz parse de JSON moderno (exportado desta plataforma) OU formato legado UEMG
 * (IndexedDB/localStorage: `{ receitas: [], saidas: [] }` ou lista de `RegistroFinanceiro`).
 */
export function parseLegacyOrModernJson(jsonText: string): TransactionCreateInput[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error("Arquivo JSON inválido ou malformado.");
  }

  const rawEntries: Array<Record<string, unknown>> = [];

  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (item && typeof item === "object") {
        rawEntries.push(item as Record<string, unknown>);
      }
    }
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.transactions)) {
      for (const item of obj.transactions) {
        if (item && typeof item === "object") {
          rawEntries.push(item as Record<string, unknown>);
        }
      }
    }
    // Formato legado UEMG: objeto Usuario com `receitas` e `saidas`
    if (Array.isArray(obj.receitas)) {
      for (const item of obj.receitas) {
        if (item && typeof item === "object") {
          rawEntries.push({ ...(item as Record<string, unknown>), tipoOperacao: "entry" });
        }
      }
    }
    if (Array.isArray(obj.saidas)) {
      for (const item of obj.saidas) {
        if (item && typeof item === "object") {
          rawEntries.push({ ...(item as Record<string, unknown>), tipoOperacao: "exit" });
        }
      }
    }
    // Formato legado localStorage("sessao"): { usuario: { receitas, saidas } }
    if (obj.usuario && typeof obj.usuario === "object") {
      const userObj = obj.usuario as Record<string, unknown>;
      if (Array.isArray(userObj.receitas)) {
        for (const item of userObj.receitas) {
          if (item && typeof item === "object") {
            rawEntries.push({ ...(item as Record<string, unknown>), tipoOperacao: "entry" });
          }
        }
      }
      if (Array.isArray(userObj.saidas)) {
        for (const item of userObj.saidas) {
          if (item && typeof item === "object") {
            rawEntries.push({ ...(item as Record<string, unknown>), tipoOperacao: "exit" });
          }
        }
      }
    }
  }

  const result: TransactionCreateInput[] = [];

  for (const entry of rawEntries) {
    const title = String(entry.title ?? entry.nomeOperacao ?? entry.nome ?? "").trim();
    if (!title) continue;

    let amountCents = 0;
    if (typeof entry.amountCents === "number" && Number.isInteger(entry.amountCents)) {
      amountCents = Math.abs(entry.amountCents);
    } else if (entry.valor !== undefined) {
      amountCents = Math.abs(parseCurrencyToCents(entry.valor as string | number));
    } else if (entry.amount !== undefined) {
      amountCents = Math.abs(parseCurrencyToCents(entry.amount as string | number));
    }

    if (!Number.isFinite(amountCents) || amountCents <= 0) continue;

    const rawTags = entry.tags;
    const tags = Array.isArray(rawTags)
      ? rawTags
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 8)
      : typeof rawTags === "string"
        ? rawTags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
            .slice(0, 8)
        : [];

    result.push({
      title: title.slice(0, 120),
      type: normalizeType(entry.type ?? entry.tipoOperacao ?? entry.tipo),
      amountCents,
      category: String(entry.category ?? entry.categoria ?? "outros")
        .trim()
        .toLowerCase()
        .slice(0, 50),
      description: String(entry.description ?? entry.descricao ?? "")
        .trim()
        .slice(0, 400),
      date: normalizeDate(entry.date ?? entry.data),
      recurrence: normalizeRecurrence(entry.recurrence ?? entry.recorrencia),
      tags,
    });
  }

  return result;
}
