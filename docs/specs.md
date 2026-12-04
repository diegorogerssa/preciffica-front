# Especificações e Melhorias de Usabilidade — Preciffica (`frontend`)

Este documento centraliza o levantamento de pontos de melhoria de usabilidade, fluxos incompletos e ajustes de experiência do usuário (UX/UI) identificados na análise do frontend em conjunto com a API (`preciffica-back`).

> **Ordem de execução definida**: `1. Receitas` → `2. Ingredientes` → `3. Pedidos` → `4. Clientes` → `5. Dashboard` *(+ melhorias transversais de UX/UI)*.

---

## 1. Receitas (`src/pages/Recipes.tsx`)

### 1.1. [x] Edição de receita já criada (Concluído)
- **Problema atual**: O catálogo permite apenas criar, visualizar detalhes no modal e excluir receitas. Não há como editar uma ficha técnica existente.
- **Melhoria**:
  - Adicionar botão **"Editar Receita"** no modal de detalhes e/ou ação rápida no card da receita.
  - Reutilizar a tela/formulário de Ficha Técnica em modo edição, pré-preenchendo todos os campos (nome, peso final, imagem atual, percentuais de custos/taxas, ingredientes com quantidades, preço final e descrição).
  - Integrar com `PUT /api/recipes/{id}` (após atualização do contrato no backend para aceitar todos os campos e ingredientes).
  - Permitir **duplicar receita** (criar uma cópia pré-preenchida para variações de sabor/tamanho).

### 1.2. [x] Persistência completa dos campos da Ficha Técnica e regra de precificação (Concluído)
- **Problema atual**:
  - O formulário coleta `Peso Final (g)`, `Custos Fixos/Impostos (%)`, `Custos Variáveis (%)`, `Taxa Cartão (%)`, `Taxa Plataforma (%)` e `Descrição Cardápio`, mas nenhum desses campos é enviado ao backend no `createRecipe`.
  - A margem de lucro (`35%`) e a divisão Lucro Empresa (`20%`) estão **hardcoded**, ignorando o que o usuário salvou em **Configurações** (`GET /api/settings`).
  - `Taxa Cartão` e `Taxa Plataforma` preenchidas no formulário não entram no cálculo do preço sugerido/margem exibido no painel lateral.
- **Definições de negócio**:
  - **Cálculo por margem sobre o preço de venda**: utilizar `custoComImpostos / (1 - lucroTotal% - taxas%)` usando `companyProfitPercentage + salaryProfitPercentage` de `GET /api/settings`.
  - **Dois preços sugeridos**: exibir no painel lateral tanto o **Preço Sugerido — Venda Direta** (considerando custos + margem + taxa de cartão) quanto o **Preço Sugerido — Plataforma/iFood** (incluindo também a taxa de plataforma), para não encarecer a venda direta.
  - **Atualização de custo quando um ingrediente muda de preço**: incluir uma **opção/seletor na aba de Receitas** permitindo ao próprio usuário escolher entre:
    1. *Recalcular automaticamente* o custo e o preço sugerido das receitas impactadas (mantendo o `Preço Final` manual intacto); ou
    2. *Manter o custo congelado* na receita e exibir um aviso/badge indicando *"preço de insumo atualizado"*.
  - **Descrição opcional simples**: remover o rótulo *"Marketing & IA"* e o botão *"Gerar Descrição"*, mantendo apenas um campo simples de **Descrição** para preenchimento manual e opcional.
- **Melhoria**:
  - Carregar as configurações globais (`api.getSettings()`) ao abrir o formulário de receita e aplicar os percentuais reais no cálculo.
  - Enviar e exibir todos os campos da ficha técnica (incluindo peso final, descrição opcional e percentuais de custos/taxas).

### 1.3. [x] Melhorias no seletor de ingredientes e catálogo de receitas (Concluído)
- **Melhoria**:
  - Habilitar `searchable` no `Select` de adicionar ingrediente na ficha técnica.
  - Exibir a **unidade de medida** (`g`, `kg`, `ml`, `l`, `un`) ao lado do input de quantidade de cada ingrediente adicionado.
  - Adicionar **busca por nome** e **ordenação** (nome, preço, margem) no Catálogo de Receitas.
  - Solicitar confirmação ao clicar em "Voltar/Cancelar" quando houver alterações não salvas no formulário.

