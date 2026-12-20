"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

export interface DashboardUser {
  id: string;
  name: string;
  email: string;
  isDemo: boolean;
}

const NAV_ITEMS = [
  { href: "/painel", label: "Visão Geral", icon: LayoutDashboard, exact: true },
  { href: "/painel/transacoes", label: "Transações", icon: ArrowLeftRight, exact: false },
  { href: "/painel/metas", label: "Metas Financeiras", icon: Target, exact: false },
  { href: "/painel/relatorios", label: "Relatórios & CSV", icon: BarChart3, exact: false },
  { href: "/educacao-financeira", label: "Educação Financeira", icon: BookOpen, exact: false },
] as const;

export function DashboardShell({
  user,
  children,
}: {
  user: DashboardUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/entrar");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const renderNav = (onNavigate?: () => void) => (
    <nav aria-label="Menu do painel financeiro" className="flex flex-1 flex-col gap-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
              active
                ? "bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)]">
      {/* Sidebar Desktop */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-[var(--border-subtle)] px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/images/logo.png"
              alt="Logotipo Finanças Pessoais"
              width={32}
              height={32}
              className="h-8 w-8 object-contain"
            />
            <span className="brand-gradient-text text-base font-extrabold">Finanças Pessoais</span>
          </Link>
        </div>

        {renderNav()}

        <div className="border-t border-[var(--border-subtle)] p-4">
          <div className="mb-3 rounded-xl bg-[var(--bg-subtle)] p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-bold text-[var(--text-primary)]">{user.name}</p>
              {user.isDemo && (
                <Badge variant="warning" className="shrink-0 text-[10px]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Demo
                </Badge>
              )}
            </div>
            <p className="truncate text-xs text-[var(--text-muted)]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300 cursor-pointer disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{loggingOut ? "Saindo..." : "Sair da conta"}</span>
          </button>
        </div>
      </aside>

      {/* Drawer Mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-xs lg:hidden"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSidebarOpen(false);
          }}
        >
          <aside className="flex w-72 max-w-[85vw] flex-col bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4">
              <Link
                href="/"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-2"
              >
                <Image
                  src="/images/logo.png"
                  alt="Logotipo Finanças Pessoais"
                  width={30}
                  height={30}
                />
                <span className="brand-gradient-text font-extrabold">Finanças Pessoais</span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Fechar menu lateral"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(() => setSidebarOpen(false))}
            <div className="border-t border-[var(--border-subtle)] p-4">
              <p className="truncate text-sm font-bold text-[var(--text-primary)]">{user.name}</p>
              <p className="mb-3 truncate text-xs text-[var(--text-muted)]">{user.email}</p>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{loggingOut ? "Saindo..." : "Sair da conta"}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Área Principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu lateral"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-primary)] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[var(--text-secondary)]">
                Olá, <strong className="text-[var(--text-primary)]">{user.name}</strong>
              </span>
              {user.isDemo && (
                <Badge variant="warning" className="hidden sm:inline-flex">
                  Modo Demonstração
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
          </div>
        </header>

        <main id="conteudo-principal" className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
