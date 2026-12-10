/**
 * @file How much memory each open app's site holds: Chromium's own processes, mapped to the sites
 * they serve by a short memory-infra trace over the backend's DevTools connection, then read from
 * /proc. The switcher asks for it when it opens and while it stays open; nothing polls it.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Cdp } from "./cdp.ts";
import type { AppMemory, ProcessMemoryReading } from "../contract.ts";

const KIB = 1024;
const REFRESH_MS = 30000;
const TRACE_MS = 1500;

/** A CDP event as the trace carries it: only the fields this file reads. */
type TraceEvent = Record<string, unknown>;

const recordOf = (value: unknown): Record<string, unknown> => {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
};

/** The first http(s) or isolated-app URL in a process label, as its origin; "" for none. */
const siteIn = (text: string): string => {
  const isolated = /isolated-app:\/\/[^\s,\]]+/.exec(text);
  if (isolated !== null) {
    const rest = (isolated[0] ?? "").slice("isolated-app://".length);
    const slash = rest.indexOf("/");
    return "isolated-app://" + (slash >= 0 ? rest.slice(0, slash) : rest);
  }
  const match = /https?:\/\/[^\s,\]]+/.exec(text);
  if (match === null) return "";
  try {
    return new URL(match[0]).origin;
  } catch {
    return "";
  }
};

/**
 * The site each process serves, from a trace's metadata events (`process_name` and
 * `process_labels`): a renderer's labels name the site it holds.
 * @param events the trace's `dataCollected` events
 */
export const sitesFromTrace = (events: readonly TraceEvent[]): Map<number, string> => {
  const labels = new Map<number, string>();
  for (const event of events) {
    if (event["ph"] !== "M") continue;
    const name = event["name"];
    if (name !== "process_name" && name !== "process_labels") continue;
    const pid = Number(event["pid"]);
    if (!Number.isFinite(pid)) continue;
    const args = recordOf(event["args"]);
    const value = name === "process_name" ? args["name"] : args["labels"];
    if (typeof value !== "string") continue;
    labels.set(pid, (labels.get(pid) ?? "") + " " + value);
  }
  const sites = new Map<number, string>();
  for (const [pid, text] of labels) {
    const site = siteIn(text);
    if (site.length > 0) sites.set(pid, site);
  }
  return sites;
};

/**
 * A process's proportional set size from its `smaps_rollup`, in bytes; its resident size when the
 * file has no Pss line, and 0 when it has neither or cannot be read.
 * @param text the file's contents
 */
export const pssFromSmapsRollup = (text: string): number => {
  let pss = -1;
  let rss = -1;
  for (const line of text.split("\n")) {
    const match = /^(Pss|Rss):\s+(\d+)\s*kB\s*$/.exec(line.trim());
    if (match === null) continue;
    const value = Number(match[2] ?? "0");
    if (match[1] === "Pss") pss = value;
    else rss = value;
  }
  const kib = pss >= 0 ? pss : rss;
  return kib > 0 ? kib * KIB : 0;
};

/** A process's PSS from /proc, 0 when it cannot be read. */
const readPss = (root: string, pid: number): number => {
  try {
    return pssFromSmapsRollup(readFileSync(join(root, String(pid), "smaps_rollup"), "utf8"));
  } catch {
    return 0;
  }
};

/** The site a process serves is an installed Light app's own origin. */
const isAppSite = (site: string): boolean => {
  try {
    return new URL(site).hostname.endsWith(".apps.localhost");
  } catch {
    return false;
  }
};

/**
 * Sum the processes' PSS by the site they serve: each app site, the shell's own page, and
 * everything else.
 * @param pids the processes to read
 * @param sites each process's site, as `sitesFromTrace` finds it
 * @param root the proc folder
 * @param shellOrigin the shell page's origin
 * @param at milliseconds since the epoch
 */
export const readProcessMemory = (
  pids: readonly number[],
  sites: ReadonlyMap<number, string>,
  root: string,
  shellOrigin: string,
  at: number,
): ProcessMemoryReading => {
  const apps = new Map<string, AppMemory>();
  let shell = 0;
  let other = 0;
  for (const pid of new Set(pids)) {
    const site = sites.get(pid) ?? "";
    const pss = readPss(root, pid);
    if (site.length > 0 && site === shellOrigin) shell += pss;
    else if (isAppSite(site)) {
      const found = apps.get(site);
      if (found === undefined) apps.set(site, { site, pids: [pid], pss });
      else {
        found.pids.push(pid);
        found.pss += pss;
      }
    } else other += pss;
  }
  return { at, apps: [...apps.values()], shell, other };
};

