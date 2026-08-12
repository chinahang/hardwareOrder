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
