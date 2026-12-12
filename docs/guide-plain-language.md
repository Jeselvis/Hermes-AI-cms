# Plain language guide to the AI CMS

This guide explains what the system does and how it works, without assuming any technical background.

---

## What is this?

It is a content management system — a tool for creating and publishing web content. What makes it different from a normal CMS is that **an AI writes the actual content**, and a **safety inspector** checks everything before it goes live.

You tell the AI what you want. It writes it. A checker approves it. A person reviews it. It goes on your website.

---

## The pieces, in plain language

### Pages

A **page** is one piece of content — a dashboard, a landing page, an interactive tool. Think of it as a self-contained thing that lives on your website.

A page knows:
- What information it needs to work (its **inputs**, called props)
- What it can tell the rest of the site when something happens (its **outputs**, called events)
- What special permissions it needs, like internet access (its **capabilities**)

### Content blocks

A **content block** is a small chunk of content that lives inside a page. If a page is a room, a content block is a piece of furniture in that room.

For example, a "Product Detail" page might have:
- A **hero block** — the big headline at the top
- A **specs block** — the list of features
- A **call-to-action block** — the button at the bottom

Each block can be edited and updated independently. Changing the button copy does not touch the headline. Each block has its own history, its own safety check, and its own publish step.

### The AI

The AI (Claude) **writes the content**. You describe what you want — the type of page, the goal, the information it should show — and the AI produces it.

The AI also **edits content** when you ask for changes. Rather than rewriting everything, it makes precise find-and-replace patches and produces a new version.

### Styling

The AI writes content including its own visual design — layout, colours, fonts. It is briefed on your brand (a note in its instructions saying something like "use these colours, prefer this font") but it is not constrained to a strict design system. Different pages may look slightly different from each other. That is a deliberate tradeoff: it avoids the need for a centralised design governance process, and gives teams more freedom to get the look they want.

If you want a different style, ask the AI. If you want to tweak a small piece of text, use the built-in editor.

### The safety inspector (the checker)

Every piece of content — every page and every block — goes through the safety inspector before it can be published. The inspector is not a person; it is an automated system.

It checks **safety**, not style:

1. **No unauthorised network calls** — content cannot silently send data to external services
2. **No dangerous code patterns** — things that could read other parts of your page or hijack the browser
3. **No loading from external sources at view time** — all libraries used must be pre-approved and stored locally
4. **Does it run without errors?** — executed in a contained environment to verify

The inspector does **not** check colours, fonts, layout, or visual consistency. That is handled through the AI's briefing, not through rejection.

If the inspector finds a problem, it sends a detailed report back to the author AI, which fixes the issue and resubmits. This can happen up to three times before a human needs to step in.

Only content that passes the inspector can be published.

### Versions

Every time content is edited, a **new version** is created. The old version is kept forever and never changed. This means:

- You can always go back to any previous version
- You can see exactly what changed and when
- Nothing is ever accidentally lost

A version can be in one of these states:

| State | Meaning |
|---|---|
| Pending | Waiting for the safety inspector |
| Passed | Inspector approved it |
| Failed | Inspector rejected it — a report explains why |
| Imported | Brought in from another system, not yet inspected |

### The control room (admin UI)

This is the web interface you use to manage everything — see your pages, request new content from the AI, review what the inspector found, and publish approved content.

### The display site

Your website does not serve content directly from the control room. Content is served from a **separate display site** — a second application that only serves approved, signed content.

This separation is a safety wall. Even if someone found a clever way to inject bad content, the display site would reject it because it was not signed by the inspector.

---

## How content gets made: step by step

### Option 1: You ask the AI

1. You open the control room and choose a page type (e.g. "dashboard")
2. You describe what you want: "A revenue dashboard showing sales by region"
3. The AI writes it
4. The safety inspector checks it
5. If the inspector finds problems, the AI fixes them and resubmits (up to three times)
6. The inspector approves it
7. You review the result and publish it
8. It appears on your website

### Option 2: You write it yourself

1. You create a new page or block in the control room
2. You write or paste the content directly
3. You submit it to the safety inspector
4. The inspector checks it
5. You review the result and publish it

### Option 3: You import from an existing system

1. The migration tool copies content from your current CMS
2. Each piece arrives with status "imported" — not yet inspected
3. The control room flags these for review
4. You can either publish as-is after a manual check, or ask the AI to rewrite it properly

---

## Roles

| Role | What they can do |
|---|---|
| Viewer | Read content only |
| Editor | Create and edit pages and blocks, request AI content |
| Publisher | Everything an Editor can do, plus publish and approve capability requests |
| Admin | Everything, plus manage settings, roles, and system configuration |

---

## The settings system

Settings control how the system behaves — which renderer tiers are allowed, how strict the inspector is, which capabilities pages can request, and so on.

Settings work in layers:

```
Global defaults
  └── Page type settings  (e.g. "dashboard" pages have these rules)
        └── Individual page settings  (this specific page has these rules)
```

Each layer can make rules **stricter** than the layer above. Making rules **looser** requires approval from a Publisher or Admin. This prevents an individual page from quietly granting itself more permissions than policy allows.

---

## Common questions

**Can the AI make mistakes?**
Yes. The safety inspector catches technical problems. A human reviewer catches everything else — wrong information, tone, accuracy. The AI is a writer, not a fact-checker.

**What if the inspector keeps rejecting content?**
After three failed attempts, the repair loop stops and a human is notified. The checker report shows exactly what failed and why.

**Can I edit AI-written content by hand?**
Yes. Any version can be edited, whether it was written by a person or the AI. Editing always creates a new version.

**What happens to old versions?**
They are kept permanently and never deleted. You can view them, compare them, and restore any of them by making it the current version.

**Is content public by default?**
No. Everything is private until a Publisher explicitly publishes it. Even published content is only visible where you embed it in your website.

**What is a "capability"?**
A capability is a permission a piece of content is asking for — for example, permission to make network requests to a specific URL, or to store data. By default, content gets no capabilities. Requesting one requires approval from a Publisher or Admin, and the approval is recorded on that version permanently.

---

## Glossary

| Term | Plain meaning |
|---|---|
| Page | A self-contained piece of web content |
| Content block | A small chunk of content that lives inside a page (e.g. a headline, a button) |
| Slot key | The name for where a block sits on its page (e.g. `hero`, `cta`) |
| Manifest | A declaration of what a page or block needs and produces |
| Props | Information passed into a page or block from the website |
| Events | Information a page or block sends back to the website |
| Capability | A special permission (e.g. network access) |
| Version | One saved state of a page or block — never changed, kept forever |
| Checker | The automated safety inspector |
| Renderer | How a page or block is displayed: as a simple spec, in a sandbox, or in an isolated frame |
| Display site | The separate app that serves approved content to your website |
| Signing | A digital stamp the checker puts on approved content — the display site rejects anything without it |
| Dev login | A fake login used only during development — impossible to enable in production |
