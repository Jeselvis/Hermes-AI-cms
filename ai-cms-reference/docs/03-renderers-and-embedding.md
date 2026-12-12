# Renderers and embedding

## Why not simply use iframes everywhere
1. Layout: double scrollbars, tooltips/modals clipped at the frame edge, sizing sync needed.
2. State and events: an iframe only receives serialized messages (structured clone): no functions,
   no shared objects. A dashboard needing props pushed in and events pulled out requires a
   hand-built bridge with handshake logic.

Iframes remain the only browser-native isolation for arbitrary JS, so they stay as the last tier.

## Options (strongest governance first)
1. **Declarative spec**: the model emits a JSON component tree or chart spec (Vega-Lite / ECharts
   style); the host renders it with its own components. Props are normal re-renders; events come
   from the library's handlers mapped to declared events. No model-written DOM code.
2. **Sandboxed pure function**: the model writes `render(props, helpers) -> spec/tree`, run in an
   isolated engine (QuickJS compiled to WASM preferred; Web Worker weaker). No DOM, no network,
   no clock/randomness unless injected. Host validates output and renders natively. Deterministic,
   so cache by hash(bundle + props). Budgets: CPU (e.g. 50 ms interrupt), memory limit,
   size limit. Errors show last good render + error badge.
3. **Web component** with props and CustomEvents: natural interop, but model JS runs same-origin
   (can read the page, call APIs with the user's session). Shadow DOM is style encapsulation, not
   security. Only for trusted/pipeline-authored code. Tag-name registry is global (namespace names).
4. **Iframe** (sandbox, separate origin) for arbitrary JS. Group a whole dashboard in ONE iframe
   rather than one per chart. Mitigate pain: ResizeObserver height reporting, theme tokens passed
   as CSS variables, overlays rendered by the parent, typed MessageChannel bridge, transferables
   for large data.

## Other approaches considered
Static HTML sanitized into Shadow DOM (no interactivity), allowlisted web components, compile-and-lint
into the host (same-origin risk), server-side render to static snapshot, Worker-DOM (partial DOM),
ShadowRealm (not broadly shipped), Hardened JS/SES (less proven than a process boundary).

## Tier summary
| Renderer | Props/events | Arbitrary JS | Governance |
|---|---|---|---|
| Spec | Native | No | Schema validation |
| Pure-function sandbox | Native via contract | Logic only, no DOM | Runtime isolation + schema |
| Web component | Native | Yes | Lint and trust (weakest) |
| Iframe | Via bridge | Yes | Strongest isolation |

## Pure function example
See `examples/render-function.example.js` and `examples/manifest.example.json`.
