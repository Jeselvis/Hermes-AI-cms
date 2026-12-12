# AI-generated HTML/JS CMS — reference pack

Reference material for building a CMS whose content is AI-written HTML/JS pages
("Claude with skills" style), governed by a checker, deployable to Azure App Service.

Status: design sketch (2026-11-13). Nothing here is implemented yet.

## How to use this with Claude Code
1. Unzip into an empty folder that will become the project repo (`git init` it).
2. Keep `CLAUDE.md` at the repo root. Claude Code reads it automatically.
3. Keep `docs/` for reference; update `docs/09-decisions-and-open-questions.md` as choices change.
4. Starter prompt:
   > Read CLAUDE.md and everything in docs/. Then build Milestone 1 from
   > docs/08-local-dev-and-milestones.md. Ask me before deviating from a decision
   > in docs/09. Do not add cloud dependencies in Milestone 1.

## Contents
| File | What it covers |
|---|---|
| `CLAUDE.md` | Project instructions and ground rules for Claude Code |
| `docs/01-overview-plain-language.md` | The big picture in non-technical language |
| `docs/02-architecture.md` | Components, data flow, the props/events contract |
| `docs/03-renderers-and-embedding.md` | Why not just iframes; the four renderer options |
| `docs/04-checker-pipeline.md` | Safety checker stages, allowlist idea, pinning/hashing |
| `docs/05-data-model.md` | Tables under the `aicms` schema (plain-language) |
| `docs/06-azure-deployment.md` | App Service, SQL, Blob, Key Vault, Bicep/azd, "drop-in" install |
| `docs/07-settings-and-config.md` | Settings UI layout and config-as-code |
| `docs/08-local-dev-and-milestones.md` | Four fidelity levels and build order |
| `docs/09-decisions-and-open-questions.md` | What is decided, deferred, and still open |
| `diagrams/architecture.mmd` | Mermaid versions of the diagrams |
| `schema/aicms.sql` | Draft T-SQL for the core tables |
| `config/cms.config.example.json` | Example policy config |
| `config/.env.example` | Example environment variables |
| `examples/` | Example manifest and a pure render function |
