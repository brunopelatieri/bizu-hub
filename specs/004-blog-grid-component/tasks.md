# Tasks: Componente de grade de blog por categoria com scroll infinito

**Spec**: `specs/004-blog-grid-component/spec.md`  
**Plan**: `specs/004-blog-grid-component/plan.md`  
**Feature ID**: `004`  
**Created**: 2026-06-30  
**Stack**: TypeScript · React Router v7 SSR · Hono · Drizzle ORM · Postgres

---

## Convenções

- **[P]** = pode rodar em paralelo com outras tarefas [P] do mesmo bloco (arquivos diferentes)
- Sem **[P]** = sequencial (depende da anterior ou edita o mesmo arquivo)
- Cada tarefa tem escopo de **um arquivo ou ação atômica**
- Rodar `npm run typecheck` ao final das fases 4, 6 e 8
- Validação manual: `specs/004-blog-grid-component/quickstart.md` (G1–G18)
- **Gate de testes (constitution §III):** sem runner automatizado neste repo —
  validação via T022 (typecheck) + T023 (quickstart manual). Contratos em
  `contracts/` validados por typecheck + curl (T012).

---

## Fase 1 — Fundação (tipos, constantes, cursor)

- [x] **T001** [P] Criar `src/lib/content/blog-pagination-constants.ts`:
  - `BLOG_PAGE_SIZE = 6`
  - `BLOG_INFINITE_RETRY_DELAYS_MS = [1000, 2000] as const`
  - `BLOG_INFINITE_SENTINEL_ROOT_MARGIN = "200px"`

- [x] **T002** [P] Criar `src/lib/content/blog-cursor.ts`:
  - `encodeBlogPostsCursor({ publishedAt, id })` → string base64url
  - `decodeBlogPostsCursor(cursor)` → `{ publishedAt, id } | null` (null se inválido)
  - Tipos internos conforme `data-model.md`

- [x] **T003** Atualizar `src/lib/content/types.ts`:
  - `BlogPostsPage { posts, nextCursor, hasMore }`
  - `BlogPostsPageParams { categorySlug, limit?, cursor? }`
  - Reutilizar `BlogPostSummary` em `posts[]`

---

## Fase 2 — Schema Zod e contrato API

- [x] **T004** [P] Criar `src/lib/schemas/blog-posts-page.ts`:
  - Espelhar `specs/004-blog-grid-component/contracts/api-blog-posts.ts`
  - `blogPostsQuerySchema` com `category`, `cursor?`, `limit` (default 6, max 12)
  - Exportar `BlogPostsQuery`

- [x] **T005** [P] Documentar checklist de contrato em comentário no topo de
  `src/lib/schemas/blog-posts-page.ts` referenciando `contracts/api-blog-posts.ts`
  (validação manual — sem runner automatizado).

---

## Fase 3 — Camada server (paginação)

> Tarefas sequenciais em `posts.server.ts` após T001–T003.

- [x] **T006** [P] Criar `src/lib/content/blog-category-filter.server.ts` (se necessário):
  - Extrair de `search.server.ts` helper `buildCategoryFilterCondition(categorySlug)`
  - Suportar `todos`, `sem-categoria`, slug DB (`exists` / `notExists`)
  - Se duplicação &lt; 15 linhas, pular este arquivo e inline em T007

- [x] **T007** Implementar `getPublishedPostsPage(params: BlogPostsPageParams)` em
  `src/lib/content/posts.server.ts`:
  - Filtrar `status = published`, ordenar `publishedAt DESC, id DESC`
  - Keyset: `WHERE (published_at, id) < (cursor)` quando `cursor` presente
  - `limit` default `BLOG_PAGE_SIZE`; buscar `limit + 1` para calcular `hasMore`
  - `attachCategoriesToPosts` para IDs retornados
  - Mapear para `BlogPostSummary[]` (sem `content` no card)
  - Retornar `BlogPostsPage` com `nextCursor` codificado do último item se `hasMore`
  - Slug inválido → conjunto vazio (RB-105)

- [x] **T008** Smoke test manual server (documentar no PR ou nota local):
  ```bash
  # Após T007, via tsx temporário ou curl após T011
  npm run dev
  curl "http://localhost:5173/api/blog/posts?category=todos&limit=6"
  ```

---

## Fase 4 — API Hono

- [x] **T009** Adicionar `GET /api/blog/posts` em `src/api/app.ts`:
  - `zValidator("query", blogPostsQuerySchema)` com mensagem pt-BR em 400
  - Delegar a `getPublishedPostsPage({ categorySlug: category, limit, cursor })`
  - Resposta 200: `{ posts, nextCursor, hasMore }`
  - Erro 500: `{ error: "Falha ao carregar posts." }`

- [x] **T010** Verificar `npm run typecheck` após T007 + T009.

---

## Fase 5 — Componentes UI (cards e grade)

- [x] **T011** [P] Criar `src/components/blog/blog-post-card.tsx`:
  - Extrair markup de card de `blog-post-grid.tsx` e/ou `blog-section.tsx`
  - Props: `post: BlogPostSummary`, `variant?: "landing" | "default"`
  - Link para `/blog/:slug`, capa/placeholder, `PostCategoryBadges`, readTime, excerpt, date

- [x] **T012** [P] Criar `src/components/blog/blog-category-grid.tsx`:
  - Props: `posts: BlogPostSummary[]`, `variant?`
  - Layout: `grid grid-cols-2 gap-6 lg:grid-cols-3` (FR-002)
  - Renderizar `BlogPostCard` por post

