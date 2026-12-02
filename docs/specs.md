# Especificações e Mudanças Planejadas — Preciffica (`preciffica-front`)

Este documento centraliza as decisões técnicas e alterações planejadas para o frontend do **Preciffica**.

## 1. [ ] Padronização de Nomes: `Preciffica`
- **Objetivo**: Remover referências antigas e padronizar o projeto como **Preciffica** (`preciffica-front`).
- **Ação**:
  - Atualizar `package.json`, `index.html` (`<title>Preciffica</title>`) e textos da UI/Layout para **Preciffica**.

## 2. [ ] Integração com API (`preciffica-back`)
- **Objetivo**: Tornar a URL da API configurável por ambiente e tratar respostas no padrão `ResultsData<T>`.
- **Ação**:
  - Configurar `VITE_API_URL` em `src/services/api.ts` (com fallback para `http://localhost:5005`).
  - Migrar chamadas hardcoded em `Settings.tsx` (`http://localhost:5005/api/settings`) para `src/services/api.ts`.
  - Tratar o envelope `{ isSuccess, message, data }` tanto no sucesso quanto no erro, exibindo mensagens amigáveis na UI.

## 3. [ ] Observabilidade: Integração com Datadog RUM
- **Objetivo**: Monitorar experiência do usuário, erros de JavaScript e performance de páginas no Datadog.
- **Ação Técnica**:
  - Instalar `@datadog/browser-rum` e inicializar `datadogRum.init(...)` no `src/main.tsx` usando `VITE_DD_APPLICATION_ID`, `VITE_DD_CLIENT_TOKEN` e `VITE_DD_SITE`.
- **O que depende do usuário**:
  - Criar uma aplicação **RUM (JS/React)** no painel do Datadog (*Digital Experience → RUM Applications → New Application*) e cadastrar `VITE_DD_APPLICATION_ID`, `VITE_DD_CLIENT_TOKEN` e `VITE_DD_SITE` nas variáveis de ambiente/GitHub Secrets.

## 4. [ ] Repositório e `.gitignore`
- **Objetivo**: Garantir que nenhum arquivo sensível ou gerado localmente seja versionado.
- **Ação**:
  - Verificar/criar `.gitignore` ignorando `node_modules/`, `dist/`, `.env`, `.env.*`, `*.log`, `.vscode/`, `.idea/`.
  - Criar repositório no GitHub (`preciffica-front`) com as branches `main`, `develop` e `release`.

## 5. [ ] CI/CD (GitHub Actions)
- **Objetivo**: Validar qualidade do código nos PRs e automatizar deploy.
- **Ação**:
  - Criar `.github/workflows/ci.yml` rodando `npm ci`, `npm run lint` e `npm run build` em Pull Requests.
  - Configurar deploy automático na branch `release` (ex.: Vercel, Cloudflare Pages ou Azure Static Web Apps).

## 6. [ ] Testes
- **Objetivo**: Garantir confiabilidade dos fluxos principais.
- **Ação**:
  - Configurar Vitest + React Testing Library e cobrir os principais componentes e serviços.
