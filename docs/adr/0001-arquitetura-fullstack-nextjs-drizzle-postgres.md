# ADR 0001: Arquitetura Fullstack com Next.js (App Router), Drizzle ORM e PostgreSQL

- **Status:** Aceito
- **Data:** 2026-12-20
- **Contexto:** Migração do projeto acadêmico legado da UEMG (`website-financas-pessoais` em HTML/CSS/JS multipágina com `IndexedDB`/`localStorage`) para um portfólio Fullstack moderno com persistência relacional real, autenticação segura e observabilidade de qualidade.

## 1. Diagnóstico do Sistema Legado

O repositório original (preservado integralmente na branch `legacy/uemg`) foi desenvolvido em grupo para a disciplina de Desenvolvimento Web da UEMG. Embora cumprisse o objetivo didático inicial, apresentava limitações estruturais impeditivas para uso real ou vitrine de engenharia Fullstack:

1. **Autenticação apenas client-side e insegura:** senhas e respostas de segurança eram salvas em texto puro no `IndexedDB` (`MinhasFinancasDB`) e copiadas integralmente para `localStorage` (`sessao`), além de logadas no `console.log`.
2. **Ausência de persistência financeira:** os lançamentos registrados em `painel/painel.js` existiam apenas no DOM em memória e eram perdidos ao recarregar a página; havia também duplicação de listeners e soma dupla no saldo total, usando aritmética `parseFloat` sujeita a imprecisão de ponto flutuante.
3. **Escopo incompleto:** gráficos interativos, metas financeiras e relatórios por período estavam apenas planejados no README.
4. **Riscos de segurança e acessibilidade:** uso de `innerHTML` com nome do usuário (vetor XSS), "KAPTCHA" aritmético exclusivamente no cliente, contraste quebrado no modo escuro da página de educação financeira e ausência de testes, tipagem estática ou CI.

## 2. Decisão Arquitetural

Optamos por uma arquitetura **monólito modular Fullstack em TypeScript** baseada em:

- **Frontend + BFF/API REST:** **Next.js 15 (App Router)** com **Route Handlers** (`src/app/api/**`) e camada de serviços desacoplada (`src/server/services/*`).
- **Persistência & ORM:** **PostgreSQL 16** com **Drizzle ORM** (`drizzle-orm` + `pg`) e migrations SQL versionadas (`drizzle/*.sql`).
- **Autenticação própria (sem BaaS):** sessões persistidas em banco com **cookies `HttpOnly` + `SameSite=Lax`** (access token de curta duração + refresh token rotativo com detecção de reuso), hashing de senhas com **`crypto.scrypt`** (nativo do Node.js, _memory-hard_, salt aleatório por usuário e comparação em tempo constante) e **rate limiting** por janela deslizante nas rotas de auth.
- **Precisão monetária:** valores armazenados como **inteiros em centavos (`INTEGER`)** no PostgreSQL e manipulados por funções puras em `src/lib/money.ts`.
- **Validação e Testes:** **Zod** na fronteira de todas as APIs, **Vitest** para testes unitários e de integração (executando as migrations SQL reais contra PostgreSQL ou PGlite em memória quando não há instância externa ativa), **ESLint + Prettier** e **GitHub Actions CI**.

## 3. Alternativas Consideradas

| Alternativa                                                    | Prós                                                                                                                                                                                                                                                         | Contras                                                                                                                                                                                                                | Decisão                                                               |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Next.js App Router + Route Handlers + Drizzle + PostgreSQL** | Repositório único com tipagem end-to-end; mesma origem para cookies `HttpOnly` (sem fricção de CORS); redirects nativos para rotas legadas `.html`; SSR para landing/educação; zero binários nativos de ORM no Docker/Windows; SQL transparente e auditável. | Acoplamento de deploy entre frontend e API (mitigado pela separação estrita `src/server/services/*`, facilmente extraível para Fastify no futuro).                                                                     | **Escolhida**                                                         |
| **React + Vite + API Fastify separada + Prisma**               | Separação física entre frontend e backend; ecossistema Fastify muito rápido.                                                                                                                                                                                 | Dois builds/containers/portas para gerenciar em portfólio; necessidade de proxy/CORS para cookies `HttpOnly`; Prisma depende de engine binária/OpenSSL em imagens Alpine e teve quebras recentes entre major versions. | Rejeitada por complexidade operacional desnecessária para este escopo |
| **BaaS (Supabase / Firebase)**                                 | Menor código inicial de autenticação e banco hospedado.                                                                                                                                                                                                      | Oculta justamente a engenharia de backend que o portfólio precisa demonstrar (modelagem relacional, migrations, hashing de senhas, rotação de refresh token, rate limiting, isolamento explícito por `userId`).        | Rejeitada                                                             |

## 4. Equivalência e Redirecionamento de Rotas Legadas

Todas as URLs multipágina do projeto original da UEMG recebem redirecionamento permanente (`308`) configurado em `next.config.ts`:

| Rota Legada (UEMG)                              | Rota Moderna (App Router) | Observação                                                                                           |
| ----------------------------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------- |
| `/index.html`                                   | `/`                       | Landing page com apresentação, CTA Demo e créditos UEMG                                              |
| `/entrar/entrar.html`                           | `/entrar`                 | Login real + botão **Entrar com conta demo**                                                         |
| `/cadastrar/cadastrar.html`                     | `/cadastrar`              | Cadastro validado com Zod e hash `scrypt`                                                            |
| `/painel/painel.html`                           | `/painel`                 | Dashboard com KPIs, gráficos e acesso a `/painel/transacoes`, `/painel/metas` e `/painel/relatorios` |
| `/educacao-financeira/educacao-financeira.html` | `/educacao-financeira`    | Artigos estruturados + simuladores interativos                                                       |

## 5. Consequências

### Positivas

- **Segurança demonstrável:** nenhum dado sensível ou sessão de autenticação depende de `localStorage`; toda consulta de domínio aplica `WHERE user_id = <sessão>` no servidor.
- **Experiência imediata para recrutadores:** `docker compose up --build` sobe PostgreSQL 16 + migrations + seed da conta demo automaticamente, acessível com um clique.
- **Testabilidade real de SQL:** os testes de integração aplicam exatamente as mesmas migrations SQL (`drizzle/0000_init.sql`) usadas em produção.

### Trade-offs e Evoluções Futuras

- O rate limiter atual opera em memória por processo — adequado para instância única; em ambientes multi-réplica, deve ser migrado para Redis.
- A conta demo compartilha dados populados por seed em ambiente local; em deploy público compartilhado, recomenda-se job periódico de reset ou isolamento por sessão efêmera.
