# Lightcode

Lightcode is a Light app for the lightcode agent sessions on each computer paired with carlOS's
AI host: every paired computer is listed with its sessions, grouped by computer, with waiting
sessions first and then live sessions most recently updated; ended sessions collapse into one
"Earlier · N" row per computer. Opening a session follows its transcript
live — your messages and the agent's, tool calls you can expand into results, diffs, inputs and
todos, plans, and subagent cards — and lets you message the agent or answer the permission,
question, plan and access requests it is waiting on. A live session's header shows its approval
mode ("Ask first", "Edits allowed", "Plan" or "Allow all") and lets you change it through
`computer.approval`; choosing "Allow all" asks once for confirmation, an older session whose
`approval` is empty shows the control disabled with a restart hint, and a refusal shows its reason.

Each computer's heading shows a compact line of its agents' known rate-limit windows, and a
session's header shows the windows reported for that session's agent ("5h 44% · resets 13:00 ·
week 24%"), omitting unknown windows, with 80% and over in the warning colour and 100% in the
danger colour; times use the person's locale. A session whose `contextUsed` is 0 has not reported
its context, so its header shows no meter.

It runs at its own origin, `http://lightcode.apps.localhost:8471/` in carlOS. carlOS ships it as a
system app (`"system": true`, built into the page and the phone image beside the other system
apps), so it updates with carlOS and is not in the Store catalogue. It declares two uses,
`computer:sessions` and `computer:start`; like carlOS's other system apps it is granted every use
it declares at install and on each system update, so it does not prompt the first time. A developer install of
the same id is refused because the app is part of the system, and an older developer record is
replaced by the system row when the system app appears. It talks to carlOS through `@carlos/host`'s
`computer.computers`, `computer.sessions`, `computer.transcript`, `computer.send`,
`computer.answer`, `computer.approval` and `computer.start` host API calls, and refreshes when carlOS mirrors a `computer.sessions` change;
`apps.open` opens Settings › AI from the Pair a computer and Settings buttons. It needs carlOS API
level 9.

The list refreshes every 15 seconds (and when carlOS mirrors a `computer.sessions` change), or
about every second while a just-started session is pending, until it has its real agent session id,
has been up for 30 seconds with no message to answer, or the view is left, and the open session's transcript every 2.5 seconds while it works or waits,
every 10 seconds while idle, and not once it has ended. Polling pauses on `app.paused` or when the document is hidden,
and refreshes at once on `app.resumed` or when visible; `computer.computers` is read at start
and after a pairing change, not on every cycle. Under each
computer an Assistant row opens the live assistant or starts it (`computer.start` with
`assistant: true`), and New session opens a sheet on the phone (a 480 px dialog on the desktop) to
pick a saved or recent folder or type a path, pick the agent (claude, codex, opencode, light-agent;
the last used is the default) and write the first message. A folder can be saved from that sheet or
a session's header ("Save this folder"); saved folders are kept per computer in the app's own
storage and removed in the sheet's edit mode. An ended session's composer continues it by resuming
its agent session with `computer.start`. A start opens the new session at once, before the next
snapshot: its pid is the route key while the agent has no session id, and the header, first
message and a quiet starting line show until its rows arrive; the route is then replaced by the
real key without adding a Back step, keeping the transcript, composer text, sending state and
scroll. A start that has not appeared after 30 seconds says the agent is taking longer and offers
Try again without starting another session, and a refused start keeps the sheet or ended session
with its reason and text. A computer that is out of reach keeps its last known
sessions and shows why. On a narrow window (under 600 px) the two panes become one screen with a Back button; on a
wider window the list stays beside the selected session. The look follows carlOS's system theme:
the person's chosen palette and scheme arrive as `system.theme`, and `@carlos/ui`'s
`followSystemTheme` applies it through `lightThemeOf` (Night is the build-time fallback in a tab
with no carlOS), and its app colour is the palette's teal so its tile and bars match the look, with
the theme's mono face for folders, commands, diffs and figures and its status roles for waiting,
failed and done; the app's own icons come from the lucide set.

The route holds what is open: `/` is the sessions list and `/session/:computer/:key` is one
session's transcript. `defineApp({ focusOnNavigate: false })` leaves focus where it is when a
session opens, as Music and Gallery do for their master-detail views; `setResumeKey` and the
`resume` adapter are registered in `src/app.js` for the window's resume keys.

## Development stand-in

With no carlOS client on the page, `src/app.js` installs `@carlos/host/dev`'s `installDevCarlos`
and `src/lib/dev.js`'s `createDevHost`, exposed on `window.__lightcodeDev`; the controller talks to
that stand-in for `computer.*`. Its fixtures have two paired computers with live, waiting,
out-of-reach and ended sessions, open requests of every kind, transcripts with tools, diffs,
plans, subagents and todos, and rate-limit windows (Claude with both windows on Studio, Codex with
none, and opencode at 85% on the other computer). `?state=<name>` picks a state:

| `?state=` | Shows |
|---|---|
| `default` (or none) | Two computers with live and waiting sessions, an untitled session, eight ended sessions behind "Earlier", two open requests, and their transcripts |
| `loading` | The loading skeletons, with no answer yet |
| `empty` | No paired computer, with the Pair a computer button |
| `error` | The AI host's error state |
| `grant` | The missing `computer:sessions` grant asked again |
| `subagent` | A live session whose transcript includes a subagent card |
| `plan` | A plan approval request |
| `access` | An access request on a waiting session |
| `multi` | A waiting session asking a multi-answer question and a single-answer one |
| `ended` | An ended session's read-only transcript |
| `outofreach` | One computer out of reach with its last seen time |
| `longnames` | Long computer, project and session names |

`computer.send` adds a user message to the fixture transcript and `computer.answer` removes the
request, moves the session to working and adds a notice. `computer.approval` sets a live fixture
session's approval mode (`ask`, `auto`, `plan` or `full`; the old `rev` and `ssh` fixtures keep an
empty mode so the disabled control can be tried). `computer.start` answers the new session's pid and follows the real sequence: the assistant or a
new session in the chosen folder first appears with `session: ""` and key `claude-`, then its key
becomes `claude-<uuid>` and its first message row arrives; a start with no first message keeps
that key until its first message is sent; resuming an ended session makes it live again with the
continuation prompt, so the screens can be tried end to end in a tab.

