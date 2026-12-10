/**
 * @file The machine's memory, as /proc reports it: how much is available, and the kernel's own
 * pressure on it. The page puts the least recently used hidden app to sleep when it runs short,
 * before the kernel's out-of-memory killer picks a process itself.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { defineService, method, type Service } from "../host/service.ts";
import type { MemoryEvent, ProcessMemoryReading } from "../contract.ts";

const KIB = 1024;
const MIB = 1024 * 1024;

const read = (path: string): string => {
  try {
    return readFileSync(path, "utf8").trim();
  } catch {
    return "";
  }
};

// First guesses, to be set from the phone's measurements (measurements.md, "An app in the page
// against a frame of its own"): the share of memory left, and the kernel's own pressure, at which
// the shell starts putting apps to sleep.
const CRITICAL_AVAILABLE = 0.07;
const LOW_AVAILABLE = 0.15;
const CRITICAL_FULL = 5;
const LOW_SOME = 10;

/** A level from the available share and the pressure's ten-second averages. @param available @param total @param some10 @param full10 */
export const levelOf = (availableMiB: number, totalMiB: number, some10: number, full10: number): MemoryEvent["level"] => {
  if ((totalMiB > 0 && availableMiB < totalMiB * CRITICAL_AVAILABLE) || full10 > CRITICAL_FULL) return "critical";
  if ((totalMiB > 0 && availableMiB < totalMiB * LOW_AVAILABLE) || some10 > LOW_SOME) return "low";
  return "ok";
};

/**
 * The kernel's memory and its pressure: /proc/meminfo's MemTotal and MemAvailable, and the some and
 * full avg10 values of /proc/pressure/memory. A missing pressure file means no pressure data.
 * @param root the proc folder (a test passes its own)
 */
export const readMemory = (root: string): MemoryEvent => {
  let total = 0;
  let available = 0;
  for (const rawLine of read(join(root, "meminfo")).split("\n")) {
    const match = /^([A-Za-z_]+):\s+(\d+)\s*kB$/.exec(rawLine.trim());
    if (match === null) continue;
    const key = match[1] ?? "";
    const value = Number(match[2] ?? "0") * KIB;
    if (key === "MemTotal") total = value;
    else if (key === "MemAvailable") available = value;
  }
  let some10 = 0;
  let full10 = 0;
  for (const rawLine of read(join(root, "pressure", "memory")).split("\n")) {
    const match = /^(some|full)\s+avg10=([\d.]+)/.exec(rawLine.trim());
    if (match === null) continue;
    const value = Number(match[2] ?? "0");
    if (match[1] === "some") some10 = value;
    else full10 = value;
  }
  const totalMiB = Math.round(total / MIB);
  const availableMiB = Math.round(available / MIB);
  return { level: levelOf(availableMiB, totalMiB, some10, full10), availableMiB, totalMiB, some10, full10 };
};

export interface MemoryWatchOptions {
  /** The proc folder (a test passes its own); /proc on the machine. */
  root?: string;
  /** How often to read; five seconds on the machine. */
  intervalMs?: number;
  /** What each open app's site holds now, when the backend can read Chromium's processes. */
  apps?: () => Promise<ProcessMemoryReading>;
  emit: (value: MemoryEvent) => void;
}

/** How often the kernel's memory is read. */
const POLL_MS = 5000;

/** The kernel's memory, read every five seconds and sent when its level changes. */
export class MemoryWatch {
  private readonly root: string;
  private readonly intervalMs: number;
  private readonly appsReader: (() => Promise<ProcessMemoryReading>) | null;
  private readonly emit: (value: MemoryEvent) => void;
  private last: MemoryEvent;
  private shown: MemoryEvent["level"] | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(options: MemoryWatchOptions) {
    this.root = options.root ?? "/proc";
    this.intervalMs = options.intervalMs ?? POLL_MS;
    this.appsReader = options.apps ?? null;
    this.emit = options.emit;
    this.last = readMemory(this.root);
  }

  /** Read once now, then every interval; the first reading always goes. */
  start(): void {
    this.poll();
    if (this.timer === null) {
      this.timer = setInterval(() => this.poll(), this.intervalMs);
      this.timer.unref();
    }
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  /** The last reading. */
  reading(): MemoryEvent {
    return this.last;
  }

  /** What each open app's site holds now; empty when the backend cannot read Chromium's processes. */
  apps(): Promise<ProcessMemoryReading> {
    if (this.appsReader === null) return Promise.resolve({ at: Date.now(), apps: [], shell: 0, other: 0 });
    return this.appsReader();
  }

  /** Read again, sending it only when its level changed. */
  poll(): void {
    this.last = readMemory(this.root);
    if (this.last.level !== this.shown) {
      this.shown = this.last.level;
      this.emit(this.last);
    }
  }
}

export const memoryService = (memory: MemoryWatch): Service =>
  defineService({
    name: "memory",
    methods: [method("memory", [], () => memory.reading()), method("memoryApps", [], () => memory.apps())],
    events: ["memory"],
  });
