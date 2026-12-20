import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

/**
 * Verificação de mesma origem (defesa complementar contra CSRF para requisições mutáveis).
 */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return;

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  try {
    const parsedOrigin = new URL(origin);
    const allowedHosts = new Set<string>();
    if (host) allowedHosts.add(host.toLowerCase());
    if (appUrl) {
      allowedHosts.add(new URL(appUrl).host.toLowerCase());
    }

    if (allowedHosts.size > 0 && !allowedHosts.has(parsedOrigin.host.toLowerCase())) {
      throw new AppError(403, "CSRF_ORIGIN_MISMATCH", "Origem da requisição não autorizada.");
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(403, "CSRF_INVALID_ORIGIN", "Cabeçalho Origin inválido.");
  }
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError(400, "INVALID_JSON", "Corpo da requisição deve ser um JSON válido.");
  }
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Verifique os campos informados e tente novamente.",
          details: error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  // Tratamento de códigos comuns do PostgreSQL
  const pgCode =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : undefined;

  if (pgCode === "23505") {
    return NextResponse.json(
      {
        error: {
          code: "CONFLICT",
          message: "Já existe um registro com os dados informados.",
        },
      },
      { status: 409 }
    );
  }

  if (pgCode === "22P02") {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_IDENTIFIER",
          message: "Identificador inválido na requisição.",
        },
      },
      { status: 400 }
    );
  }

  console.error("[API ERROR]", error);
  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Ocorreu um erro interno inesperado. Tente novamente em instantes.",
      },
    },
    { status: 500 }
  );
}
