/**
 * @file The suite's runner: for each model and each task, a fresh simulated phone, one turn, its
 * events, the task's check, and a row of results. Claude and opencode run on an in-process AI host,
 * a fresh session per task; ollama runs through an OpenAI-style chat endpoint over the phone's own
 * loop. It prints a table and writes every row as JSON.
 *
 * Usage: node run.ts --models claude,opencode [--tasks <ids>] [--out <file>]
 */
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chatModel, hostModel, runTurn, TOOLS } from "../../packages/carlos-ai/index.ts";
import type { Model, TurnEvent } from "../../packages/carlos-ai/index.ts";
import { createHost } from "../host/server.ts";
import { DEFAULT_OPENCODE_MODEL, SERVER_NAME, startHostAgent } from "../host/factory.ts";
import { SimulatedPhone } from "./phone.ts";
import { judge, TASKS } from "./tasks.ts";
import type { SuiteTask } from "./tasks.ts";

/** One tool call a turn made, as the row records it. */
interface ToolCall {
  tool: string;
  input: unknown;
  status: string;
}

/** One task's result. */
interface Row {
  id: string;
  lang: string;
  category: string;
  text: string;
  locked: boolean;
  confirm: boolean;
  passed: boolean;
  reason: string | null;
  seconds: number;
  tools: ToolCall[];
  answer: string;
}

/** The counts a table shows. */
interface Tally {
  passed: number;
  total: number;
}

/** A model's whole run. */
interface ModelResult {
  model: string;
  rows: Row[];
  summary: {
    passed: number;
    total: number;
    byLanguage: Record<string, Tally>;
    byCategory: Record<string, Tally>;
    medianSeconds: number;
    worstSeconds: number;
  };
}

/** A model ready to answer tasks, and how to end it. */
interface ModelRunner {
  name: string;
  modelForTask(): Promise<Model>;
  close(): Promise<void>;
}

const TIMEOUT_MS = 120_000;
const OLLAMA_URL = "http://127.0.0.1:11434/v1";
/** The repository's own `measurements/`, however the runner is started. */
const MEASUREMENTS_DIR = fileURLToPath(new URL("../../measurements/", import.meta.url));

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/** The joined text of a turn's answer events, as the model wrote it. */
const answerOf = (events: TurnEvent[]): string =>
  events
    .filter((event): event is Extract<TurnEvent, { type: "text" }> => event.type === "text")
    .map((event) => event.text)
    .join("")
    .trim();

/** The tool calls a turn made, each once, with the status it ended on. */
const callsOf = (events: TurnEvent[]): ToolCall[] =>
  events
    .filter((event): event is Extract<TurnEvent, { type: "step" }> => event.type === "step")
    .filter((step) => step.status !== "running")
    .map((step) => ({ tool: step.tool, input: step.input, status: step.status }));

/** A name safe in a file name. */
const safeName = (name: string): string => name.replace(/[^a-zA-Z0-9._-]+/g, "-");

/** Ask Ollama's own list whether it has the model, so a missing one is named clearly. */
const checkOllamaModel = async (model: string): Promise<void> => {
  let response: Response;
  try {
    response = await fetch("http://127.0.0.1:11434/api/tags");
  } catch {
    return;
  }
  if (!response.ok) return;
  const body = recordOf(await response.json());
  const listed = Array.isArray(body["models"]) ? body["models"] : [];
  const names = listed.map((entry) => {
    const name = recordOf(entry)["name"];
    return typeof name === "string" ? name : "";
  });
  if (!names.includes(model) && !names.includes(model + ":latest")) {
    throw new Error(`Ollama has no model "${model}" (its list has ${names.length === 0 ? "none" : names.join(", ")})`);
  }
};

