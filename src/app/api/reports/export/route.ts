import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { transactionsToCsv } from "@/lib/csv";
import { transactionTypeSchema } from "@/lib/validators";
import { attachAuthCookies, resolveApiSession } from "@/server/auth/session";
import { AppError, handleApiError } from "@/server/http";
import { getTransactionsForExport } from "@/server/services/report-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await resolveApiSession(request);
    if (!session) {
      throw new AppError(401, "UNAUTHORIZED", "Faça login para exportar seus dados.");
    }

    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") || "csv").toLowerCase();
    const rawType = searchParams.get("type");
    const type = rawType ? transactionTypeSchema.parse(rawType) : undefined;
    const from = searchParams.get("from") || undefined;
    const to = searchParams.get("to") || undefined;
    const category = searchParams.get("category") || undefined;

    const rows = await getTransactionsForExport(getDb(), session.user.id, {
      from,
      to,
      type,
      category,
    });

    const dateStamp = new Date().toISOString().slice(0, 10);

    if (format === "json") {
      const payload = JSON.stringify(
        {
          version: 2,
          exportedAt: new Date().toISOString(),
          count: rows.length,
          transactions: rows.map((r) => ({
            date: r.date,
            type: r.type,
            title: r.title,
            category: r.category,
            amountCents: r.amountCents,
            description: r.description,
            recurrence: r.recurrence,
            tags: r.tags,
          })),
        },
        null,
        2
      );

      const response = new NextResponse(payload, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="financas-pessoais-${dateStamp}.json"`,
        },
      });
      if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
      return response;
    }

    const csv = transactionsToCsv(rows);
    const response = new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="financas-pessoais-${dateStamp}.csv"`,
      },
    });
    if (session.refreshedTokens) attachAuthCookies(response, session.refreshedTokens);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
