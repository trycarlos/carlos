# @carlos/ai

The pure parts of Carlos, carlOS's assistant: no device, no page, no network of its own. The shell
supplies the `Environment`, the `fetch` and the person's tap; this package supplies the tools, the
rule, the models and the loop.

- `tools.ts`: `TOOLS`, the registry. Each tool is `{ name, description, inputSchema, risk, personal,
  run(env, input) }`. `risk` is `"none"` or `"confirm"`; `personal` marks what waits for the PIN:
  the person's data, and what a stranger holding the locked phone could not already do (open an
  app, list them, turn the radios or blocking off, which is how a phone is hidden from its owner). `Environment` is the integrator's side: `act(action, payload)`
  for the shell's actions, `contacts`, `apps`, `openApp`, `readings`. `validateInput` checks an input
  against the small JSON Schema subset; `runTool` validates and runs, answering an error outcome
  rather than throwing.
- `policy.ts`: `gate(tool, { locked })` answers `"run"`, `"confirm"` or `"refuse"`. Behind the lock a
  personal tool refuses; a tool that cannot be undone confirms; everything else runs.
- `models.ts`: `Model`, whose `turn(text, tools, runTool)` streams `text`, `done` and `error`, plus
  an `answeredBy` for the sheet. `hostModel` speaks the AI host's NDJSON protocol and keeps one
  session across turns; `pairedHostModel` speaks the same protocol over Noise KK, sealing the turn,
  each streamed line and each tool result with the keys pairing left, and reopening a session the
  host forgot once; `chatModel` speaks OpenAI-style chat completions with tools and runs the tool
  loop here, at most eight rounds. `SYSTEM_PROMPT` is Carlos's one prompt.
- `pairing.ts`: `pairWithHost({ url, name, staticKey, fetch })` runs the phone's Noise XX side over
  the three `/v2/pair/*` requests, answers `{ code, waitUntilPaired(signal?) }`, and polls
  `/v2/pair/status` until the host accepts, then resolves with `{ hostKey, hostName, phoneId, url }`
  (or rejects with a plain message when it refuses or expires). `pairWithLink({ link, name,
  staticKey, fetch })` reads a `carlos-pair:1` QR link and runs the phone's Noise IK side over one
  `/v2/pair/qr` request, resolving with the same `{ hostKey, hostName, phoneId, url }` (or rejecting
  with the link's or the host's message).
- `loop.ts`: `runTurn({ text, model, tools, env, locked, confirm })` streams `heard`, `step`,
  `confirm`, `text`, `done` (with the turn's last `undo`) and `error`.

Node runs the TypeScript directly (25 and later, erasable syntax only). `pnpm test` runs
`node --test test/*.test.ts`.

## Carlos's voice

`voice.ts`: English said with a Brazilian accent by Carlos's voice, a Brazilian Portuguese Piper
model (made from rhasspy/piper-voices' `pt_BR-cadu-medium`). A sentence is phonemized as American English (espeak-ng, `en-us`), then
`brazilianAccent` turns each sound English has and Portuguese lacks into the one a Brazilian says (θ
and ð as t and d, æ as é, the English r as the tap, h as the "rr", the flapped t as t), and adds the
accent's "i" after a final stop with "ti" and "di" said "tchi" and "dji". `phonemeIds` gives Piper the
ids its voice reads (start, pad, each phoneme and a pad, end). The cases in
`test/fixtures/voice-golden.json` are the sentences Alan tuned it on by ear.