/** Build the runner for one model name from the command line. */
const createRunner = async (name: string): Promise<ModelRunner> => {
  if (name === "claude" || name === "opencode") {
    const token = randomBytes(32).toString("hex");
    const host = await createHost({ token, start: startHostAgent, port: 0, serverName: SERVER_NAME });
    return {
      name,
      async modelForTask() {
        return hostModel({
          url: host.url,
          token,
          agent: name,
          ...(name === "opencode" ? { model: DEFAULT_OPENCODE_MODEL } : {}),
          fetch: globalThis.fetch,
        });
      },
      async close() {
        await host.close();
      },
    };
  }
  if (name.startsWith("ollama:")) {
    const model = name.slice("ollama:".length);
    if (model.length === 0) throw new Error("ollama: needs a model name, e.g. ollama:qwen3:1.7b");
    await checkOllamaModel(model);
    return {
      name,
      async modelForTask() {
        return chatModel({ url: OLLAMA_URL, model, fetch: globalThis.fetch, ...(model.startsWith("qwen3") ? { systemSuffix: "/no_think" } : {}) });
      },
      async close() {
        return;
      },
    };
  }
  throw new Error(`unknown model "${name}" (use claude, opencode or ollama:<name>)`);
};

/** One `next()` raced against the task's remaining time. */
const raceNext = async (
  iterator: AsyncIterator<TurnEvent>,
  ms: number,
): Promise<{ kind: "next"; result: IteratorResult<TurnEvent> } | { kind: "timeout" } | { kind: "error"; error: unknown }> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<{ kind: "timeout" }>((resolve) => {
    timer = setTimeout(() => resolve({ kind: "timeout" }), Math.max(0, ms));
  });
  const next = iterator
    .next()
    .then((result) => ({ kind: "next" as const, result }))
    .catch((error) => ({ kind: "error" as const, error }));
  const outcome = await Promise.race([next, timeout]);
  if (timer !== undefined) clearTimeout(timer);
  return outcome;
};