## Structure

| Path | What |
|---|---|
| `src/app.js` | The web host, the build-time fallback theme, the dev stand-in and the resume key |
| `src/controllers/sessions.js` | The computers, sessions, requests, open session's polled transcript, send, answer and approval-mode changes, and the open row/panel state |
| `src/lib/sessions.js` | Parsing the host's answers, rate-limit windows and their labels, grouping, transcript rows, diffs, todos, subagents, routes and the send/answer bodies |
| `src/lib/dev.js` | The development stand-in host and fixtures for each `?state=` scenario |
| `src/lib/icons.js` | The icon names built at run time and the verb/category mappings |
| `src/views/lightcode-root.js` | The wide list-and-detail layout and the narrow app container |
| `src/views/lightcode-sessions.js` | The grouped sessions list, its states, subtitle and sync time |
| `src/views/lightcode-session.js` | The session header, transcript rows and tool wells, composer and waiting sheet |
| `src/routes.js` | `/` and `/session/:computer/:key` |
| `src/styles.css` | The dark carlOS look, the wide two-pane and narrow layouts |
| `check/sleep.json` | Opens a session for `light carlos:check --sleep` |
| `test/sessions.test.js` | The pure helpers, parsing, labels and the dev stand-in's level 9 answers |
| `test/app.browser.test.js` | The list, states, transcript, requests, send and answer in headless Chromium |
| `app.json` | The catalogue record: kind `light`, `uses: ["computer:sessions", "computer:start"]`, `api: 9`, version and entry `bundle/` |
| `@carlos/build` | `light build` writes `bundle/` and `files.json` |

## Tests

```sh
pnpm test
pnpm verify
```

`pnpm test` runs `test/sessions.test.js` under node and `test/app.browser.test.js` in headless
Chromium (install Chromium once with `pnpm exec playwright install chromium`); `pnpm verify` runs
`light check`, lint, typecheck and the tests. `light carlos:check apps/lightcode --sleep` runs the
sleep check using `check/sleep.json`.

## Build

The app links a Light checkout (see `package.json`), so install once with `pnpm install`, then:

```sh
pnpm exec light build
```

`pnpm exec light build` builds through [`@carlos/build`](../../packages/carlos-build/README.md): it replaces
`bundle/` with the build's files and writes `bundle/files.json`, the version from `app.json` and
every file with its size and SHA-256, sorted by path. `bundle/` is committed so the catalogue can
serve it from GitHub. Raise `version` in `app.json` on every change before rebuilding.
