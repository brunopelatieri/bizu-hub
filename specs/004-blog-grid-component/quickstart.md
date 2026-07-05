# Quickstart: Validar grade de blog com scroll infinito (Spec 004)

**Pré-requisitos**: Postgres local, migrations spec 002 aplicadas, seeds (`npm run db:seed:full`).

---

## 1. Ambiente

```bash
docker compose up -d postgres
npm run db:migrate:prod
npm run db:seed:full
npm run dev
```

---

## 2. API direta (opcional)

```bash
# Primeiro lote — todos
curl "http://localhost:5173/api/blog/posts?category=todos&limit=6"

# Por categoria
curl "http://localhost:5173/api/blog/posts?category=produtividade&limit=6"

# Próximo lote (substituir CURSOR pelo nextCursor da resposta anterior)
curl "http://localhost:5173/api/blog/posts?category=todos&limit=6&cursor=CURSOR"
```

Esperado: JSON com `posts` (≤6), `hasMore`, `nextCursor`.

---

## 3. Checklist manual

### Layout
- [ ] **G1** Viewport &lt; 1024px: grade com **2 colunas** (`/`, `/projetos`)
- [ ] **G2** Viewport ≥ 1024px: grade com **3 colunas**
- [ ] **G3** Card: capa/placeholder, badges, readTime, título, excerpt, data; link para `/blog/:slug`

### SSR
- [ ] **G4** View source em `/` — HTML contém títulos do primeiro lote de posts
- [ ] **G5** View source em `/projetos` — idem
- [ ] **G6** JS desabilitado — primeiro lote ainda visível; sem erro de página

### Categoria
- [ ] **G7** Seção `todos` lista posts de qualquer categoria
- [ ] **G8** Instância com `category=produtividade` (testar via prop/dev) — só posts dessa categoria
- [ ] **G9** Categoria sem posts ou slug inválido — "Nenhum post nesta categoria." (`role="status"`)

### Scroll infinito
- [ ] **G10** Com &gt;6 posts no banco, rolar até o fim carrega 2º lote (Network: `GET /api/blog/posts?...&cursor=`)
- [ ] **G11** Spinner/status "Carregando…" durante fetch (`role="status"`)
- [ ] **G12** Após último post, **sem** novas requisições ao rolar
- [ ] **G13** Scroll rápido — sem requisições duplicadas paralelas para o mesmo cursor

### Erro e retry
- [ ] **G14** Simular offline após 1º lote — até 2 retries automáticos (observar delays ~1s e ~2s)
- [ ] **G15** Após falha definitiva — mensagem pt-BR + botão "Tentar novamente" recupera lote sem perder cards já visíveis

### Regressão
- [ ] **G16** `/blog` continua funcionando (filtro + busca)
- [ ] **G17** `BlogSection` removido ou deprecated; home/projetos usam novo componente
- [ ] **G18** Link "Ver todos os posts" (se presente) aponta para `/blog`

---

## 4. Typecheck

```bash
npm run typecheck
```

---

## 5. Produção (quando aplicável)

Deploy não exige migration nova. Após deploy, smoke test em `/` e `/projetos` + um fetch manual à API.
