# AI CMS — User Flows

Five diagrams. Each covers one slice of the system. Annotations show what happens inside each layer.

---

## 1. View pages list (Milestone 1 — implemented)

```mermaid
flowchart TD
    A([Admin opens browser\nlocalhost:5173]) --> B

    subgraph Vite[:5173 — Vite dev server]
        B[Serves React SPA\nindex.html + main.tsx]
        C[Proxies /api/* →\nlocalhost:3000]
    end

    B --> D
    D -- GET /api/pages --> C
    C -- forwarded --> E

    subgraph MainApp[:3000 — Express main app]
        E[devLoginMiddleware\ninjects req.user = Dev User / admin]
        F[requireAuth\nchecks req.user exists]
        G[pagesRouter\nGET /api/pages]
        H[SQLitePageStore.listPages\nJOINs aicms_Pages + aicms_PageTypes]
        E --> F --> G --> H
    end

    subgraph Storage[Storage — .data/]
        I[(aicms.db\nSQLite)]
    end

    H -- SELECT p.*, pt.Name\nORDER BY UpdatedAt DESC --> I
    I -- rows --> H
    H -- Page[] --> G
    G -- JSON response --> C
    C -- JSON --> D

    subgraph UI[React UI]
        D[PagesList.tsx\nfetch /api/pages on mount]
        J[Renders table\ntitle · slug · type · status badge · updated]
    end

    D --> J
```

---

## 2. Create page manually (Milestone 2)

```mermaid
flowchart TD
    A([Admin fills\nCreate Page form]) --> B

    subgraph UI[React UI :5173]
        B[POST /api/pages\nslug · title · typeId · status=draft]
    end

    B --> C

    subgraph MainApp[:3000 — Express]
        C[requireAuth]
        D[pagesRouter POST /api/pages\nvalidates slug unique]
        E[SQLitePageStore.createPage\nINSERT into aicms_Pages\ncurrentVersionId = NULL]
        C --> D --> E
    end

    E --> F[(aicms.db)]
    F -- new Page row --> E
    E -- Page{} --> D
    D -- 201 JSON --> B
    B --> G

    subgraph UI2[React UI]
        G[Redirect to\nEdit Page screen]
        H[Admin writes/pastes\nHTML+JS content]
        I[POST /api/pages/:id/versions\ncontent bundle]
        G --> H --> I
    end

    I --> J

    subgraph MainApp2[:3000 — Express]
        J[Compute SHA-256\nof bundle bytes]
        K[FileStore.put\nkey = content hash]
        L[SQLitePageStore.createVersion\nStorageKey · ContentHash\nCheckStatus = pending]
        J --> K --> L
    end

    subgraph Storage[Storage — .data/]
        M[(aicms.db)]
        N[/files/\nabc123def...]
    end

    K --> N
    L --> M
    L -- Version{} --> I
    I --> O([Page saved\nas version 1])
```

---

## 3. AI page generation + repair loop (Milestone 3–4)

```mermaid
flowchart TD
    A([Admin requests page\nfrom Claude in admin UI]) --> B

    subgraph UI[React UI :5173]
        B[POST /api/ai/generate\ntype · instructions]
    end

    B --> C

    subgraph MainApp[:3000 — Express + MCP server]
        C[AI Connector\nloads PageType skill\ninstructions + brand note + examples]
        D[Model adapter\nfake model: returns canned page\nreal model: Anthropic API]
        E[Claude writes styled HTML/CSS/JS\n+ manifest JSON\nskill prompt guides look + feel]
        F[MCP tool: publish_files\nsubmits bundle to checker]
        C --> D --> E --> F
    end

    subgraph Checker[Checker pipeline — SECURITY ONLY]
        G[1. Schema validation\nmanifest shape · props/events contract]
        H[2. Static analysis — security rules\nno eval/Function/__proto__\nno dynamic import\nno external network calls\npinned libraries only]
        I[3. Transform\nwrap · bundle pinned libs · record content hash]
        J[4. Dynamic check\nrun in sandbox · verify no runtime errors\nno unauthorised network calls]
        K[5. LLM reviewer\nadvisory · judges intent + policy\nNOT style or design]
        L{Pass?}
        G --> H --> I --> J --> K --> L
    end

    F --> G

    L -- yes --> M
    L -- no: diagnostics --> N

    subgraph Repair[Repair loop — max 3 retries]
        N[Return structured diagnostics\nrule · location · suggested fix]
        O[Claude patches via\nMCP edit_version tool\nfind/replace diffs]
        N --> O
        O --> G
    end

    M --> P

    subgraph Sign[Sign + store]
        P[Checker signs bundle\nHMAC of content hash]
        Q[FileStore.put\nkey = content hash]
        R[createVersion\nCheckStatus = passed\nCheckerReport stored]
        P --> Q --> R
    end

    R --> S([Version ready\nfor human review])
    S --> T([Admin reviews\nand publishes])
```

