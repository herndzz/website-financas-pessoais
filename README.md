# Finanças Pessoais — Plataforma Fullstack de Gestão Financeira

> Evolução arquitetural do projeto acadêmico de **Desenvolvimento Web — UEMG** para um portfólio Fullstack moderno em **Next.js (App Router), TypeScript, Tailwind CSS, Drizzle ORM e PostgreSQL**, preservando a identidade em português e o histórico original na branch [`legacy/uemg`](../../tree/legacy/uemg).

---

## Destaques do Projeto

- **Modo Demo em 1 Clique:** botão **"Entrar com conta demo"** (na landing, login e cadastro) que popula automaticamente 6 meses de receitas, despesas, metas e aportes realistas no PostgreSQL para recrutadores testarem sem cadastrar e-mail.
- **Autenticação Real e Segura:** hash de senha com **`crypto.scrypt`** (salt aleatório de 16 bytes + comparação em tempo constante), sessões persistidas no PostgreSQL com **cookies `HttpOnly` + `SameSite=Lax`**, **rotação de refresh token com detecção de reuso**, validação de `Origin` contra CSRF e **rate limiting** por janela deslizante nas rotas de autenticação.
- **Isolamento Estrito por Usuário (Anti-IDOR):** toda consulta e escrita filtra explicitamente por `userId` derivado da sessão autenticada no servidor — nunca confia em identificadores enviados pelo cliente.
- **Precisão Monetária em Centavos:** todos os valores financeiros são armazenados como `INTEGER` (centavos) no PostgreSQL com `CHECK (amount_cents > 0)` e aritmética inteira em [`src/lib/money.ts`](./src/lib/money.ts).
- **Migração Transparente do Legado:** redirecionamento permanente (`308`) de todas as rotas `.html` originais + modal explícito de **Importação/Exportação CSV e JSON** compatível com arquivos legados do `IndexedDB`/`localStorage` da UEMG (sem fingir autenticação client-side).
- **Gráficos Acessíveis & Simuladores:** gráficos responsivos com Recharts + alternância para **tabela HTML acessível** para leitores de tela, além de simuladores interativos de **Reserva de Emergência** e **Juros Compostos** (com ajuste de inflação).

---

## Arquitetura

Decisão técnica detalhada no ADR: [`docs/adr/0001-arquitetura-fullstack-nextjs-drizzle-postgres.md`](./docs/adr/0001-arquitetura-fullstack-nextjs-drizzle-postgres.md).

```mermaid
flowchart LR
    Browser["Navegador (React 19 + Tailwind v4 + Recharts)"]
    NextApp["Next.js 15 App Router (RSC + Client Components)"]
    Api["REST Route Handlers (/api/*) + Zod + Rate Limit + CSRF"]
    Services["Camada de Serviços (src/server/services/*)"]
    Drizzle["Drizzle ORM + Migrations SQL"]
    PG[("PostgreSQL 16")]

    Browser <-->|"Cookies HttpOnly (Access 15m + Refresh 7d)"| NextApp
    Browser <-->|"JSON / CSV (Mesma Origem)"| Api
    NextApp --> Services
    Api --> Services
    Services --> Drizzle
    Drizzle --> PG
```

### Estrutura de Pastas

```text
├── docs/adr/                     # Architecture Decision Records (ADR 0001)
├── drizzle/                      # Migrations SQL versionadas (geradas pelo drizzle-kit)
├── public/images/                # Logotipo e ativos visuais preservados da UEMG
├── scripts/                      # Runner de migrations para runtime standalone Docker
├── src/
│   ├── app/                      # Páginas App Router + REST Route Handlers (/api/**)
│   ├── components/               # UI acessível, gráficos Recharts, modais e simuladores
│   ├── db/                       # Schema Drizzle, conexão Pool, migrate.ts e seed.ts
│   ├── lib/                      # Centavos (money.ts), Zod, CSV/JSON legado e simuladores
│   └── server/                   # Auth (scrypt, sessões, rate-limit), HTTP e Services
├── tests/
│   ├── unit/                     # Testes unitários (centavos, scrypt, rate-limit, CSV, simuladores)
│   └── integration/              # Testes SQL reais (auth, rotação, isolamento anti-IDOR, CRUD, relatórios)
├── Dockerfile                    # Build multi-stage enxuto (Next.js standalone)
├── docker-compose.yml            # PostgreSQL 16 + App em 1 comando
└── .github/workflows/ci.yml      # Pipeline CI (Prettier, ESLint, TS, Migrations, Testes PG 16, Build)
```

