# AI CMS

A CMS where the content unit is an AI-written HTML/JS page, governed by a safety checker, versioned immutably, and served from a separate origin. See `ai-cms-reference/docs/` for full design docs.

## Quick start

```bash
cp .env.example .env
npm install --cache /tmp/npm-cache-ai-cms   # see note below
npm run dev
```

Then open `http://localhost:5173`.

> **npm cache note:** If `npm install` fails with `EACCES`, the npm cache has a root-owned directory on this machine. Use `--cache /tmp/npm-cache-ai-cms` as shown above.

## Dev commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts all three: main API (:3000), display stub (:3001), Vite UI (:5173) |
| `npm run doctor` | Checks Node version, .env, deps, env vars |
| `npm run db:up` | No-op at level 1 (SQLite only — no Docker needed) |
| `npm test` | Run tests with Vitest |

## Code walkthrough

The project has five logical layers.

---

### 1. Config & types — `src/core/`

**[src/core/types.ts](src/core/types.ts)** — shared data shapes used everywhere:
- `Page`, `PageType`, `Version` — core domain objects matching the SQL schema
- `Manifest` — what every AI-written page declares (props in, events out, capabilities needed)
- `User`, `Role` — auth identity (no DB table; identity comes from sign-in service)

**[src/core/config.ts](src/core/config.ts)** — loads `.env`, exports typed `config` object. One guard: throws at startup if `CMS_DEV_LOGIN=true` and `NODE_ENV=production`.

**[src/core/adapters/PageStore.ts](src/core/adapters/PageStore.ts)** / **[FileStore.ts](src/core/adapters/FileStore.ts)** — interfaces only. App code imports these, never a DB driver. Swapping SQLite → SQL Server = swap the implementation, nothing else changes.

---

### 2. Storage adapters — `src/adapters/`

**[src/adapters/sqlite/db.ts](src/adapters/sqlite/db.ts)** — singleton DB connection. First call creates `.data/` dir and opens the file with WAL mode + foreign keys on.

**[src/adapters/sqlite/migrations.ts](src/adapters/sqlite/migrations.ts)** — simple version-tracked runner. Creates `aicms_Migrations` table, checks which versions already applied, runs missing ones in a transaction. Only migration 1 exists now: creates all 5 tables (`aicms_PageTypes`, `aicms_Pages`, `aicms_Versions`, `aicms_Settings`, `aicms_ActivityLog`). Table names use `aicms_` prefix — SQLite has no schema concept, so this substitutes for `aicms.X` in SQL Server.

**[src/adapters/sqlite/SQLitePageStore.ts](src/adapters/sqlite/SQLitePageStore.ts)** — implements `PageStore`. All sync `better-sqlite3` calls wrapped in `Promise.resolve()` so callers use `await` consistently (matches future async adapters). JSON columns stored as strings, parsed on read. `listPages` joins to `PageTypes` to include `typeName`.

**[src/adapters/local/LocalFileStore.ts](src/adapters/local/LocalFileStore.ts)** — implements `FileStore` using the plain filesystem. Stores bundles by key (content hash later). No-op for Milestone 1 since no bundles exist yet.

---

### 3. Auth — `src/auth/devLogin.ts`

Two middlewares:
- `devLoginMiddleware()` — injects `req.user = { id, name, role: 'admin' }` on every request. Throws if called in production. Enabled by `CMS_DEV_LOGIN=true` in `.env`.
- `requireAuth()` — checks `req.user` exists, returns 401 if not. Used on every API route.

Also extends Express's `Request` type via `declare global` so `req.user` has the right shape throughout.

---

### 4. Apps — `src/apps/`

**[src/apps/main/routes/pages.ts](src/apps/main/routes/pages.ts)** — Express router with 3 routes behind `requireAuth()`:
- `GET /api/pages` — list all pages (with type name)
- `GET /api/pages/types` — list page types
- `GET /api/pages/:id` — single page

**[src/apps/main/server.ts](src/apps/main/server.ts)** — wires everything together in `main()`:
1. Applies dev login middleware if enabled
2. Opens SQLite, runs migrations
3. Seeds page types + sample pages on first run (empty DB only)
4. Mounts the pages router
5. Listens on port 3000

**[src/apps/display/server.ts](src/apps/display/server.ts)** — Milestone 1 stub. Port 3001. `/health` returns ok. `/bundle/:hash` returns 404 with a message. Separate origin from main — this is what enforces the safety wall (different port = different origin locally).

---

### 5. React UI — `src/ui/`

**[src/ui/main.tsx](src/ui/main.tsx)** — Vite entry point, mounts React root.

**[src/ui/App.tsx](src/ui/App.tsx)** — `BrowserRouter` with one route: `/pages` → `PagesList`. Root redirects there.

**[src/ui/pages/PagesList.tsx](src/ui/pages/PagesList.tsx)** — fetches `GET /api/pages` on mount, renders table. Vite dev server (`localhost:5173`) proxies `/api/*` to `localhost:3000`, so the fetch just works. Columns: title, slug, type, status badge (colour-coded draft/published/archived), last updated.

**[src/ui/App.css](src/ui/App.css)** — no component library. Plain CSS: topbar, card, table, coloured `.badge-*` classes.

---

### Glue files

| File | Purpose |
|---|---|
| [package.json](package.json) | `npm run dev` runs all 3 processes via `concurrently` |
| [vite.config.ts](vite.config.ts) | Vite on :5173, proxies `/api` → :3000 |
| [tsconfig.json](tsconfig.json) | Single config — `moduleResolution: Bundler` works for tsx and Vite |
| [scripts/doctor.ts](scripts/doctor.ts) | Checks Node version, .env, node_modules, env vars |
| [.env.example](.env.example) | Template — `CMS_DEV_LOGIN=true`, `CMS_FAKE_MODEL=true`, level 1 defaults |

---

## Project structure

```
ai-cms-reference/   design docs and reference material (read-only)
src/
  core/             types, config, PageStore + FileStore interfaces
  adapters/         sqlite/ (level 1), local/ file store (level 1)
  auth/             devLogin middleware
  apps/
    main/           Express :3000 — API
    display/        Express :3001 — bundle serving (stub)
  ui/               Vite + React admin UI
scripts/
  doctor.ts         dependency and env checker
.data/              SQLite DB and local files (gitignored, created on first run)
```

## Fidelity levels

| Level | DB | Files | Purpose |
|---|---|---|---|
| 1 (current) | SQLite | Local folder | Fast dev, no cloud |
| 2 | SQL Server (Docker) | Azurite | Prove real SQL dialect |
| 3 | Azure SQL | Blob Storage | Prove Bicep/azd |
| 4 | Work Azure | Same | Production |

## Milestones

1. **Done** — Both apps start; dev login; pages list screen
2. Create a page by hand, save a version, view on the display site
3. Fake model, then real Claude via AI connector (MCP)
4. Basic safety inspector rejecting a bad page; repair loop
5. Spec renderer for a chart/dashboard page with props in, events out
6. Level 2 (SQL Server + Azurite)
7. Pure-function sandbox (QuickJS/WASM) tier
8. Bicep/azd, `bootstrap`, `doctor`; level 3 practice deploy
9. Settings UI over the config schema; approvals queue
10. Iframe tier with typed message bridge
