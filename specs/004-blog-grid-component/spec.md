# Feature Specification: Componente de grade de blog por categoria com scroll infinito

**Feature Branch**: `main`  
**Feature ID**: `004`  
**Created**: 2026-06-30  
**Status**: Draft  
**Input**: User description: "Create a new blog component with 3 columns on desktop and 2 columns on mobile, defined by category with infinite scroll load. For placing in sections of the site."

---

## Contexto

O site público exibe posts do blog em contextos distintos:

- **Landing (`BlogSection`)** — grade fixa de até 3 posts recentes, sem filtro por categoria nem carregamento progressivo; layout atual usa 1 coluna no mobile e 3 a partir de `md`.
- **Página `/blog`** — listagem completa com filtro por categoria (client-side sobre dataset SSR), busca e grade `BlogPostGrid` (3 colunas a partir de `md`, sem scroll infinito).
- **Página `/projetos`** — reutiliza `BlogSection` com os mesmos 3 posts recentes.

A feature **004** introduz um **componente reutilizável de seção** para embutir em qualquer página pública (home, projetos, sobre, futuras landings), com:

1. **Grade responsiva**: 2 colunas em viewports mobile/tablet; 3 colunas em desktop.
2. **Escopo por categoria**: cada instância da seção é configurada para uma categoria (slug) ou para “todos os posts publicados”.
3. **Scroll infinito**: ao rolar até o fim da grade visível, carregar o próximo lote de posts da mesma categoria sem recarregar a página.

**Dependências assumidas (já entregues em spec 002):**

- Tabelas `categories`, `post_categories` e posts publicados com múltiplas categorias.
- Regras de menu: categorias seedadas; posts sem vínculo exibem “Sem categoria”.
- Apenas posts com `status = published` entram na grade.

**Fora de escopo nesta feature:**

- CRUD de categorias ou posts no dashboard.
- Busca textual dentro da seção (permanece em `/blog`).
- Alteração do comportamento completo da página `/blog` (pode reutilizar subcomponentes visuais, mas não é obrigatório unificar filtros/busca).
- Paginação por botão “Carregar mais” como substituto do scroll infinito (scroll infinito é o padrão; botão só como fallback de acessibilidade se definido no plano).

---

## Clarifications

### Session 2026-06-30

- Q: O primeiro lote de posts deve vir no HTML inicial (SSR) ou só no cliente? → A: **SSR obrigatório do primeiro lote em todas as seções**; lotes adicionais via scroll infinito no cliente.
- Q: Quantos posts por lote (incluindo primeiro lote SSR)? → A: **6 posts por lote** (padrão fixo).
- Q: Em tablet (ex. iPad portrait ~768px), quantas colunas? → A: **2 colunas em tudo abaixo de `lg` (1024px)** — mobile e tablet; 3 colunas em `lg+`.
- Q: Se `categorySlug` não existe no banco, o que exibir? → A: **Estado vazio genérico** — mesma mensagem de categoria sem posts (sem distinguir slug inválido).
- Q: Falha ao carregar lote adicional — como recuperar? → A: **Retry automático** até 2 tentativas com backoff; após esgotar, exibir botão “Tentar novamente” manual.

### Assunções registradas

| # | Questão | Decisão |
|---|---------|---------|
| Q1 | Uma instância da seção mostra uma categoria ou várias? | **Uma categoria por instância** (prop `categorySlug`), mais opção **“todos”** para listagem geral. |
| Q2 | Filtro interativo de categorias dentro da seção? | **Não** — a categoria é definida por quem monta a seção (página/loader). Troca de categoria exige outra instância ou navegação para `/blog`. |
| Q3 | Ordenação dos posts | **Mais recentes primeiro** (`publishedAt` descendente), alinhado à listagem atual. |
| Q4 | Tamanho do lote no scroll infinito | **6 posts por lote** (padrão fixo; preenche 2 linhas em desktop 3 colunas e 3 linhas em mobile 2 colunas). |
| Q5 | Substituir `BlogSection` existente? | **Sim, migrar** usos atuais (home, projetos) para o novo componente com configuração explícita (ex.: categoria “todos”, lote inicial 6). `BlogSection` pode ser deprecado ou virar wrapper fino. |
| Q6 | Breakpoint mobile/tablet vs desktop | **2 colunas** em viewports &lt; `lg` (1024px), incluindo mobile e tablet; **3 colunas** em `lg` (≥1024px) e acima. |
| Q7 | SSR do primeiro lote | **Obrigatório em todas as instâncias** (home, projetos e demais seções); scroll infinito apenas para lotes 2+. |

---

## User Scenarios & Testing *(mandatory)*

### Primary User Story

**Como visitante** de uma página pública do site, quero ver uma grade de artigos do blog organizada por tema (categoria), com leitura confortável no celular e no desktop, e quero que mais artigos apareçam automaticamente conforme rolo a página — para explorar conteúdo relevante sem clicar em “próxima página” ou ir manualmente ao blog.

