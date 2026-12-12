# WebMCP: what it is, where Chrome stands, and how it fits Carlos

**Status: research, 2026-12-12.** Nothing in the product uses WebMCP yet. This is the state of the
standard, what was verified on carlOS's own Chromium, and a proposal for how Carlos (`docs/ai.md`)
would use it, written to be handed to whoever builds it.

## Summary

- WebMCP lets a web page register **tools** (a name, a description, a JSON schema, an `execute`
  function) that an agent can call instead of driving the page's UI.
- It is a **draft** of the W3C Web Machine Learning Community Group, in a Chrome origin trial, not
  shipped by default anywhere. The API is about to change shape (see "The API is moving").
- **It works in carlOS's Chromium today** (Alpine's 158.0.8127.107, the version
  `packaging/apk/carlos/APKBUILD` requires) behind `--enable-features=WebMCP`, **inside a
  `<controlledframe>` of the shell's IWA**, and the backend can list and call a frame's tools over
  the CDP session it already holds for that frame. Measured in `shell/test/spike-webmcp.md`.
- That fits Carlos's design: the model only calls tools and the phone holds the rules. WebMCP can
  be how apps offer their actions (the planned `actions` block, `docs/ai.md`) and how a website in
  the Browser becomes usable without reading its accessibility tree.

## The standard, as of December 2026

Sources were read on 2026-12-11; the spec draft is dated 2026-12-10. Claims marked *verified* were
checked on the laptop's Chromium 158; the rest come from the sources named.

### The page's side

```js
const controller = new AbortController();
await document.modelContext.registerTool({
  name: "add_task",                 // 1-128 chars: A-Z a-z 0-9 _ - .
  title: "Add a task",
  description: "Add a task to the person's list",
  inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
  outputSchema: { type: "object", properties: { id: { type: "string" } } },
  annotations: { readOnlyHint: false, consequentialHint: false, untrustedContentHint: false },
  async execute({ text }, { signal }) { return { id: await addTask(text, { signal }) }; },
}, { signal: controller.signal });
controller.abort();                  // unregisters
```

- The entry point is **`document.modelContext`** (*verified*: `navigator.modelContext` and
  `window.toolManager` are undefined in 158). Secure contexts only.
- `ModelContext` also has `getTools()`, `executeTool(tool, input)` (answers a JSON string),
  `waitForToolsUntil(promise)` and the events `toolchange`, `toolactivated`, `toolcancel`.
