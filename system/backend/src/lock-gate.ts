// Check requests and replies separately because the session can lock between them.
import type { MirrorSignal } from "@lightstart/rpc";
import { MODEL_GET, MODEL_QUERY } from "@lightstart/light/model/commands.ts";
import { WHILE_LOCKED_READINGS, readingSignal } from "@carlos/models/device.ts";
import { models } from "@carlos/models/index.ts";
import { lockMarkOf } from "@carlos/models/while-locked.ts";
import { WHILE_LOCKED_EVENTS } from "../contract.ts";
import { recordOf, textOf } from "../host/check.ts";

// Map Light's built-in routes to the declarations that carry their lock policy.
const CHANNEL: Record<string, "worker" | "model"> = { open: "worker", "store.close": "worker", model: "model", "store.count": "model", "store.addMany": "model" };

const MODEL_CHANGED = "modelChanged";

interface Cut {
  fields: readonly string[];
  action: string;
}

type Judgment = "marked" | "unmarked" | Cut;

export interface LockGateParts {
  unlocked: () => boolean;
  declarationOf: (name: string) => object | undefined;
  worker: object;
}

const refusal = (id: string): Record<string, unknown> => ({ kind: "response", id, ok: false, error: { name: "Error", message: "locked" } });

const marked = (declaration: object | undefined): boolean => declaration !== undefined && lockMarkOf(declaration) !== undefined;

const readingMarked = (signal: unknown): boolean => WHILE_LOCKED_READINGS.some((name) => readingSignal(name) === signal);

const eventMarked = (event: unknown): boolean => WHILE_LOCKED_EVENTS.some((name) => name === event);

const cutRow = (row: unknown, fields: readonly string[]): unknown => {
  const record = recordOf(row);
  if (record === null) return row;
  return Object.fromEntries(Object.entries(record).filter(([field]) => field === "id" || fields.includes(field)));
};

const cutRead = (value: unknown, cut: Cut): unknown => {
  if (cut.action === MODEL_GET) return cutRow(value, cut.fields);
  const page = recordOf(value);
  const rows = page?.["rows"];
  return page === null || !Array.isArray(rows) ? value : { ...page, rows: rows.map((row) => cutRow(row, cut.fields)) };
};

export class LockGate {
  private readonly parts: LockGateParts;
  /** Remember which replies need a second check while their requests are in flight. */
  private readonly judged = new Map<string, "unmarked" | Cut>();
  /** Keep one entry per model, regardless of how many changes the page missed. */
  private readonly droppedModels = new Set<string>();

  constructor(parts: LockGateParts) {
    this.parts = parts;
  }

  admits(declaration: object | undefined): boolean {
    return marked(declaration) || this.parts.unlocked();
  }

  enter(frame: unknown, answer: (frame: unknown) => void): boolean {
    const carried = recordOf(frame);
    if (carried === null) return false;
    const kind = carried["kind"];
    // The hello frame carries no value, so check the reply when the mirror sends it.
    if (kind === "hello") return typeof carried["signal"] === "string";
    if (kind === "event") return typeof carried["event"] === "string" && (eventMarked(carried["event"]) || this.parts.unlocked());
    const id = carried["id"];
    const name = carried["name"];
    if (kind !== "request" || typeof id !== "string" || typeof name !== "string") return false;
    const judgment = this.judgmentOf(name, carried["payload"]);
    if (judgment === "marked") return true;
    if (judgment === "unmarked" && !this.parts.unlocked()) {
      answer(refusal(id));
      return false;
    }
    this.judged.set(id, judgment);
    return true;
  }

  leave(frame: unknown): unknown {
    const carried = recordOf(frame);
    if (carried === null) return undefined;
    const kind = carried["kind"];
    if (kind === "mirror") return readingMarked(carried["signal"]) || this.parts.unlocked() ? frame : undefined;
    if (kind === "event") {
      if (eventMarked(carried["event"]) || this.parts.unlocked()) return frame;
      const model = carried["event"] === MODEL_CHANGED ? textOf(recordOf(carried["value"]) ?? {}, "model") : "";
      if (model.length > 0) this.droppedModels.add(model);
      return undefined;
    }
    const id = carried["id"];
    if ((kind !== "response" && kind !== "progress") || typeof id !== "string") return undefined;
    const judgment = this.judged.get(id);
    if (judgment === undefined) return frame;
    if (kind === "response") this.judged.delete(id);
    if (this.parts.unlocked()) return frame;
    if (kind === "progress") return undefined;
    if (judgment === "unmarked") return refusal(id);
    return carried["ok"] === true ? { ...carried, value: cutRead(carried["value"], judgment) } : frame;
  }

  /** On unlock, send current readings and one refresh notice for each changed model. */
  replay(readings: Record<string, { signal: MirrorSignal<unknown> }>): unknown[] {
    const values = Object.entries(readings)
      .filter(([signal]) => !readingMarked(signal))
      .map(([signal, entry]) => ({ kind: "mirror", signal, value: entry.signal.peek() }));
    const notices = [...this.droppedModels].map((model) => ({ kind: "event", event: MODEL_CHANGED, value: { model, action: "sync" } }));
    this.droppedModels.clear();
    return [...values, ...notices];
  }

  private judgmentOf(name: string, payload: unknown): Judgment {
    const channel = CHANNEL[name];
    if (channel === "worker") return marked(this.parts.worker) ? "marked" : "unmarked";
    if (channel === "model") {
      const request = recordOf(payload) ?? {};
      const action = textOf(request, "action");
      const model = Object.values(models).find((entry) => entry.name === textOf(request, "model"));
      const fields = model === undefined ? undefined : lockMarkOf(model);
      const read = name === "model" && (action === MODEL_GET || action === MODEL_QUERY);
      return fields !== undefined && read ? { fields, action } : "unmarked";
    }
    return marked(this.parts.declarationOf(name)) ? "marked" : "unmarked";
  }
}
