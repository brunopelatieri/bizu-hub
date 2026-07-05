# Research: Componente de grade de blog por categoria com scroll infinito

**Feature ID**: `004`  
**Date**: 2026-06-30  
**Status**: Complete

---

## R1 — Paginação: cursor vs offset

**Decision**: **Keyset cursor** em `(published_at DESC, id DESC)` serializado como string opaca (base64url JSON `{ publishedAt, id }`).

**Rationale**: Ordenação estável com posts na mesma data; evita duplicatas/omissões ao inserir posts durante scroll; padrão adequado para infinite scroll.

**Alternatives considered**:
- **Offset/limit** — rejeitado (drift se novos posts entram entre páginas).
- **Carregar todos no SSR + slice client** — rejeitado (FR-005a + NFR-003 exigem lotes sob demanda).

---

## R2 — Endpoint Hono para lotes 2+

**Decision**: `GET /api/blog/posts` com query Zod:

| Param | Tipo | Default | Notas |
|-------|------|---------|-------|
| `category` | string | `todos` | `todos`, `sem-categoria`, ou slug de categoria |
| `cursor` | string? | — | omitido no 1º lote client (SSR já entregou lote 1) |
| `limit` | number | `6` | fixo; validar `1..12`, default 6 |

Resposta: `{ posts, nextCursor, hasMore }`.

**Rationale**: Alinha com `/api/blog/search` existente; mesma origem (sem CORS); reutiliza padrão `zValidator` + `search.server.ts` para filtros de categoria.

**Alternatives considered**:
- **Loader-only com revalidation** — rejeitado (scroll infinito precisa fetch incremental sem full navigation).
- **GraphQL** — rejeitado (fora do stack).

---

## R3 — Função server compartilhada (SSR + API)

**Decision**: `getPublishedPostsPage({ categorySlug, limit, cursor? })` em `src/lib/content/posts.server.ts` retorna `BlogPostsPage`.

- Loader SSR: chama com `limit: 6`, sem `cursor`.
- API Hono: delega à mesma função.
- Filtro de categoria: reutilizar lógica de `searchPublishedPosts` (`exists` / `notExists` / sem filtro para `todos`).

**Rationale**: DRY; garante paridade SSR/client; um único ponto para ordenação e attach de categorias.

---

## R4 — Componente UI e layout

**Decision**:

| Peça | Caminho | Responsabilidade |
|------|---------|------------------|
| `BlogPostCard` | `src/components/blog/blog-post-card.tsx` | Card único (extraído de `BlogPostGrid` / `BlogSection`) |
| `BlogCategoryGrid` | `src/components/blog/blog-category-grid.tsx` | Grade `grid-cols-2 lg:grid-cols-3` |
| `BlogCategoryGridSection` | `src/components/blog/blog-category-grid-section.tsx` | Seção completa: header opcional, grid, sentinel, loading/error |
| `useBlogInfiniteScroll` | `src/lib/blog/use-blog-infinite-scroll.ts` | Estado, fetch, retry, IntersectionObserver |

Props da seção: `categorySlug`, `initialPage` (do loader), `eyebrow?`, `title?`, `viewAllHref?`, `variant?: "landing" | "default"` (tokens visuais escuro/claro).

**Rationale**: FR-001/011/015; substitui `BlogSection` sem duplicar markup de card; `BlogPostGrid` em `/blog` pode passar a usar `BlogPostCard` (refactor opcional, não bloqueante).

**Alternatives considered**:
- **Manter `BlogSection` e só mudar grid** — rejeitado (sem infinite scroll nem API).
- **Biblioteca `react-infinite-scroll-component`** — rejeitado (dependência extra; IntersectionObserver nativo basta).

---

## R5 — Infinite scroll (detecção + dedup)

**Decision**:

- **IntersectionObserver** em elemento sentinel (`<div ref={sentinel} aria-hidden />`) ~200px antes do fim.
- Guard: não fetch se `loading`, `!hasMore`, ou request em flight.
- Acumular posts por `slug` (dedup Map) ao anexar lote.
- `cursor` inicial vindo do loader (`nextCursor`); cliente passa `cursor` na query seguinte.

**Rationale**: FR-006/008; edge case scroll rápido; sem libs extras.

---

## R6 — Retry com backoff

**Decision**: Até **2 retries automáticos** com delays **1000ms** e **2000ms** (exponencial simples); após falha definitiva, UI com `role="alert"` + botão **"Tentar novamente"** que refaz a **mesma** requisição (mesmo cursor, sem perder posts acumulados).

**Rationale**: Clarificação sessão 2026-06-30; previsível e testável manualmente.

**Alternatives considered**:
- Retry infinito — rejeitado na clarificação.
- Só botão manual — rejeitado na clarificação.

---

## R7 — SSR em home e projetos

**Decision**:

- `home.tsx` loader: `getPublishedPostsPage({ categorySlug: "todos", limit: 6 })` → prop `blogSection` (ou nome equivalente).
- `projects.tsx` loader: idem (categoria `todos` até haver requisito de categoria específica).
- `HomePage` / `ProjectsPage`: renderizam `<BlogCategoryGridSection />` no lugar de `<BlogSection />`.
- Deprecar `BlogSection` (remover após migração ou wrapper fino que reexporta).

**Rationale**: FR-005a/015; primeiro lote indexável no HTML.

---

## R8 — Estado vazio e slug inválido

**Decision**: Se query retorna 0 posts (categoria inexistente ou sem posts), exibir copy existente `EMPTY_CATEGORY_MESSAGE` ("Nenhum post nesta categoria.") com `role="status"`. API **não** retorna 404 para slug inválido — trata como conjunto vazio.

**Rationale**: Clarificação Q4 spec; UX uniforme.

---

## R9 — Testes e validação

**Decision**: Sem runner automatizado no repo (igual spec 002). Validação via:

1. `npm run typecheck`
2. Checklist `quickstart.md` (~18 cenários)
3. DevTools: network tab (lotes de 6, `hasMore`, sem requests após fim)
4. View source: primeiro lote no HTML em `/` e `/projetos`

**Rationale**: Constitution §III desvio documentado; paridade com entregas anteriores.

**Alternatives considered**:
- Adicionar vitest nesta feature — deferido (fora do escopo mínimo).

---

## R10 — Constantes

**Decision**: `src/lib/content/blog-pagination-constants.ts`:

```typescript
export const BLOG_PAGE_SIZE = 6;
export const BLOG_INFINITE_RETRY_DELAYS_MS = [1000, 2000] as const;
export const BLOG_INFINITE_SENTINEL_ROOT_MARGIN = "200px";
```

**Rationale**: FR-005; valores únicos para API, loader e hook.

---
