# Checker pipeline

The checker is a CMS feature and a compiler: it narrows what code can do, and signs what passes.
It reduces risk; it is not a security boundary for arbitrary JS. Anything outside the strict subset
still relies on a runtime boundary (sandbox/iframe).

## Stages
1. **Schema validation (deterministic)**: manifest, props/events contract, chart specs.
2. **Static analysis (deterministic, allowlist)**
   - Permitted AST node types only. Ban computed access to globals, `Function`, `constructor`,
     `__proto__`, dynamic `import`, `with`. Blocklists are bypassable (`this['fe'+'tch']`).
   - Dependencies only from the pinned library registry.
   - Size and complexity limits.
3. **Transform**: wrap code in a function receiving only `props`, `emit`, approved helpers; replace
   direct browser APIs with injected capabilities; bundle pinned libraries; record a content hash.
4. **Dynamic check**: run in a sandbox with time/CPU budget; record attempted network calls, DOM
   writes outside root, console errors, accessibility violations, a screenshot. (Headless browser
   piece deferred; QuickJS run covers the pure-function tier first.)
5. **LLM reviewer agent**: separate context from the author, code supplied as data. Judges intent
   and policy (look-alike/phishing pages, misleading content, PII, match to request). Structured
   verdict. May add failures; can never override a deterministic failure. Not trusted for security
   (prompt-injection exposure).
6. **Human gate for grants**: capabilities beyond default (network allowlist, data storage,
   connectors) require explicit approval, recorded on the version.
7. **Signing**: the display site serves only bundles whose hash the checker signed. Any edit creates
   a new version and re-runs the pipeline.

## Repair loop
Publish returns diagnostics (rule, location, suggested fix). The author model patches with
`edit_version` and resubmits, with a retry cap.

## Pinning and hashing libraries
- **Pinning**: lock a library to one exact version (`chart-lib@4.2.1`), not a range or `latest`.
- **Hashing**: record a cryptographic fingerprint (SHA-256) of the file bytes and verify before use.
- Maintain a vetted registry (name, version, sha256, file). Authors request a library by name; the
  checker resolves it to our stored copy. We self-host; no third-party fetch at view time.
- Upgrades are deliberate: bump version, recompute hash, run tests, re-check affected pages.
- If an external file is ever unavoidable, use Subresource Integrity (`integrity="sha256-..."`).

## Weaknesses to plan for
Supply chain (pin/hash, upgrade via same pipeline); checker bugs (adversarial test suite, keep the
runtime boundary behind it); false rejects (log and widen the allowlist deliberately).