---

## 4. Publish + display page (Milestone 2+)

```mermaid
flowchart TD
    A([Admin clicks Publish]) --> B

    subgraph MainApp[:3000]
        B[PUT /api/pages/:id/status\nstatus = published]
        C[updatePageStatus\naicms_Pages.Status = published]
        D[updatePageCurrentVersion\naicms_Pages.CurrentVersionId = versionId]
        B --> C --> D
    end

    D --> E[(aicms.db)]

    subgraph HostApp[Host web app — external]
        F[Page includes\n<iframe src='display:3001/bundle/hash'>]
        G[OR: script tag requesting\nthe bundle via postMessage bridge]
    end

    F --> H

    subgraph DisplayApp[:3001 — separate origin]
        H[GET /bundle/:hash\nVerify checker signature\nReject if hash mismatch]
        I[Serve bundle\nContent-Type: application/javascript\nStrict CSP headers:\ndefault-src none\nscript-src self]
        H --> I
    end

    I --> J

    subgraph Sandbox[Browser sandbox]
        J[iframe sandbox='allow-scripts'\nNO allow-same-origin\nCannot read parent DOM\nCannot access cookies/storage]
        K[Page receives props\nvia postMessage bridge]
        L[Page emits events\nup to host via postMessage]
        J --> K --> L
    end

    L --> F
```

---

## 5. Settings + capability approval (Milestone 9)

```mermaid
flowchart TD
    A([Page manifest declares\ncapability: network]) --> B

    subgraph Checker[Checker pipeline]
        B[Capability check\nIs network in default allowlist?]
        C{Allowed\nby default?}
        B --> C
    end

    C -- yes --> D[Include capability\nin signed bundle]
    C -- no --> E

    subgraph Approval[Approval flow]
        E[Create PermissionRequest row\nactor · capability · page · version]
        F[Notify admin\nApproval required]
        G{Admin\ndecision}
        E --> F --> G
    end

    G -- approved --> H
    G -- rejected --> I[Return diagnostics\nto author model\ncapability denied]

    subgraph Settings[Settings cascade]
        H[Record grant on Version\nConfigSnapshot updated]
        J[Settings: global → type → page\nLower levels can only tighten\nLoosening creates new approval request]
        H --> J
    end

    J --> K[Re-run checker\nwith granted capability\nSign new bundle]
    K --> D
    D --> L([Bundle served\nwith capability active])
```

---

## System boundary summary

```mermaid
flowchart LR
    subgraph Browser
        UI[Admin UI\n:5173 dev\n:3000 prod]
        Host[Host web app\nexternal]
    end

    subgraph MainApp[Main App :3000]
        API[REST API]
        MCP[MCP server\nfor Claude]
        Checker[Checker]
        Auth[Auth middleware\nEntra / dev login]
    end

    subgraph DisplayApp[Display App :3001]
        Serve[Bundle server\nsigned + hashed\nstrict CSP]
    end

    subgraph Storage
        DB[(SQLite / SQL Server\naicms schema)]
        Files[/FileStore\nBlob / local folder/]
        KV[Key Vault\nsecrets]
    end

    subgraph External
        Claude[Claude API\nAnthropic]
        Entra[Microsoft Entra\nidentity]
    end

    UI --> API
    API --> Auth
    API --> DB
    API --> Files
    MCP --> Claude
    MCP --> Checker
    Checker --> Files
    Host --> Serve
    Serve --> Files
    Auth --> Entra
    API --> KV
```
