# Decisions and open questions

## Decided (2026-11-13)
- Content unit is an AI-written page with a declared manifest (props in, events out, capabilities).
- Renderer tiers: spec → sandboxed pure function → iframe; the checker routes.
- Checker uses allowlists, pinning + hashing, signing; LLM reviewer is advisory only.
- Display site is a separate app/origin; no Front Door yet; revisit when Front Door arrives.
- Hosting on Azure App Service; one plan per app (matches current practice); new plan for the CMS.
- Own small Azure SQL database for the CMS (lightest option), tables under schema `aicms`.
  Default tier Basic/S0; serverless is an option.
- Blob Storage for bundles (content-hash keys); Key Vault for secrets; Application Insights for logs.
- Sign-in: Microsoft Entra to start, behind an auth interface.
- Deploy with Bicep + azd; "create or use existing" parameters; Bicep coexists with existing ARM templates.
- Develop in four fidelity levels, starting local with SQLite + folder.

## Deferred
- Company database API and Auth0 (JWT) integration: valuable but not ready; keep storage and auth
  behind adapters so these can be swapped in later. Questions to ask when ready: generic vs
  fixed endpoints; atomic version+pointer updates or ETag concurrency; per-user vs per-client
  authorization; filtering/pagination/history; tolerance for availability coupling.
- Front Door for the display site.
- Headless-browser dynamic checks (possible Container Apps job).
- Per-page data storage (PageData table) and per-person sharing.

## Open questions
- Output vocabulary for the spec renderer: which component set and chart spec format (Vega-Lite vs ECharts)?
- Do dashboards stay within standard chart types, or are bespoke visuals expected (affects iframe use)?
- Who edits: developers only, or non-technical editors needing visual tweak tools?
- Preferred table naming conventions at work (singular/plural, capitalization)?
- Which Azure resources already exist at work and should default to "use existing"?
- Outbound access to the model API from work Azure; Entra app registration and consent timeline.
- DNS/certificate ownership for the display hostname.
- Employment-agreement/IP check before building at home for work use.
