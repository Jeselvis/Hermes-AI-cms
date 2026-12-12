# Content blocks

A page can be made up of many small, independently managed pieces. Each piece is a **ContentBlock**.

## Why blocks exist

Some screens are built from many small chunks of content — a hero headline, a card body, a call-to-action — each of which may need to be edited, re-checked, and published independently. Treating the whole screen as one monolithic bundle makes those small edits expensive. A block gives each chunk its own version history, checker run, and publish flow, while keeping it owned by its parent page.

## Data model

```
Page  (1)
  └── ContentBlock  (many, one per slot)
        └── BlockVersion  (many, immutable)
```

| Table | Key columns |
|---|---|
| `aicms_ContentBlocks` | `PageId`, `SlotKey` (unique together), `Status`, `CurrentVersionId` |
| `aicms_BlockVersions` | `BlockId`, `VersionNumber`, `StorageKey`, `ContentHash`, `CheckStatus`, `Manifest` |

A `SlotKey` is a short identifier for where on the page this block lives: `hero`, `cta`, `body-intro`, `sidebar-cta`. It is unique within a page — one page cannot have two blocks with the same slot key.

## Block lifecycle

```
created (draft)
  → content written or AI-generated
  → checker pipeline runs → BlockVersion with CheckStatus = passed/failed
  → human reviews
  → published (CurrentVersionId updated)
  → edit → new BlockVersion → checker → re-publish
```

Same lifecycle as a Page version. Edits always produce a new `BlockVersion` — existing versions are never modified.

## CheckStatus values

| Status | Meaning |
|---|---|
| `pending` | Checker has not run yet |
| `passed` | Checker approved the bundle |
| `failed` | Checker rejected — diagnostics available in `CheckReport` |
| `imported` | Content imported from an external CMS, bypassed the checker. Flagged for human review before publish |

## API endpoints

| Method | Path | What |
|---|---|---|
| `GET` | `/api/pages/:pageId/blocks` | List all blocks for a page |
| `GET` | `/api/pages/:pageId/blocks/:blockId` | Get one block |
| `GET` | `/api/pages/:pageId/blocks/:blockId/versions` | Version history for a block |

## Manifest per block

Every block version declares a manifest, same shape as a page manifest:

```json
{
  "name": "product-hero",
  "type": "landing-page",
  "contractVersion": "1",
  "renderer": "spec",
  "props": { "headline": "string", "subline": "string" },
  "events": {},
  "capabilities": [],
  "libraries": []
}
```

The host passes props into the block; the block emits events back. For display-only blocks, `events` is empty.

## Renderer choice per block

The default renderer for all blocks is **`iframe`** — the LLM writes styled HTML/CSS/JS and the block runs in a sandboxed frame on a separate origin. This gives the LLM full control over visual design.

`spec` and `function` renderers remain available for structured/data-heavy output where the host app needs to render natively, but they are not the default path.

## Publishing a page with blocks

Publishing a page does **not** automatically publish its blocks. Each block is published independently. This lets editors update one block on a live page without touching the others.

A page is considered fully live when:
- `Page.Status = published`
- Each block the host app renders has `ContentBlock.Status = published` with a valid `CurrentVersionId`

## Assembling blocks in the host app

The host app fetches the blocks it needs by slot key:

```
GET /api/pages/product-detail/blocks
→ [ { slotKey: 'hero', currentVersionId: '...', status: 'published' },
    { slotKey: 'cta',  currentVersionId: '...', status: 'published' } ]
```

Then fetches each bundle from the display site by content hash and renders it in the appropriate slot. The host owns the layout; the CMS owns the block content.

## Relationship to the spec renderer

If blocks are display-only (no arbitrary JS), use `renderer: spec`. The spec renderer outputs a declarative JSON component tree. The host renders each node natively using its own component library. This is the preferred tier for most content blocks — no sandboxing overhead, props flow as normal React/framework props.

## Migration from an external CMS

Blocks imported from a legacy CMS use `CheckStatus = imported`. They appear in the admin UI with a flag indicating they have not been through the checker. A publisher must review and either:
- Accept as-is (mark reviewed, publish)
- Request an AI rewrite (goes through the full checker pipeline)

See `docs/setup.md` for the migration tool architecture.