---

## 2. Pedidos / PDV (`src/pages/Orders.tsx`)

### 2.1. [x] Suporte real a múltiplos itens, taxas e valores no PDV (Concluído)
- **Problema atual**: O PDV permite montar um carrinho com vários itens, quantidades, taxa de entrega e plataforma (`direct`/`ifood`), mas ao finalizar envia apenas `cart[0].recipe.id`, descartando os demais itens, quantidades e taxas.
- **Melhoria**:
  - Enviar a lista completa de itens (`recipeId`, `quantity`), tipo de venda/plataforma e taxa de entrega ao `POST /api/orders` (em sincronia com o backend).
  - Permitir ajustar a quantidade (`+`/`-` ou `NumberInput`) diretamente na tabela do carrinho sem precisar remover e readicionar o item.

### 2.2. [x] Gestão completa de pedidos na listagem (Concluído)
- **Problema atual**: A tabela de pedidos é somente leitura — não permite ver detalhes, alterar status, editar ou excluir/cancelar pedidos.
- **Definições de negócio**:
  - **Status disponíveis**: `Pendente`, `Em Preparo`, `Concluído` e `Cancelado`.
  - **Taxa de Entrega (R$)**: entra na composição do **Faturamento Total** exibido no Dashboard.
  - **Edição/Exclusão**: pedidos podem ser editados e excluídos livremente, inclusive quando já estiverem com status `Concluído`.
- **Melhoria**:
  - Adicionar modal/drawer de **detalhes do pedido** (itens, cliente, taxas, entrega, lucro líquido).
  - Permitir **alterar o status** do pedido (`Pendente`, `Em Preparo`, `Concluído`, `Cancelado`) diretamente na tabela ou nos detalhes.
  - Adicionar ações de **editar** e **excluir** pedido com `ConfirmModal` (sem bloqueio por status).
  - Adicionar **filtros** (por status, cliente e período) e **busca** na listagem de pedidos.

---

## 3. Ingredientes (`src/pages/Products.tsx`)

### 3.1. [x] Histórico real de compras e evolução de preços (Concluído)
- **Problema atual**: O Drawer de detalhes exibe `mockHistory` (sempre apenas 1 registro com o preço atual e data de hoje), e o formulário "Registrar Nova Compra" sobrescreve o produto descartando a data da compra.
- **Melhoria**:
  - Integrar o gráfico "Evolução de Preço" e a lista "Histórico de Compras" aos endpoints reais de histórico de preço do backend.
  - Ao registrar uma nova compra, persistir o registro no histórico (preço, fornecedor, data) e atualizar o preço atual do ingrediente.

### 3.2. [x] Feedback, filtros e consistência visual (Concluído)
- **Definição de negócio**: Controle de estoque será **omitido por hora**; o foco da tela é cadastro de insumos, custo e histórico de preços.
- **Melhoria**:
  - Exibir notificação de **sucesso** ao criar/editar ingrediente e ao registrar nova compra (hoje só há toast em erro ou exclusão).
  - Expandir a busca para incluir **fornecedor** além do nome do ingrediente, e permitir ordenar colunas (nome, preço atual).
  - Padronizar a nomenclatura: alterar título `"Ingredientes & Estoque"` para **"Ingredientes"**, botão `"Novo Produto"` para **"Novo Ingrediente"** e botão do Drawer `"Atualizar Preço e Estoque"` para **"Registrar Compra / Atualizar Preço"**.
  - Exibir alerta amigável quando a exclusão de um ingrediente for bloqueada por vínculo com receitas.

---

## 4. Clientes (`src/pages/Clients.tsx` e `src/components/ClientModal.tsx`)