/** One memory dump's events, from the start of a short memory-infra trace to its end. */
const collectTrace = (cdp: Cdp): Promise<TraceEvent[]> =>
  new Promise((resolve, reject) => {
    const events: TraceEvent[] = [];
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const finish = (error?: Error): void => {
      if (settled) return;
      settled = true;
      if (timer !== null) clearTimeout(timer);
      cdp.off("Tracing.dataCollected", onData);
      cdp.off("Tracing.tracingComplete", onComplete);
      if (error !== undefined) reject(error);
      else resolve(events);
    };
    const onData = (params: Record<string, unknown>): void => {
      const value = params["value"];
      if (!Array.isArray(value)) return;
      for (const item of value) {
        if (typeof item === "object" && item !== null && !Array.isArray(item)) events.push(item as TraceEvent);
      }
    };
    const onComplete = (): void => finish();
    cdp.on("Tracing.dataCollected", onData);
    cdp.on("Tracing.tracingComplete", onComplete);
    timer = setTimeout(() => finish(), TRACE_MS);
    cdp
      .send("Tracing.start", {
        traceConfig: { includedCategories: ["disabled-by-default-memory-infra"], memoryDumpConfig: { triggers: [] } },
        transferMode: "ReportEvents",
      })
      .then(() => cdp.send("Tracing.requestMemoryDump", { deterministic: true, levelOfDetail: "light" }))
      .then(() => cdp.send("Tracing.end", {}))
      .catch((error: unknown) => finish(error instanceof Error ? error : new Error(String(error))));
  });

/** The browser's current process ids, or null when the protocol cannot say. */
const processIds = async (cdp: Cdp): Promise<number[] | null> => {
  try {
    const result = await cdp.send("SystemInfo.getProcessInfo", {}, undefined, 2000);
    const infos = Array.isArray(result["processInfo"]) ? (result["processInfo"] as unknown[]) : [];
    const pids: number[] = [];
    for (const info of infos) {
      const id = recordOf(info)["id"];
      if (typeof id === "number" && Number.isFinite(id) && !pids.includes(id)) pids.push(id);
    }
    return pids;
  } catch {
    return null;
  }
};

export interface ProcessMemoryOptions {
  /** The backend's Chromium DevTools connection, or null when Chromium is not running. */
  cdp: () => Cdp | null;
  /** The shell page's own origin. */
  shellOrigin: () => string;
  /** The proc folder (a test passes its own); /proc on the machine. */
  root?: string;
  /** The clock. */
  now?: () => number;
  /** The trace's events (a test passes its own). */
  trace?: (cdp: Cdp) => Promise<TraceEvent[]>;
  /** The current process ids (a test passes its own). */
  pids?: (cdp: Cdp) => Promise<number[] | null>;
}

/** What each open app's site holds, with the pid-to-site map kept between readings. */
export class ProcessMemory {
  private readonly cdp: () => Cdp | null;
  private readonly shellOrigin: () => string;
  private readonly root: string;
  private readonly now: () => number;
  private readonly trace: (cdp: Cdp) => Promise<TraceEvent[]>;
  private readonly pidsOf: (cdp: Cdp) => Promise<number[] | null>;
  private sites = new Map<number, string>();
  private sitesAt = 0;
  private pending: Promise<void> | null = null;

  constructor(options: ProcessMemoryOptions) {
    this.cdp = options.cdp;
    this.shellOrigin = options.shellOrigin;
    this.root = options.root ?? "/proc";
    this.now = options.now ?? Date.now;
    this.trace = options.trace ?? collectTrace;
    this.pidsOf = options.pids ?? processIds;
  }

  /** Read now: refresh the pid-to-site map when it is stale or lacks a process, then sum /proc. */
  async read(): Promise<ProcessMemoryReading> {
    const cdp = this.cdp();
    let pids = cdp === null ? null : await this.pidsOf(cdp);
    const seen = pids ?? [...this.sites.keys()];
    const stale = this.now() - this.sitesAt >= REFRESH_MS;
    const unknown = seen.some((pid) => !this.sites.has(pid));
    if (cdp !== null && (this.sites.size === 0 || stale || unknown)) {
      await this.refresh(cdp);
      if (pids === null) pids = [...this.sites.keys()];
    }
    const all = pids ?? [...this.sites.keys()];
    return readProcessMemory(all, this.sites, this.root, this.shellOrigin(), this.now());
  }

  /** Trace once for the pid-to-site map, naming every current process even when it has no site. */
  private refresh(cdp: Cdp): Promise<void> {
    if (this.pending !== null) return this.pending;
    const run = async (): Promise<void> => {
      try {
        const events = await this.trace(cdp);
        const found = sitesFromTrace(events);
        const pids = await this.pidsOf(cdp);
        const next = new Map<number, string>();
        for (const pid of pids ?? []) next.set(pid, found.get(pid) ?? "");
        for (const [pid, site] of found) if (!next.has(pid)) next.set(pid, site);
        this.sites = next;
      } catch {
        // Keep the last map; the next reading after the interval tries again.
      } finally {
        this.sitesAt = this.now();
        this.pending = null;
      }
    };
    this.pending = run();
    return this.pending;
  }
}