- Removed, so older tutorials are wrong: `navigator.modelContext` (gone in Chrome 152),
  `provideContext`/`clearContext`, `unregisterTool` (use the `AbortSignal`), and
  `requestUserInteraction` (removed 2026-06-11; there is no way for a tool to ask the person in the
  middle of a call; asking is the agent's job, from the annotations).
- A **declarative form API** (`<form toolname tooldescription toolautosubmit>`, `toolparamdescription`
  on fields, `SubmitEvent.agentInvoked` and `respondWith`) is in Chrome's trial but was taken out of
  the spec on 2026-10-08. Not to be relied on.

Spec: https://webmachinelearning.github.io/webmcp/ . Chrome's docs:
https://developer.chrome.com/docs/ai/webmcp and its change log
https://developer.chrome.com/docs/ai/webmcp/updates .

### Chrome's status

| | |
|---|---|
| Flag | `--enable-features=WebMCP` (`chrome://flags/#enable-webmcp-testing`); Blink features `WebMCP`, `DeclarativeWebMCP`, `WebMCPTesting`, `WebMCPContinuations`, `WebMCPv2` |
| Origin trial | from Chrome 149, extended through 162 (ends 2027-03-30); an extension to 166 requested 2026-12-11 |
| Shipped by default | no |
| Edge | its own origin trial since 150 |
| Firefox / Safari | Mozilla neutral, WebKit opposed |

carlOS sets Chromium's flags itself, so it needs no origin-trial token: the feature flag is enough.

### The API is moving

On 2026-12-02 the group merged a redesign (`generalized-tool-calling.md`, PR #375): tools on
**`window.toolManager.registerTool(...)`**, discovery with `window.getTools({ fromOrigins })`, and
the model-facing description moved under `naturalLanguageProperties`. Chromium began implementing
it on 2026-12-03 behind the `WebMCPv2` runtime flag, beside `document.modelContext`. Chrome's
2026-12-11 trial extension says it means to **ship WebMCP on the new API before Chrome 166**. So
whatever carlOS builds against `document.modelContext` will move in 2027; keep that in one place
(see "Proposal", step 6).

### Who calls the tools

- **Scripts in the page** (`getTools`/`executeTool`), same origin by default.
- **Extensions**, through content scripts; there is no `chrome.webmcp` API.
- **The DevTools Protocol**: an experimental `WebMCP` domain, `enable`, `disable`, `invokeTool`
  (`frameId`, `toolName` or `toolId`, `input`), `cancelInvocation`, events `toolsAdded`,
  `toolsRemoved`, `toolInvoked`, `toolResponded` (*verified* on 158; see the spike for what each
  carries). Playwright, Puppeteer and `chrome-devtools-mcp` use it. **This is carlOS's way in**:
  the backend already drives Chromium over the DevTools pipe.
- Inside Chromium, internal Mojo interfaces (`blink.mojom.ModelContextHost`, `ScriptToolHost`) used
  by Chrome's own agent ("actor") stack; not a public embedder API, not needed here.
- **Gemini in Chrome does not consume page tools yet** (Google, webmcp issue #388, 2026-11-19).
  ChatGPT Desktop's browser and Opera do; Brave is announced for January 2027.
- There is no native bridge to the MCP protocol; the spec leaves the wire format to the browser.
  Third parties bridge it (the MCP-B extension, `@mcp-b/global`).

### Security in the spec

- Permissions Policy `tools`, default `self`: a cross-origin iframe registers tools only with
  `allow="tools"`, and cross-origin calls need the owner's `exposedTo` and the caller's
  `fromOrigins` as well.
- Consent is left to the agent. The annotations are hints: `readOnlyHint` (may run unasked),
  `consequentialHint` (always ask), `untrustedContentHint` (the output may carry injected text).
- Prompt injection is a named risk: tool names and descriptions can be poisoned, and outputs can
  carry instructions.
- Chrome 157 did not check inputs against `inputSchema` (issue #388); the caller has to.

## Verified on carlOS's Chromium

Two experiments on the laptop's `/usr/lib/chromium/chromium` 158.0.8127.107.

**A plain page** (`/tmp/webmcp-probe/probe.mjs`, not kept in the repository): headless, a page
registered `add_task`; `WebMCP.enable` reported it in `toolsAdded`, `WebMCP.invokeTool` ran it and
`toolResponded` answered `Completed` with the tool's output. Without the flag, `document.modelContext`
is undefined.

**Inside the shell's IWA**: `shell/test/spike-webmcp.e2e.test.ts`, its findings in
`shell/test/spike-webmcp.md` (rerun: `cd shell && node --test test/spike-webmcp.e2e.test.ts`,
about 42 s). The real `ChromiumApp` with the flag, controlled frames made in the page:

1. A page in a `<controlledframe>` has `document.modelContext` and registers tools.
2. `WebMCP.enable` on the frame's session (the one in `app.webviewSessions`) **replays the tools
   registered before it** and announces later ones.
3. `WebMCP.invokeTool` with `frameId` and `toolName` runs `execute` in the frame. `toolInvoked`
   carries the input as a JSON **string**; `toolResponded` is `status: "Completed"` with `output`,
   or `status: "Error"` with an empty `errorText` and the error in `exception.description`.
4. **`toolsRemoved` comes only from the `AbortSignal`.** A navigation sends `toolsAdded` for the
   new page and nothing for the old one's tools; removing the frame sends nothing (its session
   detaches). The backend has to drop a frame's tools itself.
5. The shell page's own session sees **none of the frames' tools**, and the IWA page cannot register
   tools of its own (`NotAllowedError: ... "tools" is disallowed by permissions policy`; it would
   need `tools` in the IWA manifest's `permissions_policy`). Gathering the frames' tools is the
   backend's job.
6. Annotations arrive renamed: `readOnly`, `untrustedContent`, `consequential` (and `debugging`);
   `destructiveHint` and `idempotentHint` do not arrive.
7. Two frames in different partitions with the same tool name are told apart by session and
   `frameId`; each call ran in the right frame.

Not measured yet: a Light app served at `http://<id>.apps.localhost:8471/` (should behave like the
probe, being a secure localhost origin), a site in the Browser's `persist:web` partition over
https, the arm64 build on the phone, the memory cost of the flag.

## Where it plugs into carlOS

The map of today's code, for whoever builds it:

- **Chromium's flags**: `ChromiumApp.launchIwa`, `shell/src/app.ts` (the features merged by
  `mergeFeatures` with `IsolatedWebApps`, `IsolatedWebAppDevMode`).
- **The frames' sessions**: `autoAttach` and `configureAttached`, `shell/src/app.ts` (around lines
  1364-1435). Each controlled frame (`type` webview or other) is set up there already (permissions,
  `Network.enable`, the notification and access shims) and its session kept in
  `app.webviewSessions`. `WebMCP.enable` belongs beside them; `Target.detachedFromTarget` is where a
  frame's tools go.
- **Which app a frame is**: the page knows (each app or site is a `<controlledframe>` with
  partition `persist:app-<id>`, the Browser's `persist:web`; `shell/app/src/views/carlos-app-site.js`,
  `carlos-browser-frame.js`); the backend sees the target's URL and browser context.
- **Carlos**: `packages/carlos-ai` holds the tool registry (`tools.ts`: name, description,
  `inputSchema`, `risk`, `personal`, `run`), the phone's rule (`policy.ts`: behind the lock a
  personal tool refuses; a confirm tool asks; the rest run), the loop (`loop.ts`) and the models
  (`models.ts`). The shell's controller is `shell/app/src/controllers/carlos.js`.
- **The AI host**: `ai/host` gives `claude -p` or opencode the phone's tools over a local MCP server
  (Light's `@lightstart/agents`) and relays each call to the phone.
- **The plan**: `docs/ai.md`, "The model that operates the phone": the shell's actions, the apps'
  own from an `actions` block in their record (not built), and other web pages through their
  accessibility tree over the DevTools pipe. `ROADMAP.md`, track 6.

## Proposal

What building it would take, in order. Each step is its own small change.

1. **The backend collects the frames' tools.** Add `WebMCP` to the features in `launchIwa`. In
   `configureAttached`, send `WebMCP.enable` on each controlled frame's session and keep a table
   of tools by session: add on `toolsAdded`, remove on `toolsRemoved`, clear a frame's tools on its
   navigation (its main frame's `Page.frameNavigated`) and on `Target.detachedFromTarget`. Each
   entry knows which app or site it came from (by partition or origin). Two methods on the
   page-backend contract (`shell/contract.ts`), next to `aiRequest`: list the tools, call one
   (`WebMCP.invokeTool`, answered from `toolResponded`, with a timeout and `cancelInvocation`).
2. **Carlos's tools become a list that changes.** `packages/carlos-ai` merges its own tools with
   those of the frames, named by app (`people.add_contact`), and maps the annotations onto its
   rule:
   - `readOnly`: risk none;
   - not read-only, from a site or a third-party app: confirm;
   - `consequential`: always confirm;
   - every frame tool counts as personal (refused behind the lock).

   It checks the input against `inputSchema` before calling, because Chromium does not. Tool
   descriptions and outputs are untrusted text: shown to the model as data, `untrustedContent`
   outputs marked as such, and never able to unlock what the rule refuses (passwords, payments,
   the PIN and the permission table stay "never" tools).
3. **The AI host.** The host's MCP server must announce changes to the tool list
   (`notifications/tools/list_changed`) so an agent mid-conversation sees an app's tools appear.
   That is in Light's `@lightstart/agents`.
4. **carlOS's own apps first.** People, Phone and Messages (Light apps on API level 4) register
   their actions as WebMCP tools in their pages; some of what `tools.ts` hard-codes today moves into
   the app that owns it.
5. **The record still says what an app can do.** Tools exist only while the app's page is loaded,
   so Carlos could not know what a closed app offers. The `actions` block planned in `docs/ai.md`
   becomes that declaration: names and one-line descriptions, enough for Carlos to open the app and
   then call its live WebMCP tool. One mechanism, not two.
6. **One adapter for the API's change.** Apps do not call `document.modelContext` directly but a
   small function in `@carlos/host` (or Light), so the move to `window.toolManager` in 2027 is one
   change; the backend's CDP side is the only other place that knows the wire.
7. **The Browser.** A website that registers WebMCP tools becomes usable by Carlos through the same
   table, with every non-read-only tool asking first. This is tier 3 of `docs/ai.md` ("book a table
   on this site") without reading the accessibility tree, for sites that support it.

Then measure: the flag's cost in memory on the phone (`measurements.md`), and the task suite
(`ai/suite`) with tasks that go through an app's WebMCP tools.

## Open questions

- Whether `WebMCP` costs anything measurable when on (no page registering tools).
- Whether Alpine's arm64 Chromium has the same feature built in (expected: same version, same
  source; not checked on the phone).
- Whether the shell page should register its own tools (it would need `tools` in the IWA's
  `permissions_policy`), or whether the shell's actions stay Carlos's built-in tools.
- How a third-party app asks for its tools to be offered to Carlos: always, or a permission in
  `uses` that the person grants.
- Whether to target `document.modelContext` now or wait for `window.toolManager`; the adapter in
  step 6 keeps that cheap either way.

## Sources

- Spec draft (2026-12-10): https://webmachinelearning.github.io/webmcp/
- The redesign: https://github.com/webmachinelearning/webmcp/blob/main/generalized-tool-calling.md
  (PR #375, 2026-12-02)
- Implementation status: https://github.com/webmachinelearning/webmcp/blob/main/implementation-status.md
- Gemini in Chrome and schema checks: https://github.com/webmachinelearning/webmcp/issues/388
- Chrome Status: https://chromestatus.com/feature/5117755740913664
- Chrome's docs: https://developer.chrome.com/docs/ai/webmcp (overview, imperative and declarative
  API, updates, secure tools)
- CDP domain: https://github.com/ChromeDevTools/devtools-protocol/blob/master/pdl/domains/WebMCP.pdl
- Google's example extension: https://github.com/GoogleChromeLabs/webmcp-extension
- Polyfill: https://github.com/w3c-oss/webmcp-polyfill ; MCP-B: https://docs.mcp-b.ai/
