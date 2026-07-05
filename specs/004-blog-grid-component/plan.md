# Implementation Plan: Componente de grade de blog por categoria com scroll infinito

**Branch**: `main` | **Date**: 2026-06-30 | **Spec**: [spec.md](./spec.md)  
**Feature ID**: `004`  
**Input**: Feature specification from `specs/004-blog-grid-component/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path ✅
2. Fill Technical Context ✅
3. Constitution Check ✅
4. Phase 0 → research.md ✅
5. Phase 1 → contracts, data-model.md, quickstart.md ✅
6. Post-Design Constitution Check ✅
7. Phase 2 → Task generation approach documented ✅
8. STOP — Ready for /tasks command
```

## Summary

Criar componente reutilizável **`BlogCategoryGridSection`** para páginas públicas: grade **2 colunas** (&lt; `lg`) / **3 colunas** (`lg+`), filtrada por **categoria** (`todos`, `sem-categoria`, ou slug), com **primeiro lote SSR** (6 posts) e **scroll infinito** via `GET /api/blog/posts` para lotes seguintes. Migrar **home** e **projetos** de `BlogSection` para o novo componente.

Abordagem: função server `getPublishedPostsPage()` (keyset cursor) compartilhada entre loaders e Hono; hook `useBlogInfiniteScroll` com IntersectionObserver + retry 2× (1s, 2s); extrair `BlogPostCard` para DRY com grades existentes.

## Technical Context

**Project**: bizu-hub  
**Language/Version**: TypeScript 5.9, Node 22+  
**Primary Dependencies**: React Router v7 (SSR), Hono, Drizzle ORM 0.44, postgres.js, shadcn/ui, Tailwind v4, Zod  
**Storage**: Postgres externo (`DATABASE_URL`); sem migration nova  
**Testing**: Manual (`quickstart.md` 18 cenários) + `npm run typecheck` — sem vitest/jest no repo  
**Target Platform**: VPS Ubuntu, Docker/Portainer, processo único Node  
**Project Type**: Web monolith (SSR loaders + Hono `/api/*`)  
**Performance Goals**: Lotes de 6; sem fetch duplicado; keyset estável  
**Constraints**: UI pt-BR; SSR 1º lote obrigatório; sem busca na seção; sem CRUD  
**Scale/Scope**: ~4 posts seed hoje; API preparada para dezenas/centenas de posts

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Simplicity**:
- Projects: **1** (monolith `src/`)
- Using framework directly? **Yes** — Drizzle queries diretas, Hono route, React hooks
- Single data model? **Yes** — `BlogPostSummary` + `BlogPostsPage`; sem DTO paralelo
- Avoiding patterns? **Yes** — sem Repository; cursor encode/decode em helper pequeno

**Architecture**:
- Feature em `src/lib/content/`, `src/lib/blog/`, `src/components/blog/`, `src/api/app.ts`
- Reutiliza filtros de categoria de `search.server.ts` (extrair helper compartilhado se duplicação &gt; ~15 linhas)

**Testing (NON-NEGOTIABLE)**:
- Runner automatizado **ausente** → desvio documentado (research R9; paridade spec 002)
- Ordem implementação: contract types → server → API → hook → UI → loaders → quickstart
- Gates: typecheck + checklist manual G1–G18

**Observability**:
- Erros API retornam `{ error }` JSON 500; hook expõe estado `error` na UI
- Sem logging estruturado novo (volume baixo)

**Gate**: **PASS** com desvio documentado (validação manual)

## Project Structure

### Documentation (this feature)
```
specs/004-blog-grid-component/
├── plan.md              # This file
├── research.md          # Phase 0 ✅
├── data-model.md        # Phase 1 ✅
├── quickstart.md        # Phase 1 ✅
├── contracts/           # Phase 1 ✅
│   ├── README.md
│   ├── api-blog-posts.ts
│   └── loader-shapes.ts
└── tasks.md             # Phase 2 — /tasks command
```

