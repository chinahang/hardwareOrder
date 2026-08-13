# AGENTS.md — hardwareOrder

## Stack
- **Frontend:** React 19, TypeScript, Vite 7, Tailwind CSS v3 (shadcn/ui new-york style), React Router v7
- **Backend:** Hono + tRPC v11 (monolith, same process)
- **Database:** SQLite via better-sqlite3 + Drizzle ORM
- **Dark theme only** — CSS variables in `src/index.css` are hardcoded dark values, no light mode
- **No i18n** — Chinese only
- **No auth** — placeholder only

## Commands
| Command | Action |
|---|---|
| `npm run dev` | Start Vite dev server (auto-proxies API via `@hono/vite-dev-server`) |
| `npm run build` | Vite build frontend → `dist/public/`, esbuild bundles API → `dist/boot.js` |
| `npm run start` | Production: `NODE_ENV=production node dist/boot.js` |
| `npm run check` | `tsc -b` (project references) — ⚠️ currently broken: `tsconfig.json` references `tsconfig.server.json` which doesn't exist |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm run test` | Vitest — only `api/**/*.test.ts` / `*.spec.ts` (node environment) |
| `npm run db:push` | Drizzle Kit — push schema to DB (bypasses migration files) |

## Key structure
- `src/` — Frontend (pages, components, hooks, providers, `lib/utils.ts` for shadcn `cn()`)
- `src/components/ui/` — shadcn/ui components (add via `npx shadcn@latest add <component>`)
- `api/` — Server (boot.ts entry, router.ts tRPC routes, queries/)
- `db/` — Drizzle schema (`schema.ts`), relations (`relations.ts`)
- `contracts/` — Shared types and error factories (`errors.ts` exports `Errors` object)
- `data/` — SQLite database + `images/` dir for product photos (auto-created on first run)

## Path aliases
`@/` → `src/`, `@contracts/` → `contracts/`, `@db/` → `db/`

Also registered as bare `db` → `./db/` in vite.config.ts (used in `connection.ts` imports).

## Important quirks
1. **Database auto-creates on first run.** `api/queries/connection.ts` has embedded DDL — no migration needed for a fresh start. DB at `./data/app.db` by default, overridable via `SQLITE_PATH` env.
2. **better-sqlite3 is a native module** — loaded via `createRequire` to avoid esbuild bundling it. The build banner (`esbuild api/boot.ts --banner:js=...`) injects `createRequire` for the production bundle.
3. **Frontend runs via Vite dev-server plugin** in dev (`@hono/vite-dev-server`). API routes are under `/api/trpc/*`.
4. **tRPC client uses `httpBatchLink`** with `superjson` transformer and `credentials: "include"`.
5. **Images served from `/images/:filename`** — files read from `data/images/` directory, 50MB body limit on API.
6. **`App.tsx` imports `react-router-dom`** but the installed package is `react-router` v7 (which re-exports the DOM bindings). Both work.
7. **`contracts/errors.ts`** provides typed error factory: `Errors.badRequest(msg)`, `.notFound(msg)`, etc. Returns `{ tag, status, message }` objects.
8. **API errors must use `TRPCError`, not plain objects.** `contracts/errors.ts` plain objects cause HTTP 500. Use `new TRPCError({ code: "NOT_FOUND", message })` directly in routes.
9. **Drizzle `findFirst()` needs `.sync()`** — it returns a query builder, not a result. Always chain `.sync()` (like `findMany` does).
10. **Drizzle `$defaultFn` only runs on read, not insert.** Set `createdAt`/`updatedAt` explicitly in insert mutations.

## API conventions

Full API docs: `docs/api.md`

### Calling tRPC endpoints

- **Queries** (read): `GET /api/trpc/{path}?input={"json":{...}}`
- **Mutations** (write): `POST /api/trpc/{path}` with body `{"json":{...}}`
- Wrap payload in `{"json": ...}` for superjson transformer.
- URL-encode the `input` query parameter.

### Error codes

| tRPC code | HTTP | Meaning |
|-----------|------|---------|
| `BAD_REQUEST` | 400 | Validation error, duplicate SKU |
| `NOT_FOUND` | 404 | Product/image doesn't exist |
| `INTERNAL_SERVER_ERROR` | 500 | Unexpected error |

### Product fields

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `name` | string | yes | — | 品名 |
| `sku` | string | yes | — | 货号 (unique) |
| `spec` | string | no | `""` | 规格 |
| `availablePieces` | number | no | `0` | 可用件数 |
| `quantityPerPiece` | number | no | `1` | 每件数量 |
| `costPrice` | number | no | `0` | 进价 |
| `retailPrice` | number | no | `0` | 售价 |
| `wholesalePrice` | number | no | `0` | 批发价 |
| `shelfLocation` | string | no | `""` | 货架位置 |

### Key endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `products.list` | GET | Search + pagination, returns products with images |
| `products.get` | GET | Single product by ID with images |
| `products.create` | POST | Create product (SKU must be unique) |
| `products.update` | POST | Update product (all fields required) |
| `products.delete` | POST | Delete product + cascade delete image files |
| `products.toggleCostPrice` | POST | Toggle showCostPrice boolean |
| `products.uploadImage` | POST | Upload image (base64), files stored in `data/images/` |
| `products.deleteImage` | POST | Delete single image + file |
