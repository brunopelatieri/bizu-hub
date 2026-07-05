# Data Model: Grade de blog com paginação por categoria

**Feature ID**: `004`  
**Date**: 2026-06-30

---

## Escopo de schema

**Sem novas tabelas Drizzle.** Reutiliza `posts`, `categories`, `post_categories` (spec 002).

Esta feature adiciona apenas **tipos de transporte** e **regras de paginação** na camada `src/lib/content/`.

---

## Tipos TypeScript

### `BlogPostSummary` (existente)

Já definido em `src/lib/content/types.ts` — usado em cards da grade.

### `BlogPostsPage` (novo)

```typescript
export type BlogPostsPage = {
  posts: BlogPostSummary[];
  nextCursor: string | null;
  hasMore: boolean;
};
```

| Campo | Tipo | Regras |
|-------|------|--------|
| `posts` | `BlogPostSummary[]` | 0..`limit` itens; ordenados `publishedAt` DESC |
| `nextCursor` | `string \| null` | `null` quando `hasMore === false` |
| `hasMore` | `boolean` | `true` se existir post após o último do lote |

### `BlogPostsPageParams` (novo — input server)

```typescript
export type BlogPostsPageParams = {
  categorySlug: string; // "todos" | "sem-categoria" | slug DB
  limit?: number;       // default BLOG_PAGE_SIZE (6)
  cursor?: string;      // opaco; omitir no 1º lote SSR
};
```

### Cursor opaco (interno)

Payload decodificado (não exposto na UI):

```typescript
type BlogPostsCursor = {
  publishedAt: string; // ISO do post âncora
  id: string;          // uuid do post âncora
};
```

Codificação: `base64url(JSON.stringify(cursor))`.

Query SQL: `WHERE (published_at, id) < (cursor.publishedAt, cursor.id)` em ordenação DESC (keyset).

### `BlogCategoryGridSectionProps` (UI)

```typescript
export type BlogCategoryGridSectionProps = {
  categorySlug: string;
  initialPage: BlogPostsPage;
  eyebrow?: string;
  title?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  variant?: "landing" | "default";
};
```

### Estado do hook `useBlogInfiniteScroll`

| Estado | Tipo | Descrição |
|--------|------|-----------|
| `posts` | `BlogPostSummary[]` | Acumulado (inicial SSR + lotes client) |
| `hasMore` | `boolean` | |
| `nextCursor` | `string \| null` | |
| `status` | `"idle" \| "loading" \| "error"` | |
| `retryCount` | `number` | Retries automáticos do lote atual (0..2) |

---

## Regras de negócio

| Regra | Descrição |
|-------|-----------|
| RB-101 | Apenas `posts.status = 'published'` entram na paginação |
| RB-102 | `categorySlug = todos` → sem filtro de categoria |
| RB-103 | `categorySlug = sem-categoria` → posts sem row em `post_categories` |
| RB-104 | Slug de categoria DB → `EXISTS` join em `post_categories` + `categories.slug` |
| RB-105 | Slug inexistente no DB → resultado vazio (mesma UX que categoria sem posts) |
| RB-106 | `limit` fixo em **6** na API pública (validar query; ignorar valores ≠ 6 em produção ou clamp) |
| RB-107 | Post em múltiplas categorias aparece na paginação de qualquer slug associado |
| RB-108 | Lotes client usam **mesmo** `categorySlug` da instância (não muda em runtime) |

---

## Diagrama de fluxo

```mermaid
sequenceDiagram
  participant R as Route loader SSR
  participant S as getPublishedPostsPage
  participant UI as BlogCategoryGridSection
  participant H as useBlogInfiniteScroll
  participant API as GET /api/blog/posts

  R->>S: categorySlug, limit=6
  S-->>R: BlogPostsPage (lote 1)
  R->>UI: initialPage
  UI->>H: hydrate posts, cursor, hasMore
  Note over UI,H: Visitante scrolla
  H->>API: category, cursor, limit=6
  API->>S: delegate
  S-->>API: BlogPostsPage
  API-->>H: JSON
  H->>UI: append posts
```

---

## Impacto em arquivos existentes

| Arquivo | Mudança |
|---------|---------|
| `src/lib/content/posts.server.ts` | `getPublishedPostsPage()` |
| `src/lib/content/blog-pagination-constants.ts` | NEW |
| `src/lib/schemas/blog-posts-page.ts` | NEW — Zod query schema |
| `src/api/app.ts` | rota `GET /api/blog/posts` |
| `src/lib/content/types.ts` | `BlogPostsPage`, params |
| `src/components/landing/blog-section.tsx` | deprecar / remover |
| `src/routes/home.tsx`, `projects.tsx` | loader retorna `BlogPostsPage` |

---