### 4.1. [x] Histórico real de pedidos por cliente (Concluído)
- **Problema atual**: O texto `"Ver Histórico"` no rodapé de cada card de cliente não tem ação (`onClick`).
- **Melhoria**:
  - Transformar em botão clicável que abre um Drawer/Modal com os pedidos realizados pelo cliente, total gasto e data do último pedido.

### 4.2. [x] Busca, máscara e flexibilidade no cadastro (Concluído)
- **Definição de negócio**: Apenas **Nome** e **Telefone** são obrigatórios; **E-mail** e **Localização** são opcionais.
- **Melhoria**:
  - Adicionar campo de **busca** na tela de clientes (por nome, telefone, e-mail ou localização).
  - Remover `required` dos campos **e-mail** e **localização** no `ClientModal`.
  - Adicionar formatação/máscara no campo de telefone e notificação de **sucesso** ao criar/editar cliente.

---

## 5. Dashboard (`src/pages/Dashboard.tsx`)

### 5.1. [x] Implementar a tela real de Dashboard (Concluído)
- **Problema atual**: A rota principal `/` renderiza apenas `"Em desenvolvimento..."`, enquanto existe um componente legado não utilizado em `src/components/Dashboard.tsx` e 3 endpoints já disponíveis no backend (`/api/dashboard/summary`, `/api/dashboard/financial`, `/api/dashboard/top-products`).
- **Definição de negócio**: Omitir o KPI `"Alertas de Estoque"` por hora (sem controle de estoque).
- **Melhoria**:
  - Substituir o placeholder por um Dashboard completo em Mantine + Recharts com:
    - Cards de KPI: Faturamento Total, Lucro Líquido, Margem Média, Total de Pedidos.
    - Gráfico de desempenho financeiro (receita x custo/lucro por período).
    - Ranking de receitas mais vendidas.
    - Filtro de período (7 dias, 30 dias, mês atual) e atalhos rápidos ("Novo Pedido", "Nova Receita").
  - Alinhar as interfaces `FinancialPerformance` e `TopSellingProduct` em `src/services/api.ts` com os contratos reais retornados pela API.
  - Remover o arquivo legado `src/components/Dashboard.tsx` após migração.

---

## 6. Configurações (`src/pages/Settings.tsx`)

### 6.1. [x] Validação e integração com precificação (Concluído)
- **Melhoria**:
  - Alertar o usuário caso a soma `companyProfitPercentage + salaryProfitPercentage` ultrapasse 100% ou seja 0%.
  - Indicar visualmente quando há alterações não salvas antes de sair da página.

---

## 7. Experiência Geral (UX/UI Cross-Cutting)

### 7.1. [x] Formatação monetária padrão brasileiro (`pt-BR`) (Concluído)
- **Problema atual**: Valores são exibidos com `.toFixed(2)` usando ponto decimal (`R$ 10.50`).
- **Melhoria**: Criar utilitário centralizado (`formatCurrency`) usando `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })` para exibir `R$ 10,50` em todo o sistema.

### 7.2. [x] Tratamento de erros de rede, Loading e Empty States (Concluído)
- **Melhoria**:
  - Exibir notificação ou alerta visual com botão **"Tentar novamente"** quando falhar o carregamento inicial das páginas (hoje apenas faz `console.error`).
  - Substituir textos simples `"Carregando..."` por `Loader` ou `Skeleton` do Mantine.
  - Adicionar botão de ação direta nos estados vazios (ex.: *"Nenhuma receita cadastrada — Criar primeira receita"*).

### 7.3. [x] Layout, Responsividade e CSS (`Layout.tsx` e `index.css`) (Concluído)
- **Melhoria**:
  - Substituir a sidebar empilhada no mobile por um menu recolhível (Drawer/botão hambúrguer) para liberar espaço vertical em telas pequenas.
  - Remover ou parametrizar o bloco hardcoded `Admin / admin@chef.com` no rodapé da sidebar enquanto não houver autenticação.
  - Limpar regras globais genéricas em `src/index.css` (`input, select, textarea`, `table, th, td`) que podem conflitar com os estilos internos do Mantine.
