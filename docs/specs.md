# Ajustes e Melhorias — Preciffica (`preciffica-front`)

Lista de novos ajustes e melhorias a serem implementados no frontend.

<!-- Adicione os pontos abaixo conforme forem solicitados -->

## 1. [ ] Modais de Confirmação e Alertas Personalizados (Global)
- Substituir todos os `confirm(...)` e `alert(...)` nativos do navegador (em Ingredientes, Receitas, Clientes, Pedidos, Configurações, etc.) por modais de confirmação e notificações/alertas personalizados com Mantine (`Modal` / `Notification`), adequados ao layout do **Preciffica**.

## 2. [ ] Receitas — Imagem e Lista de Ingredientes (`Recipes.tsx` + Backend)
- Na criação/edição da receita (**Nova Ficha Técnica**), permitir o upload de uma imagem.
- Verificar/atualizar o backend (`preciffica-back`) e o banco SQLite (migration) para suportar o campo de imagem da receita e garantir o salvamento/retorno da lista de ingredientes (`RecipeProduct`).
- Reorganizar o card da receita no **Catálogo de Receitas** para exibir a imagem.
- Exibir na receita (modal de detalhes) a lista de ingredientes que a compõe.