### Source Code (touch map)
```
src/lib/content/blog-pagination-constants.ts     # NEW — BLOG_PAGE_SIZE, retry delays
src/lib/content/blog-cursor.ts                   # NEW — encode/decode keyset cursor
src/lib/content/blog-category-filter.server.ts   # NEW (optional) — shared EXISTS/notExists
src/lib/content/posts.server.ts                  # getPublishedPostsPage()
src/lib/content/types.ts                         # BlogPostsPage, BlogPostsPageParams
src/lib/schemas/blog-posts-page.ts               # NEW — Zod (mirror contracts)
src/api/app.ts                                   # GET /api/blog/posts
src/lib/blog/use-blog-infinite-scroll.ts         # NEW — infinite scroll + retry
src/components/blog/blog-post-card.tsx           # NEW — shared card
src/components/blog/blog-category-grid.tsx       # NEW — 2/3 col grid
src/components/blog/blog-category-grid-section.tsx  # NEW — section + sentinel
src/routes/home.tsx                              # loader blogSection
src/routes/projects.tsx                          # loader blogSection
src/pages/home-page.tsx                          # BlogCategoryGridSection
src/pages/projects-page.tsx                      # BlogCategoryGridSection
src/components/landing/blog-section.tsx          # REMOVE or thin re-export → deprecate
.context/onboarding/AI_CONTEXT.md              # doc update (se aplicável)
.context/spec/TECHNICAL_SPEC_COMPACT.md           # doc update (se aplicável)
```

**Structure Decision**: Web monolith — Option 2; frontend e API no mesmo `src/`.

## Phase 0: Outline & Research

**Output**: [research.md](./research.md) — 10 decisões (cursor, API, server DRY, componentes, observer, retry, SSR loaders, empty state, testes, constantes).

**NEEDS CLARIFICATION**: Nenhum (resolvidos em `/clarify`).

## Phase 1: Design & Contracts

**Output**:
- [data-model.md](./data-model.md) — tipos, cursor keyset, RB-101..108, fluxo
- [contracts/api-blog-posts.ts](./contracts/api-blog-posts.ts) — query/response Zod shapes
- [contracts/loader-shapes.ts](./contracts/loader-shapes.ts) — home/projetos loader
- [quickstart.md](./quickstart.md) — 18 cenários G1–G18

**Agent context**: `specifyx run update-agent-context claude` — **falhou** (regex escape no script); atualização manual de `.context/` na fase de implementação se necessário.

## Phase 2: Task Planning Approach

*Executado pelo comando `/tasks` — não gera tasks.md aqui.*

**Task Generation Strategy**:
1. Constantes + cursor helper + tipos (`blog-pagination-constants`, `blog-cursor`, `types.ts`)
2. Zod schema `blog-posts-page.ts` (espelha contract)
3. `getPublishedPostsPage()` em `posts.server.ts` + teste manual via curl
4. Rota Hono `GET /api/blog/posts`
5. `BlogPostCard` (extrair de `BlogPostGrid`)
6. `BlogCategoryGrid` (layout 2/3 cols)
7. `useBlogInfiniteScroll` (observer, fetch, retry, dedup)
8. `BlogCategoryGridSection` (header, empty, loading, error, sentinel)
9. Loaders + páginas home/projetos
10. Remover/deprecar `BlogSection`
11. (Opcional) Refatorar `BlogPostGrid` para usar `BlogPostCard`
12. Docs contexto + `typecheck` + quickstart

**Ordering**: Server/API antes de hook/UI; componentes antes de rotas  
**Parallel [P]**: `BlogPostCard` + constants após types; docs após implementação  
**Estimated tasks**: ~20–24

## Phase 3+: Future Implementation

**Phase 3**: `/tasks --spec-id 004`  
**Phase 4**: Implementar tasks.md  
**Phase 5**: quickstart.md G1–G18 + typecheck

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| TDD automatizado ausente (constitution §III) | Repo sem test runner | Adicionar vitest infla escopo; spec 002 usou quickstart manual |
| Novo endpoint API (além de loaders SSR) | Scroll infinito exige fetch incremental | Só SSR não atende FR-006 para lotes 2+ |
| `update-agent-context` falhou | Bug no script SpecifyX | Não bloqueia implementação |

## Progress Tracking

**Phase Status**:
- [x] Phase 0: Research complete (/plan command)
- [x] Phase 1: Design complete (/plan command)
- [x] Phase 2: Task planning complete (/plan command — describe approach only)
- [x] Phase 3: Tasks generated (/tasks command)
- [x] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS
- [x] Post-Design Constitution Check: PASS
- [x] All NEEDS CLARIFICATION resolved
- [x] Complexity deviations documented

---
*Based on Constitution v1.0.0 — See `.specify/memory/constitution.md`*
