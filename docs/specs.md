# Ajustes e Melhorias — Preciffica (`preciffica-front`)

Lista de ajustes e melhorias a serem implementados no frontend.

<!-- Adicione os pontos abaixo conforme forem solicitados -->

## 1. [ ] Design System — Mantine (`@mantine/core`) em toda a aplicação
- Instalar `@mantine/core` e `@mantine/hooks` e configurar `MantineProvider` no `src/main.tsx` com tema verde esmeralda (`#059669`).
- Padronizar todos os botões, inputs, selects, tabelas, cards, modais e drawers em todas as páginas usando componentes do Mantine.

## 2. [ ] Tela de Ingredientes (`Products.tsx`)
- Na listagem de ingredientes, garantir as 3 ações por item: **Ver Detalhes**, **Editar** e **Deletar**.
- **Ver Detalhes** deve abrir uma aba lateral (*drawer*) à direita contendo:
  - Nome do ingrediente e tamanho da embalagem (ex.: `Embalagem: 1000 g`).
  - Gráfico **Evolução de Preço** (`recharts`).
  - Formulário **Registrar Nova Compra** (`Estabelecimento / Fornecedor`, `Data da Compra`, `Preço Pago (R$)`, botão `Atualizar Preço e Estoque`).
  - Timeline **Histórico de Compras** (valor, fornecedor e data).

## 3. [ ] Tela de Pedidos (`Orders.tsx`)
- Adicionar o botão **+ Novo Pedido** no cabeçalho da página e o fluxo de criação de pedido (PDV).
- No PDV, incluir o botão **Novo Cliente** (para quando o cliente ainda não estiver previamente cadastrado) que abre o modal reutilizável de cadastro e já seleciona o cliente criado sem interromper o preenchimento do pedido.

## 4. [ ] Tela de Receitas — Catálogo e Nova Ficha Técnica (`Recipes.tsx`)
- **Catálogo de Receitas**: Exibir as receitas existentes em cards conforme o layout do print (nome, peso em `g`, badge verde com preço de venda, descrição resumida, `Custo Insumos` e `Margem Aprox.`).
- **Detalhes da Receita**: Cada card deve ser clicável, abrindo um modal com todas as informações da receita (ingredientes, custos, margens, preço final e ações de editar/deletar).
- **Nova Ficha Técnica**: Ao clicar em **+ Nova Receita**, exibir a tela de **Nova Ficha Técnica** em 2 colunas conforme o layout do print:
  - **Cabeçalho**: `< Voltar | Nova Ficha Técnica` à esquerda; botões `Cancelar` e `Salvar Receita` à direita.
  - **Coluna Esquerda**:
    1. **1. Definição & Custos Específicos**: `Nome da Receita`, `Peso Final (g)` e **Taxas & Impostos da Receita** (`Custos Fixos/Impostos (%)`, `Custos Variáveis (%)`, `Taxa Cartão Prevista (%)`, `Taxa Plataforma Prevista (%)`).
    2. **2. Ingredientes (Custo)**: botão `+ Adicionar`, lista (`Item`, `Qtd`, `Custo`) e `CUSTO BASE TOTAL`.
    3. **Marketing & IA**: campo `Descrição Cardápio` e botão `Gerar Descrição`.
  - **Coluna Direita**:
    1. Card **Precificação** (cabeçalho escuro `#0f172a`): `1. Composição de Custo`, `2. Valor de Venda` (sugerido + input `Preço Final`) e `3. Distribuição do Lucro` (`Lucro Empresa` e `Lucro Salário`).
    2. Card escuro **Indicadores**: `Preço por Kg` e `Peso Total`.

## 5. [ ] Tela de Clientes (`Clients.tsx`)
- Adicionar botão **+ Novo Cliente** abrindo um **modal reutilizável** de cadastro de cliente (que também será utilizado na tela de Novo Pedido / PDV).
