/**
 * @file Chromium's memory readings: a short memory-infra trace over the DevTools connection and
 * the browser's current process ids, answered as plain data. The backend reads /proc and maps
 * processes to sites.
 */
import type { MemoryDump } from "../engine.ts";
import type { Cdp } from "./cdp.ts";

const recordOf = (value: unknown): Record<string, unknown> => {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
};

/**
 * One memory dump's events, from the start of a short memory-infra trace to its end.
 * @param cdp the DevTools connection
 * @param timeoutMs how long the trace may take
 */
export const collectTrace = (cdp: Cdp, timeoutMs: number): Promise<Record<string, unknown>[]> =>
  new Promise((resolve, reject) => {
    const events: Record<string, unknown>[] = [];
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
        if (typeof item === "object" && item !== null && !Array.isArray(item)) events.push(item as Record<string, unknown>);
      }
    };
    const onComplete = (): void => finish();
    cdp.on("Tracing.dataCollected", onData);
    cdp.on("Tracing.tracingComplete", onComplete);
    timer = setTimeout(() => finish(), timeoutMs);
    cdp
      .send("Tracing.start", {
        traceConfig: { includedCategories: ["disabled-by-default-memory-infra"], memoryDumpConfig: { triggers: [] } },
        transferMode: "ReportEvents",
      })
      .then(() => cdp.send("Tracing.requestMemoryDump", { deterministic: true, levelOfDetail: "light" }))
      .then(() => cdp.send("Tracing.end", {}))
      .catch((error: unknown) => finish(error instanceof Error ? error : new Error(String(error))));
  });

/**
 * The browser's current process ids, or null when the protocol cannot say.
 * @param cdp the DevTools connection
 * @param timeoutMs how long the call may take
 */
export const processIds = async (cdp: Cdp, timeoutMs: number): Promise<number[] | null> => {
  try {
    const result = await cdp.send("SystemInfo.getProcessInfo", {}, undefined, timeoutMs);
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

/** A short memory trace and the browser's then-current process ids. */
export const memoryDump = async (cdp: Cdp, traceMs: number, pidsTimeoutMs: number): Promise<MemoryDump> => {
  const trace = await collectTrace(cdp, traceMs);
  const pids = await processIds(cdp, pidsTimeoutMs);
  return { trace, pids };
};
