# Azure deployment ("drop-in" install)

Goal: one repo you point at a resource group, answer a few parameters, and get a working,
locked-down instance. No VMs to manage.

## Resource list (starting point)
| Piece | Service |
|---|---|
| Main app (API, admin UI, MCP endpoint, checker in worker threads) | App Service (Linux, Node) |
| Display site (signed bundles only) | Second small App Service |
| Metadata | Its own small Azure SQL Database, schema `aicms` |
| Bundles/files | Blob Storage, content-hash keys |
| Secrets (model key, signing key) | Key Vault via managed identity |
| Sign-in | Microsoft Entra (App Service Authentication) to start |
| Logs | Application Insights |

## App Service plans
A plan is the compute apps run on (billed per plan). The team uses one plan per app; do the same:
create a new plan for the CMS by default. Keep an `existingPlanId` parameter so a plan can be shared
later (same region and OS). The old "Shared" pricing tier is unrelated.

## Database
Create a new logical server and one small database. Metadata is tiny, so cheapest tiers suffice:
Basic/S0 (always on, predictable) or serverless with auto-pause (cheapest idle, slow first request
after a pause). Default to Basic/S0; make the tier a Bicep parameter. Use Entra-only auth with the
app's managed identity. One-time gotcha: the identity must exist as a database user
(`CREATE USER ... FROM EXTERNAL PROVIDER` + grants) run by someone with the Entra admin role on the
SQL server. `bootstrap` should do this under an admin identity; `doctor` must clearly flag when the
app identity cannot log in yet. Grant the app identity rights on schema `aicms` only.

## Display (sandbox) origin
No Front Door yet. Start with a second small App Service (or second hostname) serving only signed
bundles with CSP and other headers set in code, on a separate domain/hostname from the main app so
cookies/storage never cross. When Front Door arrives for micro-web-apps, the origin can move onto it;
the bundle store (content-hashed files in Blob) is the same in both cases.

## Bicep and existing ARM templates
Bicep compiles to ARM JSON. Deploy the CMS with Bicep into its own resource group; existing ARM
templates and pipelines are untouched. If pipelines require ARM, run `bicep build` to generate JSON.
The CMS only references shared things (Key Vault, VNet) by resource ID if chosen.

## Bring your own or create
| Resource | Parameter pattern |
|---|---|
| App Service plan | `existingPlanId` or create |
| Key Vault | `existingKeyVaultName` or create |
| Database | existing server/db, or create |
| Blob storage | existing account, or create |
| Networking | `subnetId`, `privateEndpoints` true/false |
| Naming/tags | `namePrefix`, `tags` object (policy compliance) |

## Repo layout
```
azure.yaml
infra/main.bicep, infra/modules/*, infra/main.parameters.json
config/cms.config.json, config/libraries.lock.json
src/ (API, MCP server, checker, admin UI, display site)
scripts/doctor, scripts/bootstrap
```

## Setup flow
1. `azd env new <name>` and set parameters.
2. `azd up` provisions and deploys.
3. `bootstrap`: migrations, seed types and library registry, grant first admin role to a named group,
   create the database user for the app identity.
4. `doctor`: database, Key Vault, blob container, display-site hostname and CSP headers, model API
   reachability, signing key present.

## Operational notes
- Keep the app stateless (no sessions/caches in process memory) so it can scale out.
- Request timeout is about 230 s: long checks return a job ID and finish in the background
  (worker threads first; queue + WebJob/Function if needed).
- Signing key lives in Key Vault; plan rotation (root of trust for the display site).
- Do not use SQLite on App Service (`/home` is a network share).

## Work-environment checks to make early
Outbound access to the model API (firewall/proxy allowlist); Entra app registration and possible
admin consent; DNS and certificate ownership for the display hostname; Azure Policy (tags, TLS,
no public blob, private endpoints); managed identity everywhere, no connection strings.
