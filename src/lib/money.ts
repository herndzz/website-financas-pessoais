/**
 * Utilitários de precisão monetária em centavos (inteiros).
 * Evita erros de aritmética de ponto flutuante IEEE-754 (ex.: 0.1 + 0.2 !== 0.3).
 */

const MAX_CENTS = 999_999_999_99; // R$ 999.999.999,99

const brlFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const brlCompactFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

/**
 * Converte valores em string (formato pt-BR "1.234,56", en-US "1234.56" ou "R$ 89,90")
 * ou número finito para inteiro em centavos sem erro de ponto flutuante.
 */
export function parseCurrencyToCents(input: string | number): number {
  if (typeof input === "number") {
    if (!Number.isFinite(input)) {
      throw new Error("Valor monetário inválido.");
    }
    const cents = Math.round(input * 100);
    if (Math.abs(cents) > MAX_CENTS) {
      throw new Error("Valor monetário excede o limite suportado.");
    }
    return cents;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error("Valor monetário não informado.");
  }

  // Remove símbolo de moeda e espaços
  let cleaned = trimmed.replace(/[R$\s]/g, "");
  const isNegative = cleaned.startsWith("-");
  cleaned = cleaned.replace(/^[+-]/, "");

  if (!/^[0-9.,]+$/.test(cleaned)) {
    throw new Error("Formato de valor monetário inválido.");
  }

  const lastComma = cleaned.lastIndexOf(",");
  const lastDot = cleaned.lastIndexOf(".");

  let integerPart = cleaned;
  let decimalPart = "";

  if (lastComma !== -1 && lastDot !== -1) {
    // O separador mais à direita é o separador decimal
    if (lastComma > lastDot) {
      integerPart = cleaned.slice(0, lastComma).replace(/\./g, "");
      decimalPart = cleaned.slice(lastComma + 1);
    } else {
      integerPart = cleaned.slice(0, lastDot).replace(/,/g, "");
      decimalPart = cleaned.slice(lastDot + 1);
    }
  } else if (lastComma !== -1) {
    const after = cleaned.slice(lastComma + 1);
    if (after.length <= 2) {
      integerPart = cleaned.slice(0, lastComma).replace(/,/g, "");
      decimalPart = after;
    } else {
      // Vírgula usada como separador de milhar (ex.: 1,000)
      integerPart = cleaned.replace(/,/g, "");
    }
  } else if (lastDot !== -1) {
    const after = cleaned.slice(lastDot + 1);
    if (after.length <= 2) {
      integerPart = cleaned.slice(0, lastDot).replace(/\./g, "");
      decimalPart = after;
    } else {
      // Ponto usado como separador de milhar (ex.: 1.250)
      integerPart = cleaned.replace(/\./g, "");
    }
  }

  if (!/^\d+$/.test(integerPart || "0") || (decimalPart && !/^\d+$/.test(decimalPart))) {
    throw new Error("Formato numérico inválido.");
  }

  const normalizedInt = Number.parseInt(integerPart || "0", 10);
  // Arredonda caso haja mais de 2 dígitos decimais
  const paddedDecimals = (decimalPart + "00").slice(0, 3);
  const decimalCents = Math.round(Number.parseInt(paddedDecimals, 10) / 10);

  const totalCents = normalizedInt * 100 + decimalCents;
  const signedCents = isNegative ? -totalCents : totalCents;

  if (!Number.isSafeInteger(signedCents) || Math.abs(signedCents) > MAX_CENTS) {
    throw new Error("Valor monetário excede o limite suportado.");
  }

  return signedCents;
}

/** Formata centavos para moeda BRL (ex.: 123456 -> "R$ 1.234,56"). */
export function formatCentsToBRL(
  cents: number,
  options?: { signed?: boolean; compact?: boolean }
): string {
  const value = cents / 100;
  const formatted = options?.compact
    ? brlCompactFormatter.format(Math.abs(value))
    : brlFormatter.format(Math.abs(value));

  if (cents < 0) {
    return `-${formatted}`;
  }
  if (options?.signed && cents > 0) {
    return `+${formatted}`;
  }
  return formatted;
}

/** Formata centavos para edição em input pt-BR (ex.: 123456 -> "1234,56"). */
export function formatCentsToInput(cents: number): string {
  const abs = Math.abs(Math.trunc(cents));
  const reais = Math.floor(abs / 100);
  const centavos = String(abs % 100).padStart(2, "0");
  return `${cents < 0 ? "-" : ""}${reais},${centavos}`;
}

/** Converte centavos para string decimal exata com ponto (ex.: 123456 -> "1234.56"). */
export function centsToDecimalString(cents: number): string {
  const abs = Math.abs(Math.trunc(cents));
  const reais = Math.floor(abs / 100);
  const centavos = String(abs % 100).padStart(2, "0");
  return `${cents < 0 ? "-" : ""}${reais}.${centavos}`;
}

/** Soma segura de uma lista de centavos. */
export function sumCents(values: readonly number[]): number {
  return values.reduce((acc, item) => acc + Math.trunc(item), 0);
}

/** Calcula taxa de poupança (%) com 1 casa decimal. */
export function calculateSavingsRate(incomeCents: number, expenseCents: number): number {
  if (incomeCents <= 0) return 0;
  const net = incomeCents - expenseCents;
  return Math.round((net / incomeCents) * 1000) / 10;
}

/** Calcula progresso percentual (0 a 100) de uma meta financeira. */
export function calculateGoalProgress(currentCents: number, targetCents: number): number {
  if (targetCents <= 0) return 0;
  const raw = (currentCents / targetCents) * 100;
  return Math.min(100, Math.max(0, Math.round(raw * 10) / 10));
}