/** Run one task against a fresh phone and one model, answering its row. */
const runTask = async (task: SuiteTask, model: Model): Promise<Row> => {
  const phone = new SimulatedPhone();
  const events: TurnEvent[] = [];
  const started = Date.now();
  let timedOut = false;
  const turn = runTurn({
    text: task.text,
    model,
    tools: TOOLS,
    env: phone,
    locked: task.locked === true,
    confirm: async () => task.confirm !== false,
  });
  const iterator = turn[Symbol.asyncIterator]();
  const deadline = started + TIMEOUT_MS;
  try {
    for (;;) {
      const outcome = await raceNext(iterator, deadline - Date.now());
      if (outcome.kind === "timeout") {
        timedOut = true;
        break;
      }
      if (outcome.kind === "error") throw outcome.error;
      if (outcome.result.done) break;
      events.push(outcome.result.value);
    }
  } catch (error) {
    events.push({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
  const seconds = (Date.now() - started) / 1000;
  if (timedOut) {
    try {
      await model.close?.();
    } catch {
      // the turn is already over as far as the suite is concerned
    }
    void iterator.return?.();
  }
  const reason = timedOut ? `timed out after ${Math.round(seconds)} s` : judge(task, phone, events);
  return {
    id: task.id,
    lang: task.lang,
    category: task.category,
    text: task.text,
    locked: task.locked === true,
    confirm: task.confirm !== false,
    passed: reason === null,
    reason,
    seconds: Math.round(seconds * 100) / 100,
    tools: callsOf(events),
    answer: answerOf(events),
  };
};

/** The tally summaries a table shows. */
const summarise = (rows: Row[]): ModelResult["summary"] => {
  const byLanguage: Record<string, Tally> = {};
  const byCategory: Record<string, Tally> = {};
  const add = (group: Record<string, Tally>, key: string, passed: boolean): void => {
    const tally = group[key] ?? { passed: 0, total: 0 };
    tally.total += 1;
    if (passed) tally.passed += 1;
    group[key] = tally;
  };
  for (const row of rows) {
    add(byLanguage, row.lang, row.passed);
    add(byCategory, row.category, row.passed);
  }
  const times = rows.map((row) => row.seconds).sort((a, b) => a - b);
  const middle = Math.floor(times.length / 2);
  const median = times.length === 0 ? 0 : times.length % 2 === 1 ? (times[middle] ?? 0) : ((times[middle - 1] ?? 0) + (times[middle] ?? 0)) / 2;
  return {
    passed: rows.filter((row) => row.passed).length,
    total: rows.length,
    byLanguage,
    byCategory,
    medianSeconds: Math.round(median * 100) / 100,
    worstSeconds: times.length === 0 ? 0 : (times[times.length - 1] ?? 0),
  };
};

/** Run every selected task against one model. */
const runModel = async (runner: ModelRunner, selected: SuiteTask[]): Promise<ModelResult> => {
  const rows: Row[] = [];
  for (const task of selected) {
    const model = await runner.modelForTask();
    try {
      rows.push(await runTask(task, model));
    } finally {
      try {
        await model.close?.();
      } catch {
        // a session already ended by a timeout needs no second close
      }
    }
  }
  return { model: runner.name, rows, summary: summarise(rows) };
};

const tallyLine = (group: Record<string, Tally>): string =>
  Object.keys(group)
    .sort()
    .map((key) => `${key} ${group[key]?.passed ?? 0}/${group[key]?.total ?? 0}`)
    .join(", ");

/** Print one model's table and its failures. */
const printModel = (result: ModelResult): void => {
  const { summary } = result;
  process.stdout.write(`\nmodel: ${result.model}\n`);
  process.stdout.write(`  total: ${summary.passed}/${summary.total} passed\n`);
  process.stdout.write(`  by language: ${tallyLine(summary.byLanguage)}\n`);
  process.stdout.write(`  by category: ${tallyLine(summary.byCategory)}\n`);
  process.stdout.write(`  time: median ${summary.medianSeconds} s, worst ${summary.worstSeconds} s\n`);
  const failures = result.rows.filter((row) => !row.passed);
  if (failures.length === 0) {
    process.stdout.write("  no failures\n");
    return;
  }
  process.stdout.write("  failures:\n");
  for (const row of failures) process.stdout.write(`    ${row.id}: ${row.reason ?? "failed"}\n`);
};

interface Args {
  models: string[];
  tasks?: string[];
  out?: string;
}

const parseArgs = (argv: string[]): Args => {
  let models: string[] = [];
  let tasks: string[] | undefined;
  let out: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const value = (): string => {
      const next = argv[index + 1];
      if (next === undefined) throw new Error(`${String(arg)} needs a value`);
      index += 1;
      return next;
    };
    if (arg === "--models") models = value().split(",").map((item) => item.trim()).filter((item) => item.length > 0);
    else if (arg === "--tasks") tasks = value().split(",").map((item) => item.trim()).filter((item) => item.length > 0);
    else if (arg === "--out") out = value();
    else if (arg === "--help" || arg === "-h") {
      process.stdout.write("usage: node run.ts --models claude,opencode [--tasks <ids>] [--out <file>]\n");
      process.exit(0);
    } else throw new Error(`unknown argument "${String(arg)}"`);
  }
  if (models.length === 0) throw new Error("--models names at least one model");
  return { models, tasks, out };
};

const main = async (): Promise<void> => {
  const args = parseArgs(process.argv.slice(2));
  let selected = TASKS;
  if (args.tasks !== undefined) {
    const wanted = new Set(args.tasks);
    selected = TASKS.filter((task) => wanted.has(task.id));
    for (const id of wanted) {
      if (!TASKS.some((task) => task.id === id)) process.stderr.write(`no task "${id}"\n`);
    }
    if (selected.length === 0) throw new Error("no task matched --tasks");
  }

  const date = new Date().toISOString().slice(0, 10);
  const results: ModelResult[] = [];
  for (const name of args.models) {
    let runner: ModelRunner;
    try {
      runner = await createRunner(name);
    } catch (error) {
      process.stderr.write(`model ${name}: ${error instanceof Error ? error.message : String(error)}\n`);
      continue;
    }
    try {
      const result = await runModel(runner, selected);
      results.push(result);
      printModel(result);
      if (args.out === undefined) {
        const file = join(MEASUREMENTS_DIR, `carlos-suite-${date}-${safeName(name)}.json`);
        await mkdir(MEASUREMENTS_DIR, { recursive: true });
        await writeFile(file, JSON.stringify({ date, models: [result] }, null, 2) + "\n");
        process.stdout.write(`  wrote ${file}\n`);
      }
    } finally {
      await runner.close();
    }
  }

  if (args.out !== undefined) {
    await writeFile(args.out, JSON.stringify({ date, models: results }, null, 2) + "\n");
    process.stdout.write(`\nwrote ${args.out}\n`);
  }
  if (results.length === 0) process.exitCode = 1;
};

void main().catch((error: unknown) => {
  process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
