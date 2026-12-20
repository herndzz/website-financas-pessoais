import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  GitBranch,
  GraduationCap,
  Lock,
  ShieldCheck,
  Target,
  Wallet,
} from "lucide-react";
import { DemoLoginButton } from "@/components/auth/demo-login-button";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Wallet,
    title: "Receitas e Despesas com Precisão",
    description:
      "CRUD completo com valores persistidos em centavos inteiros no PostgreSQL, recorrência opcional, tags, busca instantânea e importação/exportação CSV e JSON.",
  },
  {
    icon: Target,
    title: "Metas Financeiras & Aportes",
    description:
      "Defina objetivos como reserva de emergência ou viagem, registre aportes atômicos no banco de dados e visualize o progresso percentual em tempo real.",
  },
  {
    icon: BarChart3,
    title: "Gráficos Acessíveis & Relatórios CSV",
    description:
      "Acompanhe o fluxo de caixa mensal e a distribuição por categoria com gráficos responsivos, tabela alternativa para leitores de tela e exportação RFC 4180.",
  },
  {
    icon: BookOpen,
    title: "Educação Financeira Interativa",
    description:
      "Trilhas práticas sobre orçamento 50/30/20, pague-se primeiro e controle de dívidas, acompanhadas por simuladores de reserva de emergência e juros compostos.",
  },
] as const;