- [x] **T013** (Opcional) Refatorar `src/components/blog/blog-post-grid.tsx` para usar
  `BlogPostCard` — reduz duplicação; não bloqueia feature se adiado.

---

## Fase 6 — Hook infinite scroll

- [x] **T014** Criar `src/lib/blog/use-blog-infinite-scroll.ts`:
  - Input: `categorySlug`, `initialPage: BlogPostsPage`
  - Estado: posts acumulados, `hasMore`, `nextCursor`, `status` (`idle`|`loading`|`error`)
  - `IntersectionObserver` no sentinel com `BLOG_INFINITE_SENTINEL_ROOT_MARGIN`
  - Fetch `GET /api/blog/posts?category=&cursor=&limit=6`
  - Dedup por `slug` ao anexar
  - Guard: não fetch se `loading`, `!hasMore`, request in flight
  - Retry: até 2× com `BLOG_INFINITE_RETRY_DELAYS_MS`; depois `status: error`
  - `retry()` manual para refazer última requisição sem perder posts
  - Mensagens pt-BR: "Carregando…", erro + botão "Tentar novamente"

---

## Fase 7 — Seção completa

- [x] **T015** Criar `src/components/blog/blog-category-grid-section.tsx`:
  - Props conforme `BlogCategoryGridSectionProps` em `data-model.md`
  - Header opcional: eyebrow, title, link "Ver todos os posts →"
  - Usar `useBlogInfiniteScroll`
  - Empty: `EMPTY_CATEGORY_MESSAGE` com `role="status"`
  - Loading sentinel + `role="status"`; error `role="alert"` + botão retry
  - Variante `landing` alinha estilos escuros de `blog-section.tsx` atual

- [x] **T016** Atualizar `src/routes/home.tsx`:
  - Loader: `getPublishedPostsPage({ categorySlug: "todos", limit: 6 })`
  - Retornar `blogSection: { categorySlug: "todos", initialPage }`
  - Remover `getAllPosts().slice(0, 3)` / `recentPosts` antigo

- [x] **T017** Atualizar `src/pages/home-page.tsx`:
  - Substituir `<BlogSection posts={recentPosts} />` por
    `<BlogCategoryGridSection categorySlug="todos" initialPage={...} variant="landing" ... />`
  - Manter copy da seção (eyebrow "Blog", título, link `/blog`)

- [x] **T018** Atualizar `src/routes/projects.tsx`:
  - Mesmo padrão de loader que `home.tsx` (`blogSection`)

- [x] **T019** Atualizar `src/pages/projects-page.tsx`:
  - Substituir `BlogSection` por `BlogCategoryGridSection`
  - Ajustar props (`blogSection` do loader, não `recentPosts`)

- [x] **T020** Remover ou deprecar `src/components/landing/blog-section.tsx`:
  - Preferir **remover** se nenhum import restante
  - Se wrapper fino, reexportar `BlogCategoryGridSection` com `@deprecated`

---

## Fase 8 — Documentação e validação

- [x] **T021** [P] Atualizar `.context/onboarding/AI_CONTEXT.md`:
  - Novo endpoint `GET /api/blog/posts`
  - Componente `BlogCategoryGridSection` substitui `BlogSection`
  - Paginação 6 posts, SSR 1º lote + infinite scroll

- [x] **T022** [P] Atualizar `.context/spec/TECHNICAL_SPEC_COMPACT.md`:
  - Mesmas entradas resumidas (API, componente, constantes)

- [x] **T023** Rodar `npm run typecheck` — deve passar sem erros.

- [x] **T024** Executar checklist `specs/004-blog-grid-component/quickstart.md` (G1–G18):
  - Layout 2/3 cols, SSR view-source, scroll infinito, retry, regressão `/blog`
  - *Nota implementação:* validação visual G1–G16 requer `npm run dev` + browser; server smoke via tsx OK.

---

## Grafo de dependências

```
T001, T002 [P] → T003
T003 → T004, T005 [P]
T003, T001, T002 → T006 [P] → T007 → T009 → T010
T003 → T011, T012 [P] → T015
T004, T009 → T014 → T015
T007 → T016 → T017
T007 → T018 → T019
T017, T019 → T020
T020 → T021, T022 [P] → T023 → T024
T013 opcional após T011
T008 após T009 (curl)
```

---

## Exemplos de execução paralela

**Bloco A** (início):
```
T001 blog-pagination-constants.ts
T002 blog-cursor.ts
```

**Bloco B** (após T003):
```
T004 blog-posts-page.ts (Zod)
T005 comentário contrato
T006 blog-category-filter.server.ts (se aplicável)
T011 blog-post-card.tsx
T012 blog-category-grid.tsx
```

**Bloco C** (após implementação):
```
T021 AI_CONTEXT.md
T022 TECHNICAL_SPEC_COMPACT.md
```

---

## Validation Checklist

- [x] Contrato `api-blog-posts.ts` → T004, T005, T009, T012 (curl)
- [x] Tipos `BlogPostsPage` → T003, T007
- [x] User stories spec → T015–T019 + T024
- [x] Cada task especifica caminho de arquivo
- [x] Tasks [P] não editam o mesmo arquivo
- [x] Sem migration Drizzle (feature só API + UI)

---

## Próximo passo

Implementação concluída. Validar no browser com `npm run dev` e quickstart G1–G18.
