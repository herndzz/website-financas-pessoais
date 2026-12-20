# Convenções do Projeto

Este documento preserva os padrões de branches e commits definidos originalmente pelo grupo da UEMG e incorpora as convenções de engenharia Fullstack adotadas na versão 2.0.

## Padrões de Branches

- `main` — Código de produção da arquitetura Fullstack atual.
- `legacy/uemg` — Snapshot histórico imutável do projeto acadêmico original (HTML/CSS/JS + IndexedDB).
- `feature/<nome>` — Novas funcionalidades (ex.: `feature/metas-recorrentes`).
- `bugfix/<nome>` — Correções de bugs (ex.: `bugfix/filtro-periodo-csv`).
- `hotfix/<nome>` — Correções urgentes em produção.

## Padrões de Commits (Conventional Commits)

- `feat:` — Novas funcionalidades
- `fix:` — Correções de bugs
- `refactor:` — Refatorações sem alteração de comportamento externo
- `test:` — Adição ou ajuste de testes unitários/integração
- `docs:` — Documentação (README, ADRs, guias)
- `chore:` — Configurações de build, CI, Docker ou dependências

## Padrões de Engenharia & Qualidade

- **Idioma:** UI, mensagens de erro, seed e documentação em Português (`pt-BR`); identificadores de código em Inglês consistente.
- **Valores monetários:** sempre armazenados e calculados em **centavos inteiros (`amountCents: number`)** — nunca usar `float` para somas ou saldos.
- **Isolamento multiusuário:** toda query em `src/server/services/*` deve filtrar explicitamente pelo `userId` obtido da sessão verificada no servidor.
- **Validação:** toda entrada externa de API passa por schemas Zod em `src/lib/validators.ts`.
- **Verificação pré-PR:** `npm run lint && npm run format:check && npm run typecheck && npm test && npm run build`.
