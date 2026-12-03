# Preciffica (`preciffica-front`) — Regras do Projeto

## Objetivo do Produto
O **Preciffica** é uma aplicação web para substituir e simplificar planilhas de precificação de receitas/produtos e fluxo de caixa, oferecendo gestão comercial prática (insumos, receitas, pedidos, clientes e dashboard financeiro). Sempre se referir ao produto para o usuário final como **Preciffica**.

## Stack & Arquitetura
- **Framework**: React 19 + TypeScript + Vite
- **Estilização**: Mantine (`@mantine/core`, `@mantine/hooks`) com tema esmeralda (`#059669`) + CSS puro (`src/index.css`) + `lucide-react`
- **Roteamento e Gráficos**: `react-router-dom` e `recharts`
- **Páginas**: `src/pages/` (`Dashboard.tsx`, `Products.tsx`, `Recipes.tsx`, `Orders.tsx`, `Clients.tsx`, `Settings.tsx`)
- **Serviços**: `src/services/api.ts` (comunicação com o backend `preciffica-back`)

## Especificações e Mudanças Planejadas
Consultar [docs/specs.md](docs/specs.md) para as decisões técnicas e alterações pendentes de implementação.

## Diretrizes de Desenvolvimento
1. **Contrato com a API**: Todas as chamadas devem passar por `src/services/api.ts` (usando `VITE_API_URL`) e tratar o envelope padrão `{ isSuccess, message, data }`.
2. **Foco em praticidade**: Priorizar fluxos simples e diretos para o usuário final (evitar formulários ou etapas desnecessárias).
3. **Idioma**: Código, nomes de componentes, tipos e funções em **inglês**; textos de interface (UI) e comunicação com o usuário em **português (PT-BR)**.
4. **Testes**: Funcionalidades críticas e fluxos principais devem possuir testes unitários/de componente.

## Fluxo de Trabalho Git
1. **Branches Principais**: O repositório utiliza `main`, `develop` e `release`.
2. **Início de Nova Task**:
   - Estar na branch `develop` atualizada com o remoto.
   - **Sempre perguntar ao usuário** se deve criar uma nova branch (`feat/...`, `fix/...`, `refactor/...`, `docs/...`) a partir da `develop` antes de começar.
3. **Commits**: Utilizar mensagens claras no padrão **Conventional Commits** (ex.: `feat: ...`, `fix: ...`, `docs: ...`, `test: ...`, `refactor: ...`).
4. **Arquivos Ignorados**: Nunca commitar arquivos sensíveis ou gerados localmente (`.env`, `.env.*`, `node_modules/`, `dist/`).
5. **Finalização e Pull Request**:
   - Garantir que `npm run lint` e `npm run build` passam sem erros.
   - Garantir que a branch está atualizada com o remoto.
   - Executar `git add`, `git commit`, `git push` e **criar um Pull Request** detalhando na descrição tudo que foi feito, para revisão manual do usuário.
