import Image from "next/image";
import Link from "next/link";
import { GraduationCap } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <Image
                src="/images/logo.png"
                alt="Logotipo Finanças Pessoais"
                width={32}
                height={32}
                className="h-8 w-8 object-contain"
              />
              <span className="brand-gradient-text text-lg font-extrabold">Finanças Pessoais</span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              Plataforma fullstack em português dedicada à organização do orçamento, definição de
              metas e educação financeira prática.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Navegação
            </h3>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li>
                <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">
                  Página Inicial
                </Link>
              </li>
              <li>
                <Link
                  href="/educacao-financeira"
                  className="hover:text-emerald-600 dark:hover:text-emerald-400"
                >
                  Educação Financeira &amp; Simuladores
                </Link>
              </li>
              <li>
                <Link href="/entrar" className="hover:text-emerald-600 dark:hover:text-emerald-400">
                  Entrar / Conta Demo
                </Link>
              </li>
              <li>
                <Link
                  href="/cadastrar"
                  className="hover:text-emerald-600 dark:hover:text-emerald-400"
                >
                  Criar Conta Gratuita
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              <GraduationCap className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>Origem Acadêmica — UEMG</span>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              Evolução arquitetural do projeto em grupo de{" "}
              <strong className="text-[var(--text-primary)]">Desenvolvimento Web — UEMG</strong>,
              concebido originalmente por{" "}
              <span className="font-medium text-[var(--text-primary)]">
                Fellipe, Hernandes, Jorge, Leandro e Marcus
              </span>
              . O código histórico permanece preservado na branch{" "}
              <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-xs">
                legacy/uemg
              </code>
              .
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Finanças Pessoais — Portfólio Fullstack.</p>
          <p>Next.js · TypeScript · PostgreSQL · Drizzle ORM · Recharts</p>
        </div>
      </div>
    </footer>
  );
}