const UEMG_MEMBERS = ["Fellipe", "Hernandes", "Jorge", "Leandro", "Marcus"] as const;

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="conteudo-principal" className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-gradient-to-b from-emerald-50/70 via-[var(--bg-canvas)] to-[var(--bg-canvas)] dark:from-emerald-950/25">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
            <div className="space-y-6 lg:col-span-7">
              <Badge variant="success" className="px-3 py-1 text-xs">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Portfólio Fullstack · PostgreSQL · Auth HttpOnly
              </Badge>

              <h1 className="text-4xl font-extrabold leading-[1.1] text-[var(--text-primary)] sm:text-5xl">
                Controle suas <span className="brand-gradient-text">finanças pessoais</span> com
                clareza e precisão.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                Organize receitas, despesas, metas e relatórios mensais em uma plataforma moderna em
                português — nascida na <strong>UEMG</strong> e reengenheirada com Next.js,
                TypeScript, Drizzle ORM e PostgreSQL.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <DemoLoginButton variant="primary" size="lg" />

                <Link
                  href="/cadastrar"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
                >
                  Criar conta gratuita
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/educacao-financeira"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/10 dark:text-emerald-300"
                >
                  Testar simuladores
                </Link>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs font-medium text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Acesso demo sem e-mail
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Isolamento estrito por usuário
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Importação e exportação CSV/JSON
                </span>
              </div>
            </div>

            {/* Preview visual estilizado do painel */}
            <div className="lg:col-span-5">
              <div className="surface-card relative rounded-3xl p-6 shadow-xl">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Prévia do Painel · Conta Demo
                    </p>
                    <p className="tabular-nums mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                      R$ 13.798,00
                    </p>
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      +26,4% taxa média de poupança nos últimos 6 meses
                    </p>
                  </div>
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <BarChart3 className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="surface-subtle rounded-xl p-3.5">
                    <p className="text-xs font-medium text-[var(--text-muted)]">Receitas (mês)</p>
                    <p className="tabular-nums mt-1 text-base font-bold text-emerald-700 dark:text-emerald-400">
                      + R$ 7.790,00
                    </p>
                  </div>
                  <div className="surface-subtle rounded-xl p-3.5">
                    <p className="text-xs font-medium text-[var(--text-muted)]">Despesas (mês)</p>
                    <p className="tabular-nums mt-1 text-base font-bold text-red-600 dark:text-red-400">
                      - R$ 5.654,00
                    </p>
                  </div>
                </div>

                {/* Mini barras de fluxo mensal */}
                <div className="mt-5">
                  <p className="mb-2 text-xs font-semibold text-[var(--text-muted)]">
                    Evolução Receitas vs Despesas
                  </p>
                  <div
                    className="grid h-24 grid-cols-6 items-end gap-2 rounded-xl bg-[var(--bg-subtle)] p-3"
                    aria-hidden="true"
                  >
                    {[
                      { inc: "78%", exp: "62%" },
                      { inc: "88%", exp: "64%" },
                      { inc: "76%", exp: "65%" },
                      { inc: "92%", exp: "66%" },
                      { inc: "80%", exp: "68%" },
                      { inc: "96%", exp: "67%" },
                    ].map((bar, idx) => (
                      <div key={idx} className="flex h-full items-end justify-center gap-1">
                        <div
                          className="w-2.5 rounded-t bg-emerald-500"
                          style={{ height: bar.inc }}
                        />
                        <div
                          className="w-2.5 rounded-t bg-rose-400/90"
                          style={{ height: bar.exp }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Meta destaque */}
                <div className="mt-5 rounded-xl border border-[var(--border-subtle)] p-3.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[var(--text-primary)]">
                      Reserva de Emergência (6 meses)
                    </span>
                    <span className="tabular-nums text-emerald-600 dark:text-emerald-400">70%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div className="h-full w-[70%] rounded-full bg-emerald-500" />
                  </div>
                  <p className="tabular-nums mt-1.5 text-[11px] text-[var(--text-muted)]">
                    R$ 16.800,00 de R$ 24.000,00 acumulados
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Funcionalidades */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Escopo Fullstack Completo
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-[var(--text-primary)]">
              Tudo o que o projeto acadêmico sonhou — agora com engenharia de produção
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="hover:border-emerald-500/40">
                  <CardContent className="p-6">
                    <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold text-[var(--text-primary)]">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Origem Acadêmica & Créditos UEMG */}
        <section
          id="origem-uemg"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 via-[var(--bg-surface)] to-amber-50/50 p-8 sm:p-10 dark:border-emerald-900/60 dark:from-emerald-950/30 dark:via-[var(--bg-surface)] dark:to-amber-950/20">
              <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="space-y-4 lg:col-span-7">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/70 bg-white/80 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    Universidade do Estado de Minas Gerais (UEMG)
                  </div>

                  <h2 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                    Origem Acadêmica &amp; Créditos ao Grupo Original
                  </h2>

                  <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                    Este repositório nasceu como projeto em grupo da disciplina de{" "}
                    <strong>Desenvolvimento Web na UEMG</strong> — originalmente escrito em HTML,
                    CSS e JavaScript puro com armazenamento local no navegador. A migração para esta
                    arquitetura Fullstack preserva a identidade visual em português, mantém
                    redirecionamento para as rotas antigas e honra os colegas que deram vida à ideia
                    inicial.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {UEMG_MEMBERS.map((member) => (
                      <span
                        key={member}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-sm font-semibold text-[var(--text-primary)] shadow-2xs"
                      >
                        {member}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 lg:col-span-5">
                  <div className="surface-card rounded-2xl p-5">
                    <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                      <GitBranch className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      Histórico Preservado
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                      Todo o código original multipágina da UEMG foi preservado intacto na branch{" "}
                      <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-semibold text-[var(--text-primary)]">
                        legacy/uemg
                      </code>
                      , com redirects permanentes configurados para <code>/painel/painel.html</code>
                      , <code>/entrar/entrar.html</code>, <code>/cadastrar/cadastrar.html</code> e{" "}
                      <code>/educacao-financeira/educacao-financeira.html</code>.
                    </p>
                  </div>

                  <div className="surface-card rounded-2xl p-5">
                    <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                      <Database className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      Evolução Técnica
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                      Substituímos senhas em texto puro no IndexedDB por hash <code>scrypt</code> +
                      sessões PostgreSQL com refresh rotativo, adicionamos precisão em centavos,
                      importação de backups legados, testes automatizados e Docker Compose.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
