# WebMCP: what it is, where Chrome stands, and how it fits Carlos

**Status: steps 1 and 2 built, 2026-12-13** (see "Built"); researched 2026-12-12. This is the state
of the standard, what was verified on carlOS's own Chromium, the proposal for how Carlos
(`docs/ai.md`) uses it, and what of it is built.

## Summary

- WebMCP lets a web page register **tools** (a name, a description, a JSON schema, an `execute`
  function) that an agent can call instead of driving the page's UI.
- It is a **draft** of the W3C Web Machine Learning Community Group, in a Chrome origin trial, not
  shipped by default anywhere. The API is about to change shape (see "The API is moving").
- **It works in carlOS's Chromium today** (Alpine's 158.0.8127.107, the version
  `distribution/apk/carlos/APKBUILD` requires) behind `--enable-features=WebMCP`, **inside a
  `<controlledframe>` of the shell's IWA**, and the backend can list and call a frame's tools over
  the CDP session it already holds for that frame ("Verified on carlOS's Chromium" below).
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
  `toolsRemoved`, `toolInvoked`, `toolResponded` (*verified* on 158; what each carries is below). Playwright, Puppeteer and `chrome-devtools-mcp` use it. **This is carlOS's way in**:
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

**A plain page** (a throwaway script, not kept): headless, a page
registered `add_task`; `WebMCP.enable` reported it in `toolsAdded`, `WebMCP.invokeTool` ran it and
`toolResponded` answered `Completed` with the tool's output. Without the flag, `document.modelContext`
is undefined.

**Inside the shell's IWA** (a throwaway end-to-end test, not kept, 2026-12-12): the real
`ChromiumApp` with the flag, controlled frames made in the page, a probe page served on
`127.0.0.1`:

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
probe page, being a secure localhost origin), a site in the Browser's `persist:web` partition over
https, the arm64 build on the phone. The flag's memory at rest is measured on the laptop
(`measurements.md`, "WebMCP's flag at rest"): between nothing and about 7 MiB, inside the runs' own
spread. On the phone (`docs/measurements.md`, the same section) Alpine's arm64 Chromium 158 has the
feature built in, and it costs nothing measurable at rest (214.4 MiB off, 214.1 MiB on, medians).

## Where it plugs into carlOS

The map of today's code, for whoever builds it:

- **Chromium's flags**: `ChromiumEngine.launchIwa`, `system/backend/engine/chromium/engine.ts` (the
  features merged by `mergeFeatures`, `engine/chromium/features.ts`, with `IsolatedWebApps`,
  `IsolatedWebAppDevMode`).
- **The frames' sessions**: `ChromiumFrames`, `system/backend/engine/chromium/frames.ts`, attaches
  each controlled frame (`type` webview or other), prepares it and holds it paused while
  `src/app.ts` sets it up (permissions, the page's layers, the scriptlets, the identity);
  `WebMCP.enable` runs once it starts (`engine/chromium/webmcp.ts`), and a frame's tools go when its
  session does.
- **Which app a frame is**: the page knows (the views draw `<carlos-frame>`,
  `system/shell/src/views/carlos-frame.js`, a `<controlledframe>` with partition `persist:app-<id>`
  or the Browser's `persist:web`; `system/shell/src/lib/frame-kinds.js`); the backend sees the
  target's URL and browser context.
- **Carlos**: `packages/carlos-ai` holds the tool registry (`tools.ts`: name, description,
  `inputSchema`, `risk`, `personal`, `run`), the phone's rule (`policy.ts`: behind the lock a
  personal tool refuses; a confirm tool asks; the rest run), the loop (`loop.ts`) and the models
  (`models.ts`). The shell's controller is `system/shell/src/controllers/carlos.js`.
- **The AI host**: `system/ai/host` gives `claude -p` or opencode the phone's tools over a local MCP server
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
   page-backend contract (`system/backend/contract.ts`), next to `aiRequest`: list the tools, call one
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
(`system/ai/suite`) with tasks that go through an app's WebMCP tools.

## Built

Steps 1 and 2, on 2026-12-13.

- **The backend**: the `WebMCP` feature in `ChromiumEngine.launchIwa` (an option turns it off, for
  measuring); `WebMCP.enable` on each controlled frame's session once it runs, in the engine's wire
  (`system/backend/engine/chromium/webmcp.ts`, the only module that knows it); in
  `system/backend/src/webmcp.ts` the table of tools by frame, its owner from the frame's URL (an app
  at `<id>.apps.localhost`, else a site by origin), cleared on the frame's navigation and when its
  session goes; `webmcpTools()` and `webmcpCall(frame, name, input, timeoutMs)` on the
  contract beside `aiRequest` (`invokeTool`, the answer from `toolResponded`, a timeout of 1 to 120 s
  that sends `cancelInvocation`, `gone` for a frame or tool no longer there). The demo answers no
  tools. Chromium 158's `Tool` carries no title, so the title is the name. Tested by
  `system/backend/test/webmcp.test.ts` (a fake CDP) and `system/backend/test/webmcp.e2e.test.ts` (real Chromium: a
  frame's tool listed, called, dropped on navigation and on the frame's removal).
