import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Calculator, CheckCircle2 } from "lucide-react";
import { DemoLoginButton } from "@/components/auth/demo-login-button";
import { CompoundInterestSimulator } from "@/components/education/compound-interest-simulator";
import { EmergencyFundSimulator } from "@/components/education/emergency-fund-simulator";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Educação Financeira",
  description:
    "Conteúdo estruturado sobre orçamento 50/30/20, reserva de emergência, controle de dívidas e simuladores interativos.",
};

const ARTICLES = [
  {
    id: "orcamento",
    badge: "Fundamentos",
    title: "1. Crie um Orçamento Consciente (Regra 50/30/20)",
    image: "/images/crie_seu_orcamento.jpg",
    imageAlt: "Pessoa organizando orçamento pessoal",
    intro:
      "Sem visibilidade clara de entradas e saídas, é comum sentir que o salário termina antes do mês. Mapear cada categoria transforma ansiedade em decisão objetiva.",
    bullets: [
      {
        heading: "50% para necessidades essenciais",
        text: "Moradia, alimentação básica, transporte, contas de consumo e saúde.",
      },
      {
        heading: "30% para desejos e estilo de vida",
        text: "Lazer, restaurantes, viagens e assinaturas opcionais — sem culpa quando cabem no teto.",
      },
      {
        heading: "20% para metas e futuro",
        text: "Reserva de emergência, quitação acelerada de dívidas caras e investimentos de longo prazo.",
      },
    ],
  },
  {
    id: "economize",
    badge: "Hábitos",
    title: "2. Economize Regularmente com a Regra Pague-se Primeiro",
    image: "/images/construa_um_futuro.jpg",
    imageAlt: "Planejamento de poupança e construção de futuro financeiro",
    intro:
      "Esperar sobrar dinheiro no fim do mês raramente funciona. Inverter a ordem — reservando o aporte assim que a receita entra — cria consistência automática.",
    bullets: [
      {
        heading: "Automatize o aporte no dia do pagamento",
        text: "Agende uma transferência recorrente para sua conta de reserva logo após receber.",
      },
      {
        heading: "Dê nome e prazo às suas metas",
        text: "Separar objetivos (emergência, estudos, viagem) aumenta drasticamente a disciplina.",
      },
      {
        heading: "Comece pequeno, mas constante",
        text: "A regularidade mensal importa mais no início do que esperar grandes quantias.",
      },
    ],
  },
  {
    id: "dividas",
    badge: "Proteção",
    title: "3. Evite Dívidas Caras e Proteja sua Reserva",
    image: "/images/evite_dividas.jpg",
    imageAlt: "Ilustração sobre prevenção de dívidas e equilíbrio financeiro",
    intro:
      "Juros rotativos de cartão de crédito e cheque especial trabalham exponencialmente contra você. A melhor defesa contra o endividamento é uma reserva líquida de segurança.",
    bullets: [
      {
        heading: "Trate o cartão como meio de pagamento, não extensão de renda",
        text: "Acompanhe o comprometimento da fatura futura semana a semana.",
      },
      {
        heading: "Priorize quitar juros altos antes de investir em risco",
        text: "Nenhum investimento seguro rende mais que os juros do rotativo do cartão.",
      },
      {
        heading: "Mantenha a reserva em liquidez diária",
        text: "Tesouro Selic ou CDB 100% CDI com resgate imediato garantem acesso sem prejuízo.",
      },
    ],
  },
] as const;

export default function EducacaoFinanceiraPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="conteudo-principal" className="flex-1">
        {/* Header da página */}
        <section className="border-b border-[var(--border-subtle)] bg-gradient-to-b from-emerald-50/70 to-[var(--bg-canvas)] dark:from-emerald-950/25">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <Badge variant="success" className="mb-4">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Trilha Prática + Simuladores Interativos
            </Badge>
            <h1 className="max-w-3xl text-3xl font-extrabold text-[var(--text-primary)] sm:text-4xl">
              Educação Financeira para decisões reais do dia a dia
            </h1>
            <p className="mt-3 max-w-2xl text-base text-[var(--text-secondary)]">
              Evoluímos os guias originais do projeto UEMG com duas ferramentas interativas para
              calcular sua reserva de emergência e projetar juros compostos descontando a inflação.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#simuladores"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-slate-950"
              >
                <Calculator className="h-4 w-4" aria-hidden="true" />
                Ir para os Simuladores
              </a>
              <a
                href="#trilha-artigos"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Ler Guia Completo
              </a>
            </div>
          </div>
        </section>

        {/* Simuladores */}
        <section id="simuladores" className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Ferramentas Interativas
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
              Simule seus objetivos em tempo real
            </h2>
          </div>

          <EmergencyFundSimulator />
          <CompoundInterestSimulator />
        </section>

        {/* Artigos Estruturados */}
        <section
          id="trilha-artigos"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <div className="mx-auto max-w-6xl space-y-8 px-4 py-14 sm:px-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Conteúdo Estruturado
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                Os 3 Pilares das Finanças Pessoais Saudáveis
              </h2>
            </div>

            <div className="space-y-6">
              {ARTICLES.map((article) => (
                <Card key={article.id} className="overflow-hidden">
                  <CardContent className="grid gap-6 p-6 lg:grid-cols-12 lg:items-center">
                    <div className="space-y-4 lg:col-span-7">
                      <Badge variant="info">{article.badge}</Badge>
                      <h3 className="text-xl font-extrabold text-[var(--text-primary)]">
                        {article.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {article.intro}
                      </p>
                      <ul className="space-y-3 pt-1">
                        {article.bullets.map((b) => (
                          <li key={b.heading} className="flex items-start gap-2.5 text-sm">
                            <CheckCircle2
                              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                              aria-hidden="true"
                            />
                            <div>
                              <strong className="text-[var(--text-primary)]">{b.heading}:</strong>{" "}
                              <span className="text-[var(--text-muted)]">{b.text}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="lg:col-span-5">
                      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
                        <Image
                          src={article.image}
                          alt={article.imageAlt}
                          fill
                          className="object-cover"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* CTA final */}
            <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-8 text-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <h3 className="text-xl font-extrabold text-[var(--text-primary)]">
                Coloque a teoria em prática no seu painel financeiro
              </h3>
              <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
                Registre suas transações, acompanhe suas metas de economia e exporte relatórios
                completos em CSV.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <DemoLoginButton variant="primary" size="md" />
                <Link
                  href="/cadastrar"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  Criar minha conta
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
