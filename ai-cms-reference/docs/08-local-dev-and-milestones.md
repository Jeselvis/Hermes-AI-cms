# Local development and milestones

## Four fidelity levels (same code, different adapters/settings)
| Level | Where | Database | Files | Purpose |
|---|---|---|---|---|
| 1 | Laptop, no Docker | SQLite file | Local folder | Fast building, screen design |
| 2 | Laptop + Docker | SQL Server developer container | Azurite | Prove real SQL dialect, `aicms` schema, JSON checks |
| 3 | Personal/free Azure subscription | Small Azure SQL | Blob Storage | Prove Bicep/azd, permissions, doctor |
| 4 | Work Azure | Same as 3 | Same as 3 | The real thing |

## Level 1 setup
- One Node/TypeScript project starting both apps: main app on one port, display site on another
  (different ports are different origins, so the safety wall is real locally).
- Dev login switch (local only) faking a signed-in user with a chosen role.
- Claude via your own API key in a local `.env` (never committed); a "fake model" mode returns
  canned pages so everything is testable without spend.
- `.env.example` lists every variable with safe local defaults.

## Level 2
`docker-compose.yml` starts SQL Server (developer edition) and Azurite. One command up/down.
(Azure SQL Edge is retired; use the SQL Server image.)

## Portability
- One Git repo, no secrets; env vars locally, Key Vault in Azure.
- Scripts: `npm run dev`, `npm run db:up`, `azd up`; README with exact steps.
- Pin tool versions (Node version file, lockfile).
- Check early at work: Docker may not be allowed; outbound access to the model API may need approval.
  Level 1 needs neither.
- Non-technical: building at home something intended for work can raise IP ownership questions under
  an employment agreement; check with the employer before investing heavily.

## Milestones
1. Both apps start; dev login; Pages list screen. (Local only, no cloud.)
2. Create a page by hand, save a version, view it on the display site.
3. Add fake model, then real Claude through the AI connector (MCP).
4. Basic safety inspector rejecting one obviously bad page; repair loop returning diagnostics.
5. Spec renderer for a chart/dashboard page with props in, events out.
6. Level 2 (SQL Server + Azurite) with the same adapter contract tests.
7. Pure-function sandbox (QuickJS/WASM) tier.
8. Bicep/azd, `bootstrap`, `doctor`; level 3 practice deploy.
9. Settings UI over the config schema; approvals queue.
10. Iframe tier with typed message bridge, for arbitrary-JS pages.
