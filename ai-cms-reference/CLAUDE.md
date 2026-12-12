# CLAUDE.md — AI-generated HTML/JS CMS

## What we are building
A CMS where the unit of content is a page (HTML/JS or a declarative spec) written by an AI,
checked by a safety "checker", versioned immutably, and shown inside other web apps.
Deployable to Azure App Service from one repo ("drop-in" install at work). Read `docs/` first.

## Ground rules
- Follow decisions in `docs/09-decisions-and-open-questions.md`. Ask before changing one.
- Node + TypeScript. Keep it simple; no framework sprawl. Admin UI is a small React app.
- All storage goes through adapters (interfaces): `PageStore` (metadata) and `FileStore` (bundles).
  Implementations: SQLite + local folder (dev level 1), SQL Server + Azurite (level 2), Azure SQL + Blob (levels 3–4).
  Application code never imports a database driver or cloud SDK directly.
- Database tables live in schema `aicms` (local SQLite maps to prefix `aicms_`). See `docs/05-data-model.md`.
- Versions are immutable. Edits create a new version. Never update a version's files in place.
- Every generated page declares a manifest: props in, events out, capabilities needed (`examples/manifest.example.json`).
- Renderer tiers (see `docs/03`): spec renderer, sandboxed pure function, iframe. The checker picks the tier.
  Treat all generated code as untrusted, even our own model's output.
- The display (sandbox) site is a separate origin/app from the admin app. No shared cookies. Serve only checker-signed, content-hashed bundles with a strict CSP.
- Allowlist, not blocklist, for code checks. Pin and hash every library; host libraries ourselves; never load from a CDN at view time.
- No secrets in the repo. Config comes from environment variables / Key Vault references. Provide `.env.example`.
- Sign-in: Microsoft Entra to start (behind an auth interface so it can swap to Auth0 later). A "dev login" exists for local use only and must be impossible to enable in production.
- Model access goes through a provider adapter with a "fake model" mode returning canned pages for tests.
- Settings cascade: global → page type → page. Lower levels may only tighten; loosening creates an approval request.

## Conventions
- Plain-language UI text; sentence case; no jargon in admin screens.
- Small modules, tests for the checker (include adversarial cases), and for each adapter against the same contract test suite.
- Provide `npm run dev`, `npm run db:up` (docker compose), `npm test`, and a `doctor` script that verifies every dependency and prints a clear checklist.
- Infrastructure as Bicep modules under `infra/`, wired with `azd` (`azure.yaml`). Each resource supports "create new" or "use existing" parameters.

## Build order
See `docs/08-local-dev-and-milestones.md`. Start with Milestone 1 (local, no cloud).

## Out of scope for now
Company database API and Auth0 integration, Front Door, headless-browser dynamic checks, per-page data storage.
