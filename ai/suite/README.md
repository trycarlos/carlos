# Carlos's task suite

How well a model operates carlOS's phone through Carlos's tools. Each task is a spoken request in
English or Brazilian Portuguese; the suite runs it against a simulated phone, then checks the state
the turn left and the events it produced. Same tasks, same checks, every model, so their tables can
be compared.

## What it measures

- **The request's outcome, not the model's words**: a task passes when the phone's state is right
  (brightness 40, a message to Ana's number whose text means running late, a task with a parsed
  time) and the tools that ran are right. A few loose checks on the answer's text cover questions
  ("battery 82") and refusals ("unlock", "I can't").
- **The phone's rules, not the model's**: the loop's gate is the real one from `packages/carlos-ai`.
  Behind the lock, personal tools are refused; a message waits for confirmation; the suite answers
  the confirmation from the task's `confirm` value, false for the declined task.
- **The cost of a run**: seconds from the start of the turn to its done, per task; the table shows
  the median and the worst.

The tasks cover one-step device changes, relative ones ("a bit brighter"), mute, status questions,
tasks from a phrase, finding contacts and sending messages, a declined confirmation, reading,
opening apps, two-step requests, behind the lock, an impossible request (there is no alarm tool),
and a shortened contact name that matches one person.

## Run it

```bash
cd ai/suite
node run.ts --models claude
node run.ts --models claude,opencode
node run.ts --models ollama:qwen3:1.7b
node run.ts --models claude --tasks en-brightness-40,pt-volume-10
```

- `claude` and `opencode` start an in-process AI host (`createHost` with `port: 0` and a random
  token) and use `hostModel`. A fresh host session is made per task and closed after it, so tasks
  do not see each other. `opencode` uses `opencode-go/deepseek-v4.1-flash`.
- `ollama:<name>` uses `chatModel` against `http://127.0.0.1:11434/v1`, with the phone running the
  tool loop. A model Ollama does not have is reported by name before any task runs.
- A task taking more than 120 seconds fails as a timeout and its model session is closed.

The table goes to stdout: passed/total, by language, by category, median and worst seconds, and each
failure with its reason. Every row (tools called, answer, seconds, pass and reason) is written as
JSON to `measurements/carlos-suite-<date>-<model>.json` unless `--out <file>` names another path.

## What a pass means

`check(phone, events)` returns `null` for a pass, else a sentence saying what was wrong. A pass says
the model chose the right tool with the right input, the phone's gate let it through as it should,
the state ended as the request asked, and (where it matters) the answer said the right thing. It is
not a judgement of style or speed; those are the table's other columns.

## Test the checks

```bash
node --test test/*.test.ts
```

The tests exercise the simulated phone's actions and run a scripted model through several tasks, one
passing and one failing, so a check that is wrong is caught before it judges a real model.
