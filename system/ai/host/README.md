# `carlos-ai-host`

The AI host: a small Node program on the person's own computer that runs a coding agent — Claude
Code (`claude -p`) or opencode (`opencode acp`) — on their own subscription, and gives that agent
the phone's tools. The agent's tool calls are relayed over HTTP to the phone, which runs them and
answers; the host never sees a key and the agent sees no tool but the phone's.

It is built on [`@lightstart/agents`](../../../../light/packages/agents), which starts the agent
process and serves the phone's tools to it over a local MCP server.

## Start it

```bash
cd system/ai/host
pnpm install
pnpm start                   # or: node main.ts
node main.ts --port 8765     # the default port
node main.ts --lan --pair    # the home network, and a pairing window open at start
```

On start it prints its address and the path of its token file, never the token. With `--lan` it also
prints the home-network addresses the phone can type:

```
carlOS AI host listening on http://127.0.0.1:8765
home network: http://192.168.1.20:8765
token file: /home/you/.config/carlos-ai-host/token
```

The token is `CARLOS_AI_HOST_TOKEN` from the environment when set; otherwise it is read from
`~/.config/carlos-ai-host/token`, created on first start with 32 random bytes as hex and mode 0600.

The host listens on `127.0.0.1` by default; `--lan` also binds `0.0.0.0` for the home network, where
only the v2 endpoints answer. For the v1 token while testing without pairing, put the host on the
phone's own loopback with a reverse tunnel over the ssh host you have for the phone:

```bash
ssh -R 8765:127.0.0.1:8765 pmos-wifi
```

The phone then reaches the host at `http://127.0.0.1:8765` with the token in
`Authorization: Bearer <token>` (copy the token file to the phone, or read it there by hand; never
put it in the repository).

Logins: the person signs in to Claude Code and to opencode as usual, with each CLI. The host passes
no key. opencode's free default model never answers, so the host names
`opencode-go/deepseek-v4.1-flash` unless the turn names another model.

## Pairing a phone

The phone reaches the host over the home network only after the two are paired, and every exchange
after that is encrypted and authenticated. Start the host with the pairing window open (it closes
after one successful pairing or five minutes):

```bash
node main.ts --lan --pair
```

It prints the home-network addresses, then a QR code of a one-time pairing link and the same link
as text. On the phone, Settings › AI › Pair a computer, scan the code (or paste the link); the host
prints `Paired with Pixel.` The link is good for one pairing inside the window. `--pair` needs
`--lan`, because a phone cannot reach `127.0.0.1`.

Without a camera, the address and a typed code still work. Type the address the host printed and
let the phone and the host show a six-digit code, then type the phone's on the computer when the
host asks:

```
Phone 'Pixel' wants to pair. Type the code it shows: 123456
Paired with Pixel.
```

The host keeps its own X25519 key in `~/.config/carlos-ai-host/host-key.json` (mode 0600, the
directory 0700) and the paired phones in `~/.config/carlos-ai-host/phones.json` (mode 0600). The
host's key is never printed.

```bash
node main.ts phones        # id, name and date of each paired phone
node main.ts forget <id>   # remove one
```

Neither command starts the server. The protocol is "The wire, version 2" in
[`docs/ai.md`](../../../docs/ai.md#the-wire-version-2): pairing is Noise IK when the phone scans the
QR code (Noise XX with a typed code), a conversation Noise KK, and each turn, result, cancel and
close is sealed with the session's keys. What it protects: the requests, the answers, the phone's
tools and their results, and the host's agents, which no one else on the network can drive. It does
not hide that the phone talks to the computer, or how much.

With `--lan` the v2 endpoints answer on the home network, while the v1 endpoints (the token, for a
page on this computer) answer only requests from `127.0.0.1` or `::1`, refusing anything else with
403 whatever the token.

The pairing paths (`/v2/pair/*`) answer only requests whose source address is loopback or a
private address (`10/8`, `172.16/12`, `192.168/16`, `169.254/16`, `fc00::/7`, `fe80::/10`, and
IPv4-mapped forms of those); any other source is refused with 403 `pairing is only on the home
network` before any pairing work. The sealed session routes (`/v2/session`, `/v2/turn`,
`/v2/sessions`, `/v2/tasks`, `/v2/links`, `/v2/endpoints` and their siblings) still answer from
anywhere.

## The internet path

For a computer reached from outside the home network, the owner puts the external port and the
zone in `~/.config/carlos-ai-host/internet.json` (mode 0600; the config directory is
`CARLOS_AI_HOST_CONFIG` when set):

```json
{ "zone": "trycarlos.dev", "port": 8765 }
```

The `name` is optional. When it is missing, the host picks a random name once: eight lowercase
letters and digits from the cryptographic source, `<random>.<zone>` (for example
`k7q2xh9m.trycarlos.dev`), and writes it back into `internet.json` (0600). A configured `name` is
kept as it is. The name is random and not guessable, and the record is DNS-only, so no certificate
names it.

The Cloudflare API token is `cloudflare-token` in the same directory (0600): it is read, never
logged and never sent to a phone. When both files exist, the host runs a DNS updater at start and
every five minutes: it reads the home's public IPv4 from two HTTPS echo services (the first answer
that parses as an IPv4 wins), finds the zone id by name and the `A` record by name and type through
Cloudflare's API v4, and creates or updates that record DNS-only (`proxied: false`, TTL 120) when
the address differs. It logs one line per change or failure, never the token. Missing
`cloudflare-token` means no updater.