**Como autor do site (Bruno)**, quero reutilizar o mesmo bloco de blog em várias seções (home, projetos, etc.), escolhendo qual categoria cada seção exibe, para destacar conteúdo contextual sem duplicar markup.

### Acceptance Scenarios

#### Layout e responsividade
1. **Dado** uma seção com posts suficientes, **Quando** o visitante visualiza em viewport &lt; 1024px, **Então** a grade exibe **exatamente 2 colunas** de cards.
2. **Dado** a mesma seção, **Quando** o visitante visualiza em viewport ≥ 1024px, **Então** a grade exibe **exatamente 3 colunas** de cards.
3. **Dado** um post na grade, **Quando** o visitante clica no card, **Então** navega para a página do post (`/blog/:slug`) em nova navegação padrão do site (mesma aba).

#### Conteúdo do card
4. **Dado** post publicado na grade, **Então** o card exibe: capa (ou placeholder), badges de categoria (um por categoria), tempo de leitura, título, excerpt e data — consistente com a linguagem visual das grades existentes.
5. **Dado** post sem capa, **Então** exibe placeholder visual sem quebrar o layout da grade.

#### Escopo por categoria
6. **Dado** seção configurada com `categorySlug = produtividade`, **Quando** carrega, **Então** lista **somente** posts publicados vinculados à categoria Produtividade (match por slug).
7. **Dado** seção configurada com `categorySlug = todos`, **Quando** carrega, **Então** lista todos os posts publicados, independente de categoria.
8. **Dado** seção configurada com categoria sem posts publicados, **Quando** carrega, **Então** exibe mensagem vazia amigável em pt-BR (sem erro de aplicação).
9. **Dado** seção com categoria inválida/inexistente, **Quando** carrega, **Então** exibe o **mesmo estado vazio genérico** usado para categoria sem posts publicados (mensagem pt-BR; sem erro técnico nem distinção para o visitante).

#### Scroll infinito
10. **Dado** mais posts na categoria do que o lote inicial, **Quando** o visitante rola até próximo do fim da lista visível, **Então** o sistema carrega e anexa o próximo lote sem recarregar a página inteira.
11. **Dado** carregamento do próximo lote em andamento, **Quando** o visitante aguarda, **Então** vê indicador de carregamento acessível (`role="status"`, texto pt-BR).
12. **Dado** não há mais posts após o lote atual, **Quando** o visitante rola até o fim, **Então** **não** dispara novas requisições nem exibe spinner indefinido.
13. **Dado** falha ao carregar o próximo lote, **Quando** o erro ocorre, **Então** o sistema tenta novamente automaticamente até **2 vezes** com backoff; se ainda falhar, exibe mensagem de erro em pt-BR e botão **“Tentar novamente”** para retry manual.

#### Reutilização em seções do site
14. **Dado** home e projetos usam o componente, **Quando** cada página define categoria e título da seção, **Então** ambas renderizam grades independentes sem conflito de estado.
15. **Dado** seção opcional com link “Ver todos os posts”, **Quando** configurada, **Então** o link aponta para `/blog` (ou `/blog?categoria=slug` se filtro por URL existir no futuro).

#### Acessibilidade e SEO
16. **Dado** conteúdo carregado via scroll infinito, **Quando** inspecionado, **Então** novos cards são anunciados de forma não disruptiva para leitores de tela (foco não é roubado).
17. **Dado** qualquer instância da seção em página com SSR, **Quando** a página carrega, **Então** o **primeiro lote** de posts está presente no HTML inicial (indexável), independente da página (home, projetos ou outras).
18. **Dado** primeiro lote já no HTML, **Quando** o visitante rola para carregar mais, **Então** lotes adicionais são buscados no cliente sem recarregar a página.

### Edge Cases

