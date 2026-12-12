# Data model (schema `aicms`)

The database holds records about pages. Page files live in Blob Storage (FileStore), keyed by
content hash. People are not a table: the sign-in service owns identity; the CMS stores an ID
next to each action. Versions are never edited; a change adds a row.

SQLite (local level 1) has no schemas; the adapter maps `aicms.Pages` to `aicms_Pages`.

## Start with 5 tables
| Table | Holds | One row is |
|---|---|---|
| Pages | title, slug, type, draft/published/archived, owner, current version | one page |
| Versions | author (person/AI), storage key, content hash, manifest, renderer, checker result, parent | one version of one page |
| PageTypes | name, skill reference, default renderer, default config | one kind of page |
| Settings | scope (global/type/page), key, JSON value, who/when | one setting |
| ActivityLog | actor, action, target, detail, time | one event |

Minimum first working version can start with Pages, Versions, PageTypes.

## Add as features turn on
| Table | When | Holds |
|---|---|---|
| Libraries | pages can use shared libraries | name, version, sha256, file, status |
| CheckReports | full checker history wanted | per-run results and retries (else JSON on Versions) |
| PermissionRequests | pages ask for extra capabilities | request, approver, time |
| PageData | pages remember things | key/value per page |
| AccessKeys | tools/Claude connect on their own | client, allowed actions |
| Sharing | per-person/group sharing | who can see/edit which page |
| Comments | reviewer notes | text and anchor |

## Conventions
- GUID primary keys; UTC timestamps; JSON stored as NVARCHAR(MAX) with ISJSON checks.
- Settings are named entries so new settings need no new columns.
- Keep migration history in the `aicms` schema. Set `aicms` as the app identity's default schema
  or always qualify names; pick one and be consistent.
- Create the schema in the first migration (needs a login allowed to do so).
- Draft DDL: `schema/aicms.sql`.
