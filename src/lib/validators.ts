import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const dateStringSchema = z
  .string()
  .regex(isoDateRegex, "Use o formato de data AAAA-MM-DD.")
  .refine((val) => {
    const parsed = new Date(`${val}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(val);
  }, "Data inválida.");

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe seu nome completo (mínimo 2 caracteres).")
    .max(100, "Nome muito longo (máximo 100 caracteres)."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Informe um endereço de e-mail válido.")
    .max(160, "E-mail muito longo."),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres.")
    .max(128, "A senha deve ter no máximo 128 caracteres.")
    .regex(/[A-Za-z]/, "A senha deve conter ao menos uma letra.")
    .regex(/[0-9]/, "A senha deve conter ao menos um número."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Informe um endereço de e-mail válido."),
  password: z.string().min(1, "Informe sua senha.").max(128),
});

export const transactionTypeSchema = z.enum(["INCOME", "EXPENSE"]);
export const recurrenceTypeSchema = z.enum(["NONE", "WEEKLY", "MONTHLY", "YEARLY"]);

export const transactionCreateSchema = z.object({
  type: transactionTypeSchema,
  title: z
    .string()
    .trim()
    .min(2, "Informe um título com pelo menos 2 caracteres.")
    .max(120, "Título muito longo (máximo 120 caracteres)."),
  amountCents: z
    .number()
    .int("O valor em centavos deve ser inteiro.")
    .positive("O valor deve ser maior que zero.")
    .max(99_999_999_99, "Valor acima do limite permitido."),
  category: z.string().trim().min(1, "Selecione uma categoria.").max(50, "Categoria muito longa."),
  description: z
    .string()
    .trim()
    .max(400, "Descrição muito longa (máximo 400 caracteres).")
    .optional()
    .default(""),
  date: dateStringSchema,
  recurrence: recurrenceTypeSchema.optional().default("NONE"),
  tags: z
    .array(z.string().trim().min(1).max(24))
    .max(8, "Máximo de 8 tags por transação.")
    .optional()
    .default([]),
});

export const transactionUpdateSchema = transactionCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, "Informe ao menos um campo para atualizar.");

export const transactionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(15),
  type: transactionTypeSchema.optional(),
  category: z.string().trim().min(1).max(50).optional(),
  from: dateStringSchema.optional(),
  to: dateStringSchema.optional(),
  search: z.string().trim().max(100).optional(),
});

export const importTransactionsSchema = z.object({
  transactions: z
    .array(transactionCreateSchema)
    .min(1, "Envie ao menos uma transação para importar.")
    .max(500, "Limite máximo de 500 transações por importação."),
});

export const goalCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Informe o nome da meta (mínimo 2 caracteres).")
    .max(120, "Título muito longo."),
  targetCents: z
    .number()
    .int("O valor alvo em centavos deve ser inteiro.")
    .positive("O valor alvo deve ser maior que zero.")
    .max(99_999_999_99, "Valor acima do limite permitido."),
  currentCents: z
    .number()
    .int()
    .min(0, "O valor inicial não pode ser negativo.")
    .max(99_999_999_99)
    .optional()
    .default(0),
  category: z.string().trim().min(1).max(50).optional().default("emergencia"),
  targetDate: dateStringSchema.nullable().optional(),
  notes: z.string().trim().max(400).optional().default(""),
});

export const goalUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(120).optional(),
    targetCents: z.number().int().positive().max(99_999_999_99).optional(),
    category: z.string().trim().min(1).max(50).optional(),
    targetDate: dateStringSchema.nullable().optional(),
    notes: z.string().trim().max(400).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, "Informe ao menos um campo para atualizar.");

export const goalContributionSchema = z.object({
  amountCents: z
    .number()
    .int("O valor do aporte em centavos deve ser inteiro.")
    .positive("O aporte deve ser maior que zero.")
    .max(99_999_999_99, "Valor acima do limite permitido."),
  date: dateStringSchema,
  note: z.string().trim().max(200).optional().default(""),
});

export const reportQuerySchema = z.object({
  months: z.coerce.number().int().min(1).max(24).default(6),
  from: dateStringSchema.optional(),
  to: dateStringSchema.optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type TransactionCreateInput = z.infer<typeof transactionCreateSchema>;
export type TransactionUpdateInput = z.infer<typeof transactionUpdateSchema>;
export type TransactionQueryInput = z.infer<typeof transactionQuerySchema>;
export type GoalCreateInput = z.infer<typeof goalCreateSchema>;
export type GoalUpdateInput = z.infer<typeof goalUpdateSchema>;
export type GoalContributionInput = z.infer<typeof goalContributionSchema>;
export type ReportQueryInput = z.infer<typeof reportQuerySchema>;