- Categoria com exatamente 0, 1 ou 2 posts — grade mantém colunas responsivas sem cards fantasmas.
- Post pertencente a múltiplas categorias — aparece na seção de **qualquer** categoria à qual está vinculado.
- Visitante com JavaScript desabilitado — primeiro lote SSR permanece visível; posts adicionais não carregam (degradação graciosa aceita).
- Scroll rápido repetido — não dispara requisições duplicadas para o mesmo offset/cursor.
- Falha de rede em lote adicional — até 2 retries automáticos com backoff; após falha definitiva, botão manual sem perder posts já carregados.
- Mudança de categoria na mesma instância (se suportada no futuro) — reseta lista e cursor de paginação.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE fornecer um componente de seção reutilizável para exibir posts publicados em grade embutível em páginas públicas.
- **FR-002**: A grade DEVE usar **2 colunas** em viewports &lt; `lg` (1024px), incluindo mobile e tablet, e **3 colunas** em `lg` e acima.
- **FR-003**: Cada instância DEVE aceitar configuração de **categoria** (slug) ou modo **“todos”** para definir quais posts entram na listagem.
- **FR-004**: Os posts exibidos DEVEM estar ordenados do mais recente ao mais antigo por data de publicação.
- **FR-005**: O sistema DEVE carregar posts em lotes de **6 posts** (padrão fixo para primeiro lote SSR e lotes subsequentes).
- **FR-005a**: O **primeiro lote** DEVE ser entregue via SSR em **todas** as instâncias da seção (loader da rota ou equivalente server-side); lotes subsequentes DEVEM ser carregados no cliente via scroll infinito.
- **FR-006**: Quando existirem mais posts além do lote visível, o sistema DEVE carregar lotes adicionais automaticamente ao detectar que o visitante aproximou-se do fim da lista (**scroll infinito**).
- **FR-007**: Durante carregamento de lote adicional, o sistema DEVE exibir feedback visual e acessível em pt-BR.
- **FR-008**: Quando não houver mais posts, o sistema DEVE cessar requisições adicionais.
- **FR-009**: Cada card DEVE linkar para a página de detalhe do post e exibir capa (ou placeholder), categorias, tempo de leitura, título, excerpt e data.
- **FR-010**: Quando a categoria configurada não tiver posts publicados **ou** o slug não existir no banco, o sistema DEVE exibir o **mesmo** estado vazio genérico com mensagem em pt-BR (sem expor slug inválido ao visitante).
- **FR-011**: A instância DEVE aceitar props opcionais de apresentação: título da seção, subtítulo/eyebrow, link “ver todos” — para alinhar com seções existentes do site.
- **FR-012**: O componente NÃO DEVE incluir campo de busca textual (escopo de `/blog`).
- **FR-013**: O componente NÃO DEVE permitir edição de categorias ou posts.
- **FR-014**: Falhas de rede ao carregar lotes DEVEM disparar até **2 retries automáticos** com backoff; após esgotar, exibir mensagem em pt-BR e botão **“Tentar novamente”** para retry manual pelo visitante.
- **FR-015**: As páginas **home** e **projetos** DEVEM migrar do `BlogSection` atual para este componente, preservando ou melhorando a experiência atual de destaque de posts.

### Non-Functional Requirements

- **NFR-001**: Textos de UI em **pt-BR**.
- **NFR-002**: Mobile-first; toques e áreas de clique adequadas em cards.
- **NFR-003**: Performance: evitar requisições duplicadas e carregar lotes sob demanda (não baixar todos os posts de uma vez em páginas de seção).
- **NFR-004**: Consistência visual com tokens e padrões das grades de blog já existentes no projeto.

### Key Entities

- **Post (resumo para grade)**: slug, título, excerpt, data formatada, `publishedAt`, capa opcional, categorias associadas, tempo de leitura calculado.
- **Categoria**: slug estável, nome exibido (pt-BR), usada para filtrar posts da instância.
- **Lote de posts**: subconjunto de **6 posts** ordenados retornados por paginação (cursor ou offset); inclui indicador `hasMore` ou equivalente.
- **Instância de seção**: configuração (categoria, título, lote inicial, link opcional) + estado de paginação (posts acumulados, carregando, fim da lista, erro).

---

## Success Criteria

- Visitante em mobile vê grade de 2 colunas; em desktop, 3 colunas — verificável em DevTools nos breakpoints definidos.
- Seção “Produtividade” na home lista apenas posts dessa categoria; scroll revela posts adicionais até esgotar.
- Home e `/projetos` usam o novo componente sem regressão de links para posts individuais.
- Estado vazio e erro de rede têm copy pt-BR; erro de lote exibe retry automático (2×) e depois botão manual.
- Nenhuma requisição extra após `hasMore = false`.

---

## Review & Acceptance Checklist

### Content Quality
- [x] Focado no valor para visitante e reutilização em seções
- [x] Escopo delimitado vs `/blog` e spec 002
- [x] Seções obrigatórias preenchidas

### Requirement Completeness
- [x] Sem marcadores `[NEEDS CLARIFICATION]`
- [x] Requisitos testáveis
- [x] Critérios de sucesso mensuráveis
- [x] Dependências e não-objetivos identificados

---

## Execution Status

- [x] User description parsed
- [x] Key concepts extracted
- [x] Ambiguities marked
- [x] User scenarios defined
- [x] Requirements generated
- [x] Entities identified
- [x] Review checklist passed

---

## Próximos passos

1. **`/plan`** — API paginada, hook infinite scroll, SSR do primeiro lote e migração de `BlogSection`.
2. **`/tasks`** — quebrar em tarefas implementáveis.

**Workflow no-branch:** usar `--spec-id 004` ou caminho `specs/004-blog-grid-component` nos comandos seguintes.
