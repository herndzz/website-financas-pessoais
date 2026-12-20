"use client";

import * as React from "react";
import { Database, Download, FileJson, FileSpreadsheet, Upload } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { parseCsvTransactions, parseLegacyOrModernJson } from "@/lib/csv";
import { formatCentsToBRL } from "@/lib/money";
import type { TransactionCreateInput } from "@/lib/validators";

async function readLegacyIndexedDbRecords(): Promise<TransactionCreateInput[]> {
  if (typeof window === "undefined") return [];
  const extracted: TransactionCreateInput[] = [];

  // 1. Verifica localStorage("sessao") do projeto legado UEMG (apenas leitura de registros financeiros, nunca auth)
  try {
    const rawSession = window.localStorage.getItem("sessao");
    if (rawSession) {
      extracted.push(...parseLegacyOrModernJson(rawSession));
    }
  } catch {
    // ignora
  }

  // 2. Verifica IndexedDB("MinhasFinancasDB", store "Usuarios") se existir no navegador
  if ("indexedDB" in window) {
    try {
      const dbRecords = await new Promise<unknown[]>((resolve) => {
        const req = window.indexedDB.open("MinhasFinancasDB");
        req.onerror = () => resolve([]);
        req.onupgradeneeded = () => {
          // Não cria banco novo caso o usuário não tenha dados legados
          req.transaction?.abort();
          resolve([]);
        };
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("Usuarios")) {
            db.close();
            resolve([]);
            return;
          }
          const tx = db.transaction("Usuarios", "readonly");
          const store = tx.objectStore("Usuarios");
          const getAll = store.getAll();
          getAll.onsuccess = () => {
            db.close();
            resolve(Array.isArray(getAll.result) ? getAll.result : []);
          };
          getAll.onerror = () => {
            db.close();
            resolve([]);
          };
        };
      });

      for (const userRecord of dbRecords) {
        extracted.push(...parseLegacyOrModernJson(JSON.stringify(userRecord)));
      }
    } catch {
      // ignora
    }
  }

  return extracted;
}

export function LegacyImportModal({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}) {
  const [preview, setPreview] = React.useState<TransactionCreateInput[]>([]);
  const [sourceLabel, setSourceLabel] = React.useState<string>("");
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [importing, setImporting] = React.useState(false);

  const resetState = () => {
    setPreview([]);
    setSourceLabel("");
    setError(null);
    setSuccess(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    resetState();
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = file.name.toLowerCase().endsWith(".json")
        ? parseLegacyOrModernJson(text)
        : parseCsvTransactions(text);

      if (parsed.length === 0) {
        setError("Nenhuma transação válida foi encontrada no arquivo selecionado.");
        return;
      }

      setPreview(parsed);
      setSourceLabel(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao interpretar o arquivo.");
    }
  };

  const handleScanBrowserLegacy = async () => {
    resetState();
    const found = await readLegacyIndexedDbRecords();
    if (found.length === 0) {
      setError(
        "Nenhum registro financeiro legado foi encontrado no IndexedDB (MinhasFinancasDB) ou localStorage deste navegador."
      );
      return;
    }
    setPreview(found);
    setSourceLabel("Navegador legado (IndexedDB / localStorage UEMG)");
  };

  const handleConfirmImport = async () => {
    if (preview.length === 0) return;
    setImporting(true);
    setError(null);

    try {
      const res = await fetch("/api/transactions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactions: preview.slice(0, 500) }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.error?.message ?? "Falha ao importar transações para sua conta.");
        return;
      }

      setSuccess(`${data.importedCount} transação(ões) importadas com sucesso para o PostgreSQL!`);
      setPreview([]);
      onImported();
    } catch {
      setError("Erro de rede ao enviar importação.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        resetState();
        onClose();
      }}
      title="Importar & Exportar Dados (CSV / JSON / Legado UEMG)"
      description="Migre lançamentos de planilhas CSV, backups JSON ou dados antigos salvos no navegador (sem autenticação client-side)."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        {/* Exportar */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Exportar suas transações atuais
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Baixe seus registros filtrados pela sua conta autenticada em formato aberto.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href="/api/reports/export?format=csv"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Baixar CSV (Excel)
            </a>
            <a
              href="/api/reports/export?format=json"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]"
            >
              <FileJson className="h-4 w-4 text-sky-600" aria-hidden="true" />
              Baixar Backup JSON
            </a>
          </div>
        </div>

        {/* Importar */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Importar arquivo CSV ou JSON
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-emerald-500/60 bg-emerald-500/5 px-4 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300">
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Selecionar arquivo .csv ou .json</span>
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            <Button type="button" variant="outline" size="sm" onClick={handleScanBrowserLegacy}>
              <Database className="h-4 w-4" aria-hidden="true" />
              Buscar dados legados neste navegador
            </Button>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Aceita CSV com colunas <code>data, tipo, titulo, categoria, valor</code> ou JSON legado
            do projeto UEMG (<code>receitas</code>/<code>saidas</code>).
          </p>
        </div>

        {/* Pré-visualização */}
        {preview.length > 0 && (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {preview.length} registro(s) pronto(s) para importar
                </p>
                <p className="text-xs text-[var(--text-muted)]">Origem: {sourceLabel}</p>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                loading={importing}
                onClick={handleConfirmImport}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Confirmar importação
              </Button>
            </div>

            <div className="max-h-48 overflow-auto rounded-lg border border-[var(--border-subtle)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-2.5 py-1.5">Data</th>
                    <th className="px-2.5 py-1.5">Tipo</th>
                    <th className="px-2.5 py-1.5">Título</th>
                    <th className="px-2.5 py-1.5">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {preview.slice(0, 10).map((item, i) => (
                    <tr key={i}>
                      <td className="tabular-nums px-2.5 py-1.5">{item.date}</td>
                      <td className="px-2.5 py-1.5">
                        {item.type === "INCOME" ? "Receita" : "Despesa"}
                      </td>
                      <td className="px-2.5 py-1.5 font-medium">{item.title}</td>
                      <td className="tabular-nums px-2.5 py-1.5">
                        {formatCentsToBRL(item.amountCents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {preview.length > 10 && (
              <p className="text-xs text-[var(--text-muted)]">
                Exibindo 10 de {preview.length} registros.
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
