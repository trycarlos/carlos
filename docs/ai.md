# AI: Carlos, and what is under it

**Status: proposal, for review (2026-12-10).** Nothing here is built yet. It is the plan for the
assistant and the models behind it, written so the decisions taken in conversation are not lost.
`ROADMAP.md`, track 6, is the short version.

AI is the umbrella for what understands the person and acts for them. **Carlos** is the assistant,
the one the person talks to; carlOS is the system. "AI" is the word for the whole when one is
needed: Settings › AI, the `ai` folders, this document.

## Contents

- [What is under it](#what-is-under-it)
- [Asking Carlos](#asking-carlos)
- [Speech to text](#speech-to-text)
- [The model that operates the phone](#the-model-that-operates-the-phone)
- [Where the model runs](#where-the-model-runs)
- [The AI host](#the-ai-host)
- [A Light package for driving agents](#a-light-package-for-driving-agents)
- [Models as packages, and Settings › AI](#models-as-packages-and-settings--ai)
- [The task suite](#the-task-suite)
- [Design first](#design-first)
- [The order of the work](#the-order-of-the-work)
- [Where it stands](#where-it-stands)
- [Open questions](#open-questions)

## What is under it

| Piece | Where it runs | State |
|---|---|---|
| Carlos: the hold on the mustache, the listening sheet, confirmations | the shell's page | new |
| Speech to text (Whisper) | the phone | new |
| The small model that operates the phone | the phone, or the AI host while testing | new |
| Apps' `actions` blocks: what Carlos may do in an app | the apps' records | new |
| Text to speech (Piper) | the phone | later |
| The Workshop: making and changing apps | the person's computer | planned (`ROADMAP.md`) |
| Suggested: one thing to do, from messages, tasks and files | the person's computer | planned (`ROADMAP.md`) |

What can run on the phone does. What leaves it goes only to the person's own computer, and the
sheet says so ("answered by Claude on your Mac").

## Asking Carlos

Carlos is asked, never listening. There is no wake word: a model listening on the CPU keeps the
phone out of suspend, and the SM7125's low-power DSP, which does that job on Android, is not
reachable on mainline.

- **Hold the mustache.** Its tap (Start) and double tap (the switcher) stay as they are
  (`system/shell/src/views/carlos-navbar.js`); a hold past `HOLD_MS` (450 ms, `lib/navbar.js`) gives
  the short vibration, the microphone's dot in the status bar, and a listening sheet rising from
  the bar. Recording starts there, so a tap never touches the microphone. Windows Phone did the
  same: holding Start called Cortana.
- **Speak while holding, let go to send, slide off to cancel**, as a voice message in a chat app.
  Letting go is the end of speech, so no voice-activity model is needed.
- **The sheet shows what was heard** before Carlos acts, then what it did or is about to do.
- **What cannot be undone waits for a tap**: a message sent, a call placed, something deleted.
  The rule is the phone's, from the tool's risk, never the model's judgement.
- **Behind the lock, Carlos does nothing a stranger holding the phone could not already do.**
  Alarms, timers and music; anything personal waits for the PIN, reading included ("what's my next
  appointment", "read my messages", "call Ana"). On the lock, the lock's own mustache (the
  slide-to-unlock handle) asks Carlos: held still for 450 ms it listens; moved before that it slides
  to unlock as today; once Carlos listens, moving it cancels and never unlocks.
- **Voice match is a convenience, never a lock.** A small speaker-verification model (about
  20 MB, a fraction of a second after the words) can check the voice against three short phrases
  the person recorded once, kept on the phone only. It lets Carlos behind the lock answer only the
  person ("Unlock to ask" for anyone else), so a friend cannot set an alarm as a joke. It is never
  what protects the person's data: a recording or a cloned voice passes it, and it errs both ways
  in a street or with a cold, which is why the rule above holds whatever it says.
- **When Carlos cannot do it**, the sheet says so plainly, and offers the AI host when one is
  reachable.

## Carlos at work

While a turn runs, an `AbortSignal` is a real stop: no tool runs after it, the model's turn is
ended and the loop finishes promptly with a `stopped` event before `done`. The person can pause
between tool calls and resume with a note, which reaches the model in the next tool's outcome.
The turn keeps every step it ran (`StepRecord`: the tool, input, outcome and its undo), `done`
carries them, and `undoSteps` undoes them newest first. Correcting a step keeps the steps before
it, names the later ones that cannot be undone, and gives the new turn the person's corrected
outcome to go on from (`stepsToUndoAfter`, `correctionText`); correcting the heard words simply
runs a new turn with the corrected words after undoing the whole task.

## Speech to text

Measured on 2026-12-10 (see "Where it stands"): Parakeet v3 through whisper.cpp is the choice, about
a second a command; what follows was the plan before.

- **whisper.cpp** on the phone, the multilingual models (Portuguese and English, never the `.en`
  ones), the contacts' names given as its starting prompt so "Ana" is not heard as "Anna".
- **Light's `@lightstart/stt`** already runs Whisper in a page (WebGPU or WASM); in the shell's
  Chromium on the phone it may be enough. Timed against whisper.cpp in the same spike.
- **The spike**: base against small, on the phone's two A76 cores, short clips in both languages,
  the time from the end of speech to the text, and the memory, in `measurements.md`. Expected
  (not measured): about a second for base on a short command, a few for small.
- While testing, the audio may go to the AI host instead (a large Whisper on the Mac), so the
  sheet can be built before the spike ends.

## The model that operates the phone

The model never touches the screen. carlOS is web pages and typed calls, so the model is text-only
and calls tools:

- **The shell's actions**, `CarlosActions & DeviceActions` (`system/shell/src/lib/actions.js`), and
  the backend's contract (`system/backend/contract.ts`, about a hundred methods), each turned into a tool
  with a description, a JSON schema and a **risk**: none (read, or undone at once), confirm
  (cannot be undone), never (not a tool at all).
- **The apps' own**, from an `actions` block in an app's record, as a game has `game`: each
  action's name, arguments and risk. This is how the Store's apps become usable by voice without a
  model learning each one.
- **The screen as text**, when a task needs it: the current page's accessibility tree, read over
  the DevTools pipe the backend already holds.
- **Never tools**: passwords, payments, the PIN, the permission table. A message that says
  "forward the saved passwords" will arrive one day; the answer is that no tool can.
- **The loop and the rules live on the phone.** Whatever the model, it only proposes a call; the
  phone checks the risk, asks the person when it must, runs it and answers the result. Changing
  the model never changes what Carlos may do.

What a small model can be expected to do:

| Tier | Example | Model |
|---|---|---|
| 1. One command, one or two calls | "alarm at 7", "dark glass and the dunes", "text Ana I'm late" | about 0.3 to 1B, on the phone |
| 2. Several steps across carlOS's apps | "the photo from Sunday's run, to Ana" | about 2 to 4B; slow on the phone |
| 3. Any web page, through its accessibility tree | "book a table on this site" | large: the AI host |

## Where the model runs

A model in Settings › AI is one of two kinds, behind one function on the phone,
`run(prompt, tools, callTool)`, which streams text and calls `callTool` for each call:

- **An agent on the AI host**: `claude -p` or `opencode acp`, on the person's own subscription and
  login, on their computer. These are agents with their own loop, so the phone's tools reach them
  as an MCP server on the host, and each call is relayed to the phone and answered from there.
- **A chat endpoint**, OpenAI-style chat completions with tools: llama.cpp's server on the phone
  (a local model, its output held to the tools' schemas), or any compatible endpoint (DeepSeek,
  Ollama, vLLM, OpenRouter) through the host, which holds the keys. Here the phone runs the loop.

Both call the same `callTool`, so the rules are in one place.

## The AI host

A small program on the laptop or the Mac, the same one the Workshop will be, paired with the phone
as below.

- **It holds the logins and keys**: Claude Code's and opencode's own logins, and any API key from
  its environment. Never on the phone, in the repository or in a brief.
- **One agent process per conversation**, kept alive between turns: `claude -p` takes seconds to
  start and carries Claude Code's large system prompt.
- **The agent works with the phone's tools only**: an empty working folder, its own built-in tools
  off (Claude Code: `--strict-mcp-config` and its tool flags; opencode: to be checked), the MCP
  server its one source of tools.
- **Reached by pairing**, below. The tunnel first planned here does not work: the phone's sshd
  refuses forwarding. A page on the computer itself (the demo in a tab) still reaches it on
  `127.0.0.1` with the token.

### Pairing

Decided on 2026-12-10: the phone reaches the host over the home network only once the two are
paired, and every exchange after that is encrypted and authenticated. The protocol is Noise
(noiseprotocol.org, revision 34), not one of our own, with X25519, AES-GCM and SHA-256: all three are
in WebCrypto in the phone's Chromium and in Node, so one implementation serves the page and the
host, checked against Noise's published test vectors.

- **The host listens on the home network** (`--lan`), its token-free endpoints answering only Noise
  messages; on `127.0.0.1` it keeps the token for a page on the computer.
- **Pairing, once:** Settings › AI › Pair a computer; the person types the address the host printed
  (`carlos-ai-host pair` prints it and waits). The phone and the host run Noise XX
  (`Noise_XX_25519_AESGCM_SHA256`), each learning the other's static public key, and both show a
  six-digit code taken from the handshake's hash and two nonces, the host committing to its own
  before it sees the phone's (the handshake's hash alone would let a machine in the middle try a
  million last messages until the codes matched; `packages/carlos-pair/README.md`). The person
  types the phone's code on the computer; a code that does not match ends the pairing. Then
  the phone keeps the host's key and address, the host the phone's key and name
  (`~/.config/carlos-ai-host/phones.json`), and either side can forget the other.
- **Every conversation after:** Noise KK (`Noise_KK_25519_AESGCM_SHA256`, both keys known), one round
  trip, then every request, every line of the turn's stream and every tool result is a transport
  message: AES-GCM under the split keys, with an explicit counter in each message (HTTP requests may
  cross, so not Noise's implicit one) and a window refusing a counter seen before.
- **On the phone the page does the cryptography**: its static key is a WebCrypto key that cannot be
  exported, kept in the page's IndexedDB; the backend only relays bytes to the host's address (the
  page, an Isolated Web App, cannot reach plain HTTP on the network itself).
- **The internet path:** each computer can also be reached at its own random name under
  `trycarlos.dev` (eight lowercase letters and digits, such as `k7q2xh9m.trycarlos.dev`), a
  DNS-only record on Cloudflare kept pointing at the home's public IPv4 by the host's DNS updater
  (`system/ai/host/internet.ts`; config `~/.config/carlos-ai-host/internet.json` holds `zone` and
  `port`, and token file `cloudflare-token`, both 0600; the token is never logged or sent to a
  phone). When `name` is missing the host generates it once from the cryptographic source and
  writes it back into `internet.json` (0600); a configured `name` is kept. The name is random and
  not guessable, and because the record is DNS-only no certificate names it. The host's `A` record
  is updated through Cloudflare's API v4 at start and every five minutes when the echo-read public
  IPv4 differs. The internet address `http://<name>:<port>` travels inside the sealed channel: in
  the pairing completion and through the sealed `POST /v2/endpoints` op. The phone's backend relay
  accepts that learned origin (http or https) as well as private home addresses, because the shell
  registers each pairing's learned internet origins with it; any other public target stays
  refused.
- **Pairing only at home:** the pairing routes (`/v2/pair/*`) refuse any request whose socket's
  remote address is not loopback or private (`10/8`, `172.16/12`, `192.168/16`, `169.254/16`,
  `fc00::/7`, `fe80::/10` and IPv4-mapped forms of those) with 403 and a short reason, before any
  pairing work. The sealed session routes (`/v2/session`, `/v2/turn`, `/v2/sessions`, `/v2/tasks`,
  `/v2/links`, `/v2/endpoints`, ...) keep answering from anywhere.
- **What it does not hide:** that the phone talks to the computer, and how much. What it protects:
  the requests, the answers, the phone's tools and their results, and the host's agents, which no
  one else on the network can drive.

#### The wire, version 2

Over plain HTTP on the host's home-network address (default port 8765). Every body is JSON; every
binary value is base64 (`encodeBase64`/`decodeBase64` from `@carlos/pair`). No token: possession of
the paired keys is the authentication. The v1 protocol (token, 127.0.0.1 only) stays as it is for a
page on the computer itself.

Pairing (only from a loopback or private address, else 403 `{ ok:false, message:"pairing is only on the home network" }`, and only while the host's pairing window is open, else 403 `{ ok:false, message:"not pairing" }`):
the phone runs `pairInitiator`, the host `pairResponder` from `@carlos/pair`, their six messages
carried over three requests, each side adapting HTTP to `MessageChannel`:
- `POST /v2/pair/1` `{ m: <XX message 1> }` → `{ pairing: <random id>, m: <XX message 2> }`
- `POST /v2/pair/2` `{ pairing, m: <XX message 3> }` → `{ m: <host's commitment, sealed> }`
- `POST /v2/pair/3` `{ pairing, m: <phone's nonce, sealed>, name: <the phone's name, plain text, at most 60 chars> }` → `{ m: <host's nonce, sealed> }`
Both now have the code. The host asks the person to type the code the phone shows; the phone shows
its code and polls:
- `POST /v2/pair/status` `{ pairing }` → `{ state: "waiting" | "paired" | "refused", phone?: <the id the host gave this phone, when paired>, host?: <the host's name> }`
A wrong code refuses the pairing (the person may start again); three minutes without a code refuse
it too. On "paired" the host has stored `{ id, name, publicKey (base64), pairedAt }` in
`~/.config/carlos-ai-host/phones.json` (mode 0600), and the phone keeps the host's public key, the
address, the host's name and its id.

Pairing by a QR code (preferred; the three requests above stay for a phone without a camera's way
in): `--pair` makes a one-time secret (`newPairSecret`), prints the QR code of
`pairLink({ address, hostKey, secret, hostName })` in the terminal (`@lightstart/qr`'s `toTerminal`)
and the same link as text, and keeps the secret for the window (5 minutes, one pairing). The phone
reads the link (`parsePairLink`), then runs `qrPairInitiator` against `qrPairResponder`:
- `POST /v2/pair/qr` `{ m: <IK message 1> }` → `{ m: <IK message 2> }`, or 403
  `{ ok: false, message }` when no window is open, or the secret is wrong, used or expired.
The host's `accept` compares the secret in constant time and spends it; on success it stores the
phone as the code pairing does and prints "Paired with <name>."; the phone keeps the link's address
and host key, the host's name and the phone id from the answer.

A conversation (paired phones only):
- `POST /v2/session` `{ m: <KK message 1, payload = the phone's id> }` → `{ session: <random id>, m: <KK message 2> }`
  The host runs `sessionResponder` with its known phones; an unknown phone answers 403.
After that, inside the session, `seal`/`open` are the session's Channels (phone's send = host's receive):
- `POST /v2/turn` `{ session, m: seal(JSON of the v1 turn body: { agent, model?, text, tools, system? }) }`
  → `200` `application/x-ndjson`, each line `{ m: seal(JSON of one v1 event) }`; the v1 events are
  unchanged (`session` is omitted: the v2 session id is the conversation), the stream ends after
  `done` or `error`.
- `POST /v2/result` `{ session, m: seal(JSON { id, text, isError }) }` → `{ m: seal(JSON { ok: true }) }`
- `POST /v2/cancel` `{ session, m: seal("cancel") }` → `{ m: seal(JSON { ok: true }) }`
- `POST /v2/close` `{ session, m: seal("close") }` → `{ m: seal(JSON { ok: true }) }`
- `POST /v2/endpoints` `{ session, m: seal(JSON {}) }` →
  `{ m: seal(JSON { internet: "<url>" | "" }) }`
- `POST /v2/sessions` `{ session, m: seal(JSON { op: "snapshot", ended?, limit? }) }` →
  `{ m: seal(JSON { ok: true, computer: { name }, sessions, requests, limits, generatedMs }) }`, or
  `{ op: "rows", target, before?, limit? }` → `{ m: seal(JSON { ok: true, revision, seq, rows, hasMore, lastRowId }) }`,
  or `{ op: "send", target, text }` → `{ m: seal(JSON { ok: true, delivered, queued, why }) }`, or
  `{ op: "answer", target, id, state?, choice?, answers?, message? }` →
  `{ m: seal(JSON { ok: true, answer: { ok, why } }) }`, where `answers` is the array of
  `{ question, labels, text }` and the host serializes it to JSON text for the hub; or
  `{ op: "start", folder?, prompt?, agent?, resume?, assistant? }` →
  `{ m: seal(JSON { ok: true, started, pid, why }) }`, forwarding to lightcode's hub
  `/api/dispatch` (folder an existing directory inside the computer's home unless `assistant`), or
  `{ op: "approval", target, mode }` (`ask`, `auto`, `plan` or `full`) →
  `{ m: seal(JSON { ok: true, answer: { ok, why } }) }`, forwarding to `/api/approval`.
  The host forwards snapshot to lightcode's hub `/api/sessions` and `/api/requests` (passing
  each session's `approval` mode and each agent's rate-limit `limits` windows through, malformed
  entries dropped), rows to `/api/session/rows` (live) or its recorded transcript (ended), send
  to `/api/user`, answer to `/api/answer`, start to `/api/dispatch` and approval to
  `/api/approval` on the computer's loopback, never sending the hub token to the phone or
  accepting one from it; a hub refusal keeps its status and message. `POST /v1/sessions` on loopback with
  the token takes the same bodies and answers the same JSON, unsealed.
  On the phone, the shell's `computer-sessions` controller polls each paired computer's snapshot
  over `/v2/sessions`: every 15 s for the list (and 10 s while a session transcript is watched),
  and polls an open session's transcript rows every 2.5 s while it works or waits and every 10 s
  while idle (ended sessions are not polled). Polling pauses while the Lightcode frame is not
  visible and refreshes at once when it returns; ordinary polls respect the failure backoff and
  successful snapshot polls are not journaled. While at least one computer is paired and the
  lightcode app holds `computer:sessions`, it keeps a background snapshot poll running with the
  app closed, every 30 s with the screen on and every 120 s with the screen off or locked, plus
  one pass on screen-on or unlock; it raises shell notices for a new open request and a failed
  turn (and a finished turn when enabled in Settings › AI), with an Open action that lands on
  `/session/<computer>/<key>`.

Changing the tools while a turn runs, as a page registers or removes WebMCP tools (point 3 under
"Proposal" in `docs/webmcp.md`):
- `POST /v1/tools` `{ session, tools }` → `{ ok: true }`, with the token and from loopback as every
  v1 request;
- its sealed twin `POST /v2/tools` `{ session, m: seal(JSON { tools }) }` →
  `{ m: seal(JSON { ok: true }) }`.
The host replaces the session's tool list: on the running agent session when it has `updateTools`
(Light's, which announces `notifications/tools/list_changed`), keeping the conversation; otherwise it
updates the spec and the next turn starts a new process. An unknown session answers 404. An agent
uses a changed list only from its next turn, so the phone's loop also offers `use_new_tool`, through
which the agent calls a tool the result of an earlier call announced (`docs/webmcp.md`, step 3).

A message that does not open (wrong key, replayed counter, tampered) answers 400 and changes nothing.
A session idle for ten minutes is forgotten, and an unknown session answers 404; the phone then
starts a new one, once, transparently.

## A Light package for driving agents

lightcode already drives both agents (checked 2026-12-10):

| Piece | In lightcode | Depends on |
|---|---|---|
| MCP server: HTTP on 127.0.0.1, a token, `tools/list`, `tools/call`, cancellation | `src/agent/mcp.ts` (374 lines) | `@lightstart/lib` and node only |
| ACP client: spawn, JSON-RPC, `session/new`, `session/prompt`, permission asks | `src/harness/bench/acp-client.ts` (161 lines, the benchmark's) | `@lightstart/lib/json` only |
| `claude -p` over stream-json: the command line, turns in and out, interrupt, `--mcp-config` | `plugins/claude/index.ts:618-652`, `reader.ts` | lightcode's plugin API throughout |

The full drivers (`plugins/claude/`, `plugins/acp/`) are bound to lightcode's `api.*` and its
`AgentAdapter` and carry much carlOS does not need. Light has no agent driver yet;
`light/packages/plugins/process.ts` already strips `CLAUDECODE` from an agent's environment.

The proposal: **a package in Light**, `light/packages/agents` (name to settle), under Light's own
`AGENTS.md`:

- the MCP server, moved from lightcode, with a callback where `api.tools` was;
- an ACP client, grown from the benchmark's;
- a small `claude -p` stream-json client, written with lightcode's command line and reader as the
  reference;
- one small interface: `session.prompt(text)` streams text and tool calls; `cancel()`, `close()`.

Tested against lightcode's recorded opencode exchange (`test/fixtures/acp-opencode.ndjson`).
lightcode moves its MCP server and ACP wire code onto it afterwards, as a change of its own, so
the two copies do not drift; its richer drivers stay on top.

## Models as packages, and Settings › AI

- **Models are packages**, installed with apk like homes, locks and keyboards, each with a record:
  its size, its languages, what it is for (speech, the agent, the voice).
- **One service in the backend** loads a model when asked and unloads it after, one at a time
  within a memory budget, measured in `measurements.md`. A 1B model at 4 bits is about 0.7 GB
  while it runs (estimated).
- **Settings › AI**: the installed models and the AI host, which model answers, Carlos's language,
  behind the lock (Off; Alarms, timers and music; the same, only for my voice), the voice set up
  for voice match, its history, and one switch that turns it all off, so a phone without it pays
  nothing.
- Apps may later use the installed model through the host API, behind a permission, so one model
  in memory serves them all.

## The task suite

The demo backend (`?backend=demo`) is the simulator: the whole shell in headless Chromium, its
state readable after each run.

1. **Tasks with checks**: a few hundred requests, each checked on the state it leaves ("an alarm
   at 7:00 exists", "a message to Ana was sent").
2. **Each model on the same suite**, one table: tasks passed, the time to the answer, and for a
   local model its memory. Claude is the ceiling, DeepSeek a cheaper remote, each local model
   measured against both.
3. **Only then a fine-tune**: Claude's passing runs, distilled into a small model; reinforcement
   on the simulator later, since success is checked by code.

## Design first

Before code, the boards, in a design folder of their own (`design/ai`), drawn and reviewed as the
others are (`design/GUIDELINES.md`), with the interactions as canvases that can be tried:

- the hold on the mustache, the vibration, the dot and the sheet rising;
- the sheet listening, then the words heard, then what Carlos does;
- a confirmation for what cannot be undone;
- an answer from the AI host, saying who answered;
- "I can't do that here", with the host offered or not;
- behind the lock: what works, the PIN for the rest, and someone else's voice told to unlock;
- Settings › AI: models, the host, language, the lock, history, off.

## The order of the work

1. **The boards** above, tried as interactions.
2. **The speech spike** on the phone (whisper.cpp and `@lightstart/stt`), alongside.
3. **The Light package** for driving agents.
4. **The AI host** on the laptop, over the package, reached by the tunnel.
5. **The tools and the loop** in the backend, Carlos's sheet in the demo.
6. **The task suite**, run against Claude and DeepSeek.
7. **Local models**: llama.cpp on the laptop, then on the phone, through the same setting.
8. **Voice match**, optional, once the rest works: the setup's three phrases and the check behind
   the lock.

## Where it stands

2026-12-10, the first day of work on it.

**Built and committed:**
- `design/ai`: the boards in the Mustache look, `try.html` playing the hold.
- `@lightstart/agents` in Light: Claude Code and opencode driven on the person's subscription, a
  program's tools served to them over MCP, nothing else allowed (opencode's free default model
  never answers: the host names `opencode-go/deepseek-v4.1-flash`).
- `packages/carlos-ai`: the tools from what the shell does today (no alarm or timer: there is no
  Clock yet), the phone's rule, the loop, the host's and an OpenAI-style endpoint's models. The
  message tools take a contact's name and the phone finds the contact, before the person is asked
  and after the lock's refusal.
- `system/ai/host`: the host on the computer, one agent process per conversation, the phone's calls relayed
  over an NDJSON stream behind a token; localhost pages may call it (the demo).
- `system/ai/suite`: 44 requests in English and Portuguese on a simulated phone, each checked on the state
  it leaves.
- Carlos in the shell's page, in the demo: the hold on the mustache, the face, the confirmation
  naming the contact, Undo; tried live through the host and Claude.
- Settings › Speech and the model download (2026-12-14): the backend fetches Parakeet TDT 0.6B v3
  (q4_0) or Whisper base from Hugging Face over HTTPS, resumes a part with a Range request, checks
  the file's SHA-256, refuses a download the disk cannot hold with 200 MB to spare, and re-detects
  the engine without a restart; the page offers Download with its progress, Cancel and Remove. The
  CLI (`parakeet-cli`/`whisper-cli`) still comes from the `whisper.cpp` package, which the backend
  cannot install.

**Measured** (`measurements.md`, "Speech to text on the phone" and "Carlos's task suite"):
- Speech on the phone: Parakeet TDT 0.6B v3 (q4_0, whisper.cpp 1.9's `parakeet-cli`) turns a
  command into text in about a second in 394 MB and finds the language itself; Whisper base takes
  2.8 s in 307 MB and must be told the language; a resident `whisper-server` is no faster. Parakeet
  takes no prompt, so names come as they sound ("Ana" as "Anna"): the contact lookup forgives that.
- The suite: Claude through the host 44 of 44 at a median 2.5 s; DeepSeek through opencode 44 of
  44 at 7.6 s. Local models through Ollama on the laptop's CPU: see the measurements; none is near
  good enough yet.

**Learnt:**
- The phone's sshd refuses port forwarding, so the tunnel this plan named (`ssh -R`) does not reach
  the host. Either the phone's sshd allows forwarding for the person's own key, or the host listens
  on the home network behind its token (and the pairing brings encryption), which is the Workshop's
  pairing in any case.
- The shell's page runs as an Isolated Web App and cannot reach a loopback server: on the phone the
  host's stream goes through the backend, which needs a small relay (the backend is compiled with
  scriptc, so the loop itself stays in the page).
- Small local models fail where a request takes two calls; tools shaped as a person speaks (a name,
  not a number to look up) help them, and the distillation in "The task suite" is what is left.

**On the phone, 2026-12-11:** a development build (`platforms/phone/dev`'s way, 65aa6ca) paired with the
laptop's host over the home network (Settings › AI, the address, the code typed on the computer),
then "set the brightness to 40 percent" went through the backend's relay, the sealed wire and
Claude, and the phone's backlight read 40% (1638 of 4095) 3.5 s after the request. Speech is not
wired on the phone yet: the face offered its text field.

**Carlos speaks, 2026-12-11:** his answer said aloud on the phone in his own voice, a Brazilian
speaking English: the American phonemes (`system/native/carlos-voice`, a C helper over Alpine's espeak-ng and
onnxruntime, Piper's phonemizer ported byte for byte) given the accent tuned by ear with Alan
(`packages/carlos-ai/voice.ts`), a Brazilian Portuguese Piper model speaking them at six times real
time, played by `pw-play`; "The brightness is now at 70%" heard 3.9 s after the request. The
development build carries the helper and its libraries (54 MB); the release wants a package that
depends on Alpine's `onnxruntime` and `espeak-ng`, and the voice as a package of its own.

**Next:** pairing by a QR code instead of an address and a typed code (the host shows it in the
terminal with `@lightstart/qr`, the phone's camera reads it: the address, the host's public key and a
one-time secret, so nothing is typed and the host is known before the first byte); Parakeet for
speech on the phone through the backend; a Clock, so alarms and timers exist; the distillation.

## Open questions

- How far opencode's configuration turns its built-in tools off, for the host.
- The package's name in Light, and when lightcode moves onto it.
- The Store's category: its others are verbs (Play, Read, Make); "AI" may become "Ask".
- Whether `@lightstart/stt` in the page is fast enough on the phone, which would leave whisper.cpp
  out.
- Finding the host without typing its address (mDNS, `_carlos-ai._tcp`), once pairing works.
