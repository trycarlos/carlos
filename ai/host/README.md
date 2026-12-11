# `carlos-ai-host`

The AI host: a small Node program on the person's own computer that runs a coding agent — Claude
Code (`claude -p`) or opencode (`opencode acp`) — on their own subscription, and gives that agent
the phone's tools. The agent's tool calls are relayed over HTTP to the phone, which runs them and
answers; the host never sees a key and the agent sees no tool but the phone's.

It is built on [`@lightstart/agents`](../../../light/packages/agents), which starts the agent
process and serves the phone's tools to it over a local MCP server.

## Start it

```bash
cd ai/host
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
[`docs/ai.md`](../../docs/ai.md#the-wire-version-2): pairing is Noise IK when the phone scans the
QR code (Noise XX with a typed code), a conversation Noise KK, and each turn, result, cancel and
close is sealed with the session's keys. What it protects: the requests, the answers, the phone's
tools and their results, and the host's agents, which no one else on the network can drive. It does
not hide that the phone talks to the computer, or how much.

With `--lan` the v2 endpoints answer on the home network, while the v1 endpoints (the token, for a
page on this computer) answer only requests from `127.0.0.1` or `::1`, refusing anything else with
403 whatever the token.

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
| `POST /v1/cancel` | `{ ok: true }`, cancels the session's current turn |
| `POST /v1/close` | `{ ok: true }`, closes the session's agent process |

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

## Tests

```bash
pnpm test                                  # node --test test/*.test.ts
LIGHT_LIVE=1 node --test test/live.test.ts # the person's own Claude Code subscription
```

The protocol tests inject a scripted agent: the token, a turn's stream and its tool call, the
result releasing it, session reuse and replacement, cancel, a closed connection, the 409, and the
timeout. The pairing and session tests play the phone on `@carlos/pair` over real HTTP: the closed
window, a right, wrong and expired code, an unknown phone, a sealed turn and its result, a replayed
result, a tampered body, and the loopback check. The live test starts the real host and runs one
short Claude turn that calls `set_brightness`, answering it as the phone would.