---

## Modelo de Dados (ER / Tabelas PostgreSQL)

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : possui
    USERS ||--o{ TRANSACTIONS : registra
    USERS ||--o{ GOALS : define
    USERS ||--o{ GOAL_CONTRIBUTIONS : realiza
    GOALS ||--o{ GOAL_CONTRIBUTIONS : acumula

    USERS {
        uuid id PK
        varchar name
        varchar email UK
        text password_hash
        boolean is_demo
        timestamptz created_at
    }

    SESSIONS {
        uuid id PK
        uuid user_id FK
        varchar access_token_hash UK
        varchar refresh_token_hash UK
        timestamptz access_expires_at
        timestamptz refresh_expires_at
        timestamptz revoked_at
    }

    TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        enum type "INCOME | EXPENSE"
        varchar title
        int amount_cents "CHECK > 0"
        varchar category
        text description
        date date
        enum recurrence "NONE | WEEKLY | MONTHLY | YEARLY"
        text[] tags
    }

    GOALS {
        uuid id PK
        uuid user_id FK
        varchar title
        int target_cents "CHECK > 0"
        int current_cents "CHECK >= 0"
        varchar category
        date target_date
        text notes
    }

    GOAL_CONTRIBUTIONS {
        uuid id PK
        uuid goal_id FK
        uuid user_id FK
        int amount_cents "CHECK > 0"
        date date
        varchar note
    }
```

---

## Principais Endpoints da API REST

Todas as respostas de erro seguem o envelope consistente `{ "error": { "code": "...", "message": "...", "details?": {} } }`.

| Método             | Endpoint                       | Descrição                                                                        | Auth           |
| ------------------ | ------------------------------ | -------------------------------------------------------------------------------- | -------------- |
| `GET`              | `/api/health`                  | Health check da aplicação e conectividade PostgreSQL                             | Pública        |
| `POST`             | `/api/auth/register`           | Cria conta (Zod + `scrypt` + rate limit) e emite cookies `HttpOnly`              | Pública        |
| `POST`             | `/api/auth/login`              | Autentica usuário e emite cookies `HttpOnly`                                     | Pública        |
| `POST`             | `/api/auth/demo`               | Garante seed idempotente da conta demo e inicia sessão                           | Pública        |
| `POST`             | `/api/auth/refresh`            | Rotaciona refresh token (com detecção de reuso)                                  | Refresh Cookie |
| `POST`             | `/api/auth/logout`             | Revoga sessão no banco e limpa cookies                                           | Sessão         |
| `GET`              | `/api/auth/me`                 | Retorna perfil do usuário autenticado                                            | Sessão         |
| `GET`              | `/api/transactions`            | Lista paginada com filtros (`type`, `category`, `from`, `to`, `search`) e resumo | Sessão         |
| `POST`             | `/api/transactions`            | Cria receita ou despesa (`amountCents` inteiro)                                  | Sessão         |
| `GET/PATCH/DELETE` | `/api/transactions/:id`        | Lê, atualiza ou exclui transação do usuário autenticado                          | Sessão         |
| `POST`             | `/api/transactions/import`     | Importa em lote transações validadas (CSV/JSON/legado UEMG)                      | Sessão         |
| `GET/POST`         | `/api/goals`                   | Lista metas com progresso e histórico ou cria nova meta                          | Sessão         |
| `GET/PATCH/DELETE` | `/api/goals/:id`               | Lê, atualiza ou exclui meta do usuário autenticado                               | Sessão         |
| `POST`             | `/api/goals/:id/contributions` | Registra aporte e atualiza `currentCents` em transação SQL atômica               | Sessão         |
| `GET`              | `/api/reports/summary`         | KPIs, séries mensais e distribuição por categoria                                | Sessão         |
| `GET`              | `/api/reports/export`          | Exportação `format=csv` (RFC 4180 + UTF-8 BOM) ou `format=json`                  | Sessão         |

---

## Equivalência das Rotas Legadas (UEMG)

Redirecionamentos permanentes (`308`) configurados em [`next.config.ts`](./next.config.ts):

| Rota Antiga (UEMG)                              | Nova Rota                                                         |
| ----------------------------------------------- | ----------------------------------------------------------------- |
| `/index.html`                                   | `/`                                                               |
| `/entrar/entrar.html`                           | `/entrar`                                                         |
| `/cadastrar/cadastrar.html`                     | `/cadastrar`                                                      |
| `/painel/painel.html`                           | `/painel` (com subpáginas `/transacoes`, `/metas`, `/relatorios`) |
| `/educacao-financeira/educacao-financeira.html` | `/educacao-financeira`                                            |

---

## Como Rodar Localmente

### Opção 1 — Um comando com Docker Compose (Recomendado)

Pré-requisito: Docker Desktop / Docker Engine ativo.

```bash
cp .env.example .env
docker compose up --build
```

Acesse **`http://localhost:3000`** e clique em **"Entrar com conta demo"**.
As migrations SQL são aplicadas automaticamente na inicialização do container.

### Opção 2 — Desenvolvimento local (Node.js 20+ e PostgreSQL 16)

```bash
# 1. Instale as dependências
npm install

# 2. Configure as variáveis de ambiente
cp .env.example .env
# (Ajuste DATABASE_URL e AUTH_SECRET no .env conforme seu PostgreSQL local)

# 3. Aplique as migrations e popule a conta demo
npm run db:migrate
npm run db:seed

# 4. Inicie o servidor de desenvolvimento
npm run dev
```

### Credenciais da Conta Demo

Você pode clicar diretamente em **"Entrar com conta demo"** ou fazer login manual após o seed:

- **E-mail:** `demo@financaspessoais.dev`
- **Senha:** `Demo@2026!`

---

## Testes e Verificação de Qualidade

```bash
npm run lint           # ESLint (zero erros)
npm run format:check   # Prettier
npm run typecheck      # TypeScript strict (tsc --noEmit)
npm test               # Testes unitários + integração SQL (PGlite local ou PostgreSQL via TEST_DATABASE_URL)
npm run build          # Build de produção Next.js
```

> Os testes de integração executam exatamente as mesmas migrations SQL de `drizzle/` usadas em produção — automaticamente sobre **PGlite** quando `TEST_DATABASE_URL` não está definida, e sobre um container **PostgreSQL 16** real no GitHub Actions CI.

---

## Limitações Conhecidas

- **Rate limiting em memória:** o limitador em [`src/server/auth/rate-limit.ts`](./src/server/auth/rate-limit.ts) funciona por processo Node.js; para deploy horizontal com múltiplas réplicas, recomenda-se substituir o store por Redis/Upstash mantendo a mesma interface.
- **Recorrência de lançamentos:** transações recorrentes (`WEEKLY`, `MONTHLY`, `YEARLY`) são persistidas e exibidas como metadado de planejamento, mas ainda não possuem _cron job_ automático para materializar ocorrências futuras.
- **Reset da conta demo em produção pública:** em uma hospedagem pública compartilhada por vários visitantes simultâneos, recomenda-se agendar uma rotina periódica de limpeza/re-seed da conta demo ou criar workspaces efêmeros por sessão.
- **Recuperação de senha por e-mail:** não há integração SMTP configurada para fluxo de "esqueci minha senha" neste escopo de portfólio.

---

## Créditos Acadêmicos — UEMG

Este projeto é a evolução de portfólio do trabalho em grupo originalmente desenvolvido para a disciplina de **Desenvolvimento Web** na **Universidade do Estado de Minas Gerais (UEMG)** pelos integrantes:

- **Fellipe**
- **Hernandes**
- **Jorge**
- **Leandro**
- **Marcus**

O código-fonte original completo em HTML, CSS e JavaScript permanece preservado na branch **`legacy/uemg`** para fins de memória histórica e comparação evolutiva.