The internet address `http://<name>:<port>` reaches phones inside the sealed channel: it is in
the pairing completion (`/v2/pair/status` when paired, and the QR pairing reply) and in the sealed
`POST /v2/endpoints` op (`{ session, m: seal({}) }` → `{ m: seal({ internet }) }`, `""` when the
host has none), so phones paired earlier learn it on their next successful home request.

## Protocol

Everything is HTTP on `127.0.0.1`, every request with `Authorization: Bearer <token>` (401
otherwise). Bodies are JSON, at most 1 MB; malformed JSON answers 400 with a message.

A page on this computer (`http://localhost` or `http://127.0.0.1`, any port: the shell's demo in a
tab) may call the host across origins; it answers their preflight and names them in
`Access-Control-Allow-Origin`. Any other origin gets no such header, so a browser refuses it.

| Request | Answer |
|---|---|
| `GET /v1/health` | `{ ok: true, name: <host name>, agents: ["claude", "opencode"] }` |
| `POST /v1/turn` | NDJSON, one event per line, until the turn ends |
| `POST /v1/result` | `{ ok: true }`, or 404 when no such call waits |
| `POST /v1/tools` | `{ ok: true }`, replaces the session's tool list, or 404 when no such session |
| `POST /v1/tasks` | `{ ok: true, projects }`, `{ ok: true, tasks }` or `{ ok: true, task }`, or `{ ok: false, message }` |
| `POST /v1/links` | `{ ok: true, links }`, `{ ok: true, link }` or `{ ok: true, type, data }`, or `{ ok: false, message }` |
| `POST /v1/sessions` | `{ ok: true, computer, sessions, requests, generatedMs }`, `{ ok: true, revision, seq, rows, hasMore, lastRowId }`, `{ ok: true, delivered, queued, why }`, `{ ok: true, answer: { ok, why } }`, or `{ ok: false, message }` |
| `POST /v2/sessions` | The same request and answer sealed in the session |
| `POST /v2/session-notices` | [Session notices](#session-notices) for a locked phone |
| `POST /v1/cancel` | `{ ok: true }`, cancels the session's current turn |
| `POST /v1/close` | `{ ok: true }`, closes the session's agent process |

### Endpoints

`POST /v2/endpoints` takes `{ session, m: seal(JSON of {}) }` and answers
`{ m: seal(JSON of { internet: "<url>" | "" }) }` inside the paired phone's Noise KK session.
`/v1/endpoints` does not exist.

### A turn

`POST /v1/turn` takes:

```json
{
  "session": "optional id from an earlier turn",
  "agent": "claude",
  "model": "optional",
  "text": "Set the brightness to 40 percent.",
  "tools": [{ "name": "set_brightness", "description": "…", "inputSchema": { "type": "object" } }],
  "system": "optional system prompt"
}
```

It answers `200` with `Content-Type: application/x-ndjson` and these events, flushed as they
happen:

```json
{"type":"session","session":"<id>"}
{"type":"text","text":"Turning it down."}
{"type":"call","id":"<host call id>","name":"set_brightness","input":{"level":40}}
{"type":"tool","id":"<agent's id>","name":"…","input":{}}
{"type":"tool-result","id":"<agent's id>","text":"…","isError":false}
{"type":"done","stop":"end_turn"}
```

- The first event is always `session`: the id the phone names on later turns, cancels, closes and
  results. It is new unless the request named a live session.
- `call` is the one the phone must act on. `id` is the host's own, `name` is the plain tool name
  the phone gave (the MCP prefix the agent added is stripped). The host waits for the phone's
  `POST /v1/result` with that id before answering the agent.
- `tool` and `tool-result` are the agent's own events, forwarded as information.
- The last event is `done` with a stop reason, or `error` with a message.
- If the request's connection closes before the turn ends, the turn is cancelled.

### The phone's answer

```json
{ "session": "<id>", "id": "<call id>", "text": "Brightness is 40%.", "isError": false }
```

A pending call waits at most 120 seconds, then the agent is told `"The phone did not answer"` as an
error result.

### Sessions

One agent process per session id, kept across turns while the agent, its model, the tool list
(names and schemas) and the system prompt stay the same. A change starts a new process under the
same id. One turn runs at a time per session; a second `POST /v1/turn` while one runs answers 409.
A session idle for ten minutes is closed.

### Changing the tools mid-turn

A page on the phone registers and removes WebMCP tools while a turn runs, so the phone can replace
the list without starting another turn: `POST /v1/tools` (or sealed `POST /v2/tools` with the
paired phone) takes `{ session, tools }` and answers `{ ok: true }`; an unknown session answers 404.
The host calls `updateTools` on the running agent session when it has it (`@lightstart/agents`), so
the agent keeps the conversation and is told the list changed. Until Light has it, the fallback
updates the session's spec and the next turn starts a new process with the new list; that fallback
goes when Light has `updateTools`.

## lightcode's tasks and links

`POST /v1/tasks` and sealed `POST /v2/tasks` on a paired phone forward task requests to lightcode's
hub on the same computer. The body is one object whose `op` names the call: `projects` lists the
projects, `list` lists every task or one project's when `project` is given, `add` adds a task with
`project` and `title`, and `update` changes the task `id` in `project`. `add` takes `due`, `hasTime`,
`kind`, `link` and `note`, and `update` takes `state`, `title`, `due`, `hasTime` and `note`. Add and
update send `by: "carlos"`, and add also sends `source: "carlos"`. The host refuses an unknown op or
a field of the wrong type with 400 and a message. The answer is `{ ok: true, projects }`,
`{ ok: true, tasks }` or `{ ok: true, task }`, or `{ ok: false, message }` with the hub's own
message when the hub refuses the request.

`POST /v1/links` and sealed `POST /v2/links` forward link requests the same way. The body's `op` is
`list`, `add`, `update`, `remove` or `cover`. `list` answers `{ ok: true, links }` with the latest
revision of each link, newest first. Each link record carries `id`, `rev`, `url`, `title`,
`description`, `image`, `siteName`, `cover`, `fetchedMs`, `notes`
(each `{ id, text, createdMs, updatedMs }`), `tags`, `list`, `state`, `by`, `source`, `createdMs`
and `updatedMs`. `add` takes `url` and optionally `title`, `note`, `tags` and `list`, and answers
`{ ok: true, link }`. `update` takes `id` and optionally `url`, `title`, `tags`, `list`, `state`,
`addNote`, `editNote` (`{ id, text }`) and `removeNote`, where `state` is `unread`, `read` or
`archived`, and answers `{ ok: true, link }`. `remove` takes `id` and answers `{ ok: true, id }`,
or 404 with the hub's message when no link has that id. Add, update and remove send `by: "carlos"`,
and add also sends `source: "carlos"`. Unknown fields are dropped. The host refuses an unknown op,
an invalid state, tags that are not an array of strings, a malformed `editNote` or a field of the
wrong type with 400 and a message, and answers 503 when the hub is down. `cover` takes a link `id`
and answers `{ ok: true, type, data }`, with the cover's bytes as base64 and its content type. A
link without a cover answers 400 with a clear message, and a cover over 2 MB is refused.

The host reads lightcode's hub state from `<root>/hub/hub.json`, where `<root>` is
`$LIGHTCODE_HOME` when set and `~/.lightcode` otherwise, and probes `/api/state` with the token in
that file. When no hub answers and `lightcode` is on `PATH`, the host starts `lightcode --hub` on
demand and waits for the state file and `/api/state` to answer. The hub listens on the loopback
only, so the phone never reaches it directly; the host makes every hub call on the loopback.

## Session notices

A sealed `snapshot` reply on `/v2/sessions` advertises `notices: true`.
The phone can then send `POST /v2/session-notices` with the same session ID and the
sealed word `notices`. The host reads `/api/sessions` and `/api/requests` from a running
Lightcode hub. It never starts the hub for this check.

The sealed reply contains `ok: true` and two lists.

| List | Fields in each entry |
|---|---|
| `sessions` | `key`, `state`, `turns` |
| `requests` | `session`, `id` |

The host returns 400 for an invalid message or any other operation, 404 for an unknown session
and 503 if the hub cannot supply both lists. The phone waits for unlock before it can
[use the full relay](../../services/identity/docs/interface.md#paired-computer-notices).

## lightcode's sessions

`POST /v1/sessions` and sealed `POST /v2/sessions` on a paired phone forward lightcode's session
queries and actions to the hub on the same computer. The body is one object with `op`:

- `snapshot` (optional integer `ended` 0 to 100 and `limit` 1 to 500) returns
  `{ ok: true, computer: { name }, sessions, requests, limits, generatedMs }`, merging the hub's
  live and recently recorded sessions with its open requests and each agent's last reported
  rate-limit windows (`{ agent, fiveHour: { usedPercent, resetsAt }, sevenDay: { usedPercent, resetsAt }, updatedMs }`;
  `usedPercent` is -1 when unknown and `resetsAt` is epoch seconds, 0 when unknown). Malformed
  limit entries are dropped.
- `rows` (`target`, optional `before` cursor and `limit` 1 to 200) returns
  `{ ok: true, revision, seq, rows, hasMore, lastRowId }`, the bounded normalized transcript rows
  for a live session's control endpoint or an ended session's record.
- `send` (`target`, `text` of 1 to 16000 characters) forwards `{ target, text }` to the hub's
  `/api/user` and returns `{ ok: true, delivered, queued, why }`.
- `answer` (`target`, `id`, optional `state` `answered` or `cancelled`, `choice`, `answers` of up
  to 50 `{ question, labels, text }` objects, `message`) forwards a `RequestAnswer` with `answers`
  as JSON text to the hub's `/api/answer` and returns `{ ok: true, answer: { ok, why } }`; the hub
  fills its own token and the host never accepts one from the phone.
- `approval` (`target`, `mode` `ask`, `auto`, `plan` or `full`) forwards `{ target, mode }` to the
  hub's `/api/approval` and returns `{ ok: true, answer: { ok, why } }`; a hub refusal keeps its
  status and message (an unknown target 404 `{ ok: false, message }`). Each session summary in the
  snapshot carries the hub's `approval` (`ask`, `auto`, `plan`, `full` or empty when unknown).

- `start` (`folder?`, `prompt?`, `agent?`, `resume?`, `assistant?`) starts a lightcode session or
  the user's assistant on the computer by forwarding a `DispatchRequest` to the hub's `/api/dispatch`
  and answers `{ ok: true, started, pid, why }`. Unless `assistant` is true, `folder` must be an
  absolute path to an existing directory inside the computer's home folder (others are refused with
  a clear message); `agent` is `claude`, `codex`, `opencode`, `light-agent` or empty; `resume` is a
  session id of at most 300 characters; and `prompt` is at most 16000 characters like `send`'s text.

Unknown ops and fields of the wrong type or out of bounds are refused with 400 and a message; the
hub's own refusal keeps its status and message (an unknown target 404, for example), and a hub that
is not running or does not answer is 503. No hub token or address reaches the phone.

## Tests

```bash
pnpm test                                  # node --test test/*.test.ts
LIGHT_LIVE=1 node --test test/live.test.ts # the person's own Claude Code subscription
```

The protocol tests inject a scripted agent: the token, a turn's stream and its tool call, the
result releasing it, session reuse and replacement, cancel, a closed connection, the 409, and the
timeout. The pairing and session tests play the phone on `@carlos/pair` over real HTTP: the closed
window, a right, wrong and expired code, an unknown phone, a sealed turn and its result, a replayed
result, a tampered body, and the loopback check. The tasks and links tests run the routes against a
fake hub: every operation, the fields sent and dropped, a sealed request, note changes, cover bytes
and their refusals, bad requests and a hub that is down. The live test starts the real host and runs
one short Claude turn that calls `set_brightness`, answering it as the phone would. The sessions
tests run snapshot, rows, send, answer, start and approval through `/v1/sessions` and sealed
`/v2/sessions` against a fake hub: fields sent and dropped, the limits passed through with
malformed entries dropped, malformed bodies, hub refusals, a hub down or starting on demand, an
unpaired phone, and no hub token in an answer.
