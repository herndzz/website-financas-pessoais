"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

/**
 * Quando o cookie de acesso (15 min) expirou mas ainda há cookie de refresh (7 dias),
 * solicita rotação transparente em `POST /api/auth/refresh` e atualiza a árvore RSC.
 */
export function SessionRefreshGate() {
  const router = useRouter();

  React.useEffect(() => {
    let cancelled = false;
    async function refresh() {
      try {
        const res = await fetch("/api/auth/refresh", { method: "POST" });
        if (cancelled) return;
        if (res.ok) {
          router.refresh();
        } else {
          router.replace("/entrar");
        }
      } catch {
        if (!cancelled) router.replace("/entrar");
      }
    }
    void refresh();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6">
      <div className="surface-card flex items-center gap-3 rounded-2xl px-6 py-4 shadow-sm">
        <span
          aria-hidden="true"
          className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent"
        />
        <p className="text-sm font-medium text-[var(--text-secondary)]">
          Renovando sessão com segurança...
        </p>
      </div>
    </div>
  );
}
