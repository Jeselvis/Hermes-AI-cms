# Architecture

## Core idea
The content unit is a self-contained page the model writes, not a record of fields. The CMS
versions, validates, serves and lets people and models edit these pages. Each page type is
defined by a "skill" (instructions, templates, design tokens, validator) the model loads when it
creates that type.

## Components
- **Authoring surfaces**: Claude/agents (via MCP) and the admin UI.
- **MCP server** (same app): tools `list_types`, `create_from_type`, `read_file`, `edit_version`
  (find/replace patches), `publish_files`, `list_versions`. Publish returns the checker report as
  structured diagnostics so the model can repair and resubmit (retry cap).
- **CMS core**: type registry (skills), checker (validate + transform), signed immutable versions.
- **Renderers**: spec renderer, sandboxed pure function, iframe (docs/03).
- **Host app**: owns state; passes props down, receives events up.
- **Display (sandbox) origin**: separate app serving only signed, content-hashed bundles.

## Contract (the product, independent of renderer)
Every page declares a manifest:
- `props`: data the host passes in (e.g. `data`, `range`)
- `events`: what the page emits (e.g. `pointSelected`, `rangeChanged`)
- `capabilities`: what it needs (e.g. network allowlist, model calls) — default none
- `renderer`: requested tier; the checker may route to a stricter or more permissive one

The parent owns state. The page receives props and emits events. How it renders is a separate choice.

## Routing by the checker
| Checker result | Renderer |
|---|---|
| Passes strict subset | Spec renderer (native in host page) |
| Needs logic, passes dynamic checks | Sandboxed pure function |
| Needs arbitrary JS | Iframe on the separate display origin |
| Fails | Rejected with diagnostics |

## Edit flow
Edits are small find/replace patches against the current version, producing a new version that
re-enters the checker. Versions are immutable; rollback is choosing an earlier version.

## Serving and safety
- Separate origin; sandboxed iframe where used (`sandbox="allow-scripts"` without `allow-same-origin`).
- Strict CSP set by headers on the display site.
- Private by default; sharing is a separate human action.
- Capabilities are granted explicitly and recorded on the version.
