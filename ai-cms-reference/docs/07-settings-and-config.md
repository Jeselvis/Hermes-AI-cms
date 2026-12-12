# Settings UI and configuration

## Principle: cascade
Global defaults → page type → page. Each level can override the one above; the UI always shows the
effective value and where it came from ("Global", "Type: dashboard", "Page override",
"Set by environment"). Lower levels may only tighten; loosening creates an approval request.

## Navigation
**Content**
- Types and skills: per type, skill folder, default renderer, allowed renderers, props/events schema
  template, required capabilities. Where new content kinds are added.
- Pages: list, per-page overrides, "effective settings" panel.

**Safety**
- Renderers and routing: enable/disable each renderer, routing rules, budgets (CPU ms, memory, size).
- Checker: strictness profile (strict/standard/custom); per-rule block/warn/off; LLM reviewer on/off
  (model and prompt reference); repair-loop retry cap; dynamic check on/off.
- Libraries: pinned registry (name, version, hash, status, usage count); add/upgrade flow recomputes
  hash and lists pages to re-check.
- Capabilities and approvals: default capabilities, outbound network allowlist, queue of pending
  grant requests with version and diff.

**Platform**
- Models and connectors: provider, key reference (Key Vault name, never the key), model per role
  (author, reviewer), spend limits.
- Hosting: display origin URL, CSP template, signing-key rotation, database/blob health.
- Access: roles (viewer, editor, publisher, admin), default sharing (private), client tokens.

**Audit**
- Activity: checker reports, rejected versions, approvals, setting changes (who/when).

## Patterns
- Show provenance tags on every value; environment-provided values render read-only.
- Preview impact before save ("affects 14 pages, 3 would now fail") with a re-check action.
- Profiles over toggles; per-rule table behind "customize".
- Settings as config-as-code: one versioned JSON/YAML document (`config/cms.config.json`), seeded at
  bootstrap, edited via UI, exportable/importable for dev → prod promotion. Changes are versioned
  and roll-back-able.
- Loosening controls live in a clearly marked area, require a reason, and need publisher/admin.
- The checker records the effective config snapshot on each version it approves.
