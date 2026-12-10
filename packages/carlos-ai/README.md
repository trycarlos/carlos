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
  session across turns; `chatModel` speaks OpenAI-style chat completions with tools and runs the
  tool loop here, at most eight rounds. `SYSTEM_PROMPT` is Carlos's one prompt.
- `loop.ts`: `runTurn({ text, model, tools, env, locked, confirm })` streams `heard`, `step`,
  `confirm`, `text`, `done` (with the turn's last `undo`) and `error`.

Node runs the TypeScript directly (25 and later, erasable syntax only). `pnpm test` runs
`node --test test/*.test.ts`.