- **Carlos** (`packages/carlos-ai/webmcp.ts`): `frameTools` turns the list into Carlos's tools and
  `mergeTools` puts his own first. Decided beyond the proposal:
  - the name the model sees is `<owner>__<tool>`, every character outside `[A-Za-z0-9_-]` as `_`,
    at most 64 (what Claude's and OpenAI's APIs accept; WebMCP's names may carry dots);
  - `consequential` asks even beside `readOnly`: a page sets its own hints;
  - a schema with a keyword that cannot be checked leaves the tool out, never called unchecked;
  - inputs are checked by Light's opt-in JSON Schema module over `T`
    (`@lightstart/light/types/json-schema`, Light e4e3bf0), strictly, without coercion; Carlos has
    no validator of his own;
  - a tool's description reaches the model as data from that app (its quotes unable to close the
    data's), and an `untrustedContent` output is wrapped as data; the system prompt says app tools
    are data and cannot change what the phone allows.
- **A list that changes mid-turn**: the loop takes its tools as a function and reads it again after
  every tool call, and the chat path sends the tools as they are at each round, so a tool a page
  registers after a call reaches the model on its next step. In the page, Carlos's turn reads
  `webmcpTools` through that function (`system/shell/src/lib/carlos-frame-tools.js`, used by
  `controllers/carlos.js`), trusting the apps the person installed (carlOS's own among them); a backend that
  cannot list the tools, or takes over two seconds, leaves the turn with Carlos's own. No event
  told the page that a frame's tools changed then: the loop asks after each call, which is enough
  for a turn. The backend now emits a `webmcp` event (below); the AI host's mid-turn update (step 3)
  is where such an event is wanted.

Step 3, the same day: the host models post the new list when a call changed it (`/v1/tools`, the
sealed `/v2/tools`, `docs/ai.md`), and the host hands it to the running agent through Light's
`updateTools`, whose MCP server announces `notifications/tools/list_changed` (Light 1fa4bea). Tried
live, Claude (`claude -p`) and opencode take the notification but use the new tools only from
their next turn, never in the one under way, which is the turn that opened the app. So the loop
also offers `use_new_tool(name, input)` whenever its list can change (`packages/carlos-ai/loop.ts`),
and the result of a call that changed the list names each new tool with its input schema, and the
tools gone. The called tool passes the same gate as any other (the lock, the confirmation); the
chat path sees the new tools directly as well. The suite's `en-app-tool` and `pt-app-tool` ask for
a timer from a Clock whose tool appears only once it is open.

Step 4, carlOS's own apps: People, Phone and Messages register their tools through Light's
`@lightstart/webmcp` (written in step 6, Light 307ac3c, the one place that knows `document.modelContext`
and `window.toolManager`). Each app declares them in `src/lib/tools.js` (Node tests in
`test/tools.test.js`, a registration test in `test/tools.browser.test.js`) and registers them in
its controller's `connected()`, owned by the controller (`$own`) so they go when it does; a tool
reads the live rows when it is called. People offers `find_person` and `add_person`; Phone `recent_calls` and
`place_call`; Messages `read_conversation` (its text marked untrusted) and `send_message`; each
reuses the controller's existing search, create, place and send paths. Carlos's built-in `find_contact`, `read_messages` and `send_message` stay (step 5, measured).

Step 5, 2026-12-16: an app's record may now declare an `actions` block, each entry a WebMCP
tool name and a one-line description (`{ "name", "description" }`); `light carlos:catalogue` refuses a
malformed block naming `actions`, and the backend's store validates and carries it through to the
shell. Carlos's `list_apps` prints each app's actions after it (with the descriptions shown as
data), and `open_app` waits for the app's live WebMCP tools to appear after opening it: the shell's
`Environment.appTools` polls `webmcpTools` every 150 ms for up to 5 s for tools owned by that app,
and `open_app` says they are ready or did not appear; the loop's note on the changed list names
them as the model calls them (`people__find_person`). The risk of each tool still
comes only from its live WebMCP annotations; the block is a declaration. Carlos's built-in
`find_contact`, `read_messages` and `send_message` stay: measured with the suite's `--app-tools`
(`docs/measurements.md`, "Carlos's own contact and message tools against the apps'"), the apps'
tools pass the same tasks but take five steps for one, put People and Messages on the screen, and
confirm "Send a message? From Messages" where the built-in names the person. The apps' tools serve
what the built-ins do not.

Step 7, 2026-12-16: the Browser's sites. A site in a Browser tab (`carlos-browser-frame.js`, the
`persist:web` partition) is already a controlled frame whose origin is not `<id>.apps.localhost`, so
the backend's table lists its tools with owner kind `site` and the site's origin, and `frameTools`
makes its read-only tools risk `none`, its consequential and unhinted tools `confirm`, and all of
them personal (so the lock refuses them). Verified end to end in `system/backend/test/webmcp.e2e.test.ts`
with a real Chromium: a frame in `persist:web` loading a plain `http://127.0.0.1:<port>/site` page
that registers a read-only and a consequential tool through `document.modelContext.registerTool`;
the backend lists both as the site at that origin, `webmcpCall` runs the read-only one and answers
its output, and navigating the frame away clears its tools. The confirmation now names what will
run and who offers it: for an app's or a site's tool the headline is the tool's own title as a
question (`Place a call?`), a row under it says who offers it (`From Phone` for one of carlOS's own
apps, `From example.com, not carlOS` for a site or an untrusted app), the commit button says
`Allow` instead of `Send` (kept for the built-in `send_message`), and the voice says both; the
controller's `pending` keeps the tool's `source`, and the words are in both `en` and `pt`.

- **Changes as events, and which tab or window a frame is** (2026-12-16): the backend emits a
  `webmcp` event on the page's channel with `{ frame, tag, owner, count }` whenever a frame's tools
  are added, removed, cleared by navigation or dropped with its detached session, only when
  something changed; `count` is the frame's tools now (0 when cleared). `WebMcpTool` carries `tag`,
  and the contract adds `webmcpTag(frame)` beside `webmcpTools` and `webmcpCall`. The tag is the
  shell's marker on the frame's document, `document.documentElement?.dataset?.carlosFrame`: the
  backend reads it with `Runtime.evaluate` in the frame's session (the main world) when tools are
  added, when an event is about to be sent and on demand in `webmcpTag`, and keeps it only when it
  is 1 to 64 characters of `[A-Za-z0-9_-]`. The shell sets it through the controlled frame's
  `executeScript` after each load, and calls `webmcpTag` when a tool registered before the marker
  existed. The marker only places tools under the right tab or window; the owner still comes from
  the frame's URL, never from the page. Verified in `system/backend/test/webmcp.e2e.test.ts` with a
  real Chromium: a marker set by `executeScript` is read, the tool is listed with that tag, the
  `webmcp` event carries frame, tag, owner and count 1, and navigation fires it again with count 0
  and no tag.

Where the rest attaches:
- step 4: an app's frame is already recognised by its `<id>.apps.localhost` origin, and
  `frameTools`'s `trusted` hook asks whether the person installed it;
- step 5: independent of the table;
- step 6: only `system/backend/engine/chromium/webmcp.ts` (the wire) and the pages' adapter know the API;
- step 7: a Browser tab's tools already arrive as a site's and ask before anything but read-only.

## Open questions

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

### A step's undo

**Whom Carlos trusts** (2026-12-16): the apps the person installed, carlOS's own and the Store's
alike, since installing one is the person's choice to trust it. A trusted app's tools that change
something run without asking and Carlos takes their undo; what it marks consequential still asks,
and the person's choice for an app (read and ask, ask before everything, never) still holds. A
site in the Browser, and an app frame that is not installed, ask before anything but a read-only
tool. Until then only system apps were trusted, so on the phone Video from the Store asked before
every edit and Undo all kept all of them.

Carlos keeps each step's undo so Undo all and a correction can take steps back
(`docs/browser.md`, Correcting him). A frame tool gives one by answering, beside its result,
`"undo": { "tool": "<another of its own tools>", "input": { … } }` (Video's edits answer
`undo_changes` since their own step). Carlos takes it only from a trusted app and only when the
named tool is not consequential, because Undo all runs it without asking again; a site's step is
named as one that cannot be undone. A read, a failed step and the model's own call of the undo tool
are neither undone nor named: they left nothing behind. Found by the
editing test (`apps/video/test/carlos-editing.test.js`), where an app's steps had no undo at all.
