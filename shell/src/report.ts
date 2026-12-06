/**
 * @file The bug report: a text file in the person's Downloads with carlOS's version, the kernel,
 * uptime, memory, the last 2000 lines of the persistent journal (both files) and the session's
 * crash record. It holds the system's log and versions only: nothing the person wrote, no message,
 * contact, Wi-Fi name or PIN reaches it (the journal's own lines never include those).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { release as osKernel, uptime as osUptime } from "node:os";
import { join } from "node:path";
import { runSync } from "../host/run.ts";
import { defineService, method, type Service } from "../host/service.ts";
import { journalDir } from "./journal.ts";

/** What `safeMode()` answers the page. */
export interface SafeModeState {
  on: boolean;
  crashes: number;
}

export interface ReportOptions {
  /** Where the report is written (the backend's Downloads folder). */
  downloads: string;
  /** The state folder holding the journal and `crashes.log`. */
  stateDir?: string;
  /** `/etc/os-release`. */
  osRelease?: string;
  /** `/proc/meminfo`. */
  meminfo?: string;
  now?: () => Date;
  /** For the carlos package's version: `apk info -v carlos`. */
  run?: (command: string, args: string[]) => { code: number; stdout: string };
  kernel?: () => string;
  uptime?: () => number;
}

const readText = (path: string): string => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
};

const parseOsRelease = (raw: string): Record<string, string> => {
  const values: Record<string, string> = {};
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.startsWith("#")) continue;
    const at = trimmed.indexOf("=");
    if (at <= 0) continue;
    const key = trimmed.slice(0, at).trim();
    const value = trimmed.slice(at + 1).trim().replace(/^["']|["']$/g, "");
    values[key] = value;
  }
  return values;
};

const memoryOf = (meminfo: string): { total: number; available: number } => {
  let total = 0;
  let available = 0;
  let free = 0;
  for (const rawLine of readText(meminfo).split("\n")) {
    const match = /^([A-Za-z_]+):\s+(\d+)\s*kB$/.exec(rawLine.trim());
    if (match === null) continue;
    const key = match[1] ?? "";
    const value = Number(match[2] ?? "0") * 1024;
    if (key === "MemTotal") total = value;
    else if (key === "MemAvailable") available = value;
    else if (key === "MemFree") free = value;
  }
  return { total, available: available > 0 ? available : free };
};

const formatBytes = (bytes: number): string => {
  if (bytes <= 0) return "unknown";
  const mb = bytes / (1024 * 1024);
  return (mb >= 100 ? mb.toFixed(0) : mb.toFixed(1)) + " MB";
};

const formatUptime = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(String(days) + "d");
  if (hours > 0) parts.push(String(hours) + "h");
  parts.push(String(minutes) + "m");
  parts.push(String(total % 60) + "s");
  return parts.join(" ") + " (" + String(total) + " seconds)";
};

/** A line with every http(s) address cut to its origin: the path, the query and the fragment go. */
export const redactAddresses = (line: string): string =>
  line.replace(/\bhttps?:\/\/[^\s"'<>]+/gi, (address) => {
    try {
      return new URL(address).origin;
    } catch {
      return "[address]";
    }
  });

const lastLines = (text: string, count: number): string[] => {
  const lines = text.split(/\r?\n/);
  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines.slice(-count);
};

export interface ReportFacts {
  at: Date;
  version: string;
  packageVersion: string;
  kernel: string;
  uptime: number;
  memory: { total: number; available: number };
  journal: string[];
  crashes: string[];
}

/** The report's text, assembled from facts so a test can hand it a fake journal. */
export const composeReport = (facts: ReportFacts): string => {
  const journal = facts.journal.length > 0 ? facts.journal.join("\n") : "(no journal lines)";
  const crashes = facts.crashes.length > 0 ? facts.crashes.join("\n") : "(no crashes recorded)";
  return [
    "carlOS report",
    "",
    "Generated: " + facts.at.toISOString(),
    "carlOS version: " + facts.version,
    "carlos package: " + facts.packageVersion,
    "Kernel: " + facts.kernel,
    "Uptime: " + formatUptime(facts.uptime),
    "Memory: " + formatBytes(facts.memory.available) + " available of " + formatBytes(facts.memory.total),
    "",
    "Journal (last 2000 lines):",
    journal,
    "",
    "Session crashes (time and exit code):",
    crashes,
    "",
  ].join("\n");
};

export class Report {
  downloads: string;
  stateDir: string;
  osRelease: string;
  meminfo: string;
  private now: () => Date;
  private run: (command: string, args: string[]) => { code: number; stdout: string };
  private kernel: () => string;
  private uptime: () => number;

  constructor(options: ReportOptions) {
    this.downloads = options.downloads;
    this.stateDir = options.stateDir ?? journalDir();
    this.osRelease = options.osRelease ?? "/etc/os-release";
    this.meminfo = options.meminfo ?? "/proc/meminfo";
    this.now = options.now ?? (() => new Date());
    this.run = options.run ?? ((command, args) => runSync(command, args, { timeoutMs: 3000 }));
    this.kernel = options.kernel ?? osKernel;
    this.uptime = options.uptime ?? osUptime;
  }

  private version(): string {
    const release = parseOsRelease(readText(this.osRelease));
    const version = release["IMAGE_VERSION"] ?? (release["ID"] === "carlos" ? release["VERSION_ID"] ?? "" : "");
    return version.length > 0 ? version : release["VERSION_ID"] ?? release["PRETTY_NAME"] ?? "unknown";
  }

  private packageVersion(): string {
    try {
      const result = this.run("apk", ["info", "-v", "carlos"]);
      const value = result.stdout.trim();
      return result.code === 0 && value.length > 0 ? value : "not installed";
    } catch {
      return "unknown";
    }
  }

  /**
   * The two journal files, oldest first, trimmed to the last `count` lines together, every address
   * cut to its site (redactAddresses): a report is for a bug, never for where the person went.
   */
  journalLines(count = 2000): string[] {
    const rotated = readText(join(this.stateDir, "journal.1.log"));
    const current = readText(join(this.stateDir, "journal.log"));
    const combined = (rotated.length > 0 ? rotated : "") + current;
    return lastLines(combined, count).map(redactAddresses);
  }

  /** The session's crash record, newest last (the session keeps at most fifty). */
  crashLines(): string[] {
    return lastLines(readText(join(this.stateDir, "crashes.log")), 50);
  }

  text(): string {
    return composeReport({
      at: this.now(),
      version: this.version(),
      packageVersion: this.packageVersion(),
      kernel: this.kernel(),
      uptime: this.uptime(),
      memory: memoryOf(this.meminfo),
      journal: this.journalLines(),
      crashes: this.crashLines(),
    });
  }

  /** Write the report into Downloads and answer its file name. */
  save(): string {
    const at = this.now();
    const date = at.toISOString().slice(0, 10);
    const name = "carlos-report-" + date + ".txt";
    mkdirSync(this.downloads, { recursive: true });
    writeFileSync(join(this.downloads, name), this.text());
    return name;
  }
}

/** How many crash lines the session's guard recorded. */
export const crashCount = (stateDir = journalDir()): number => {
  const lines = lastLines(readText(join(stateDir, "crashes.log")), Number.MAX_SAFE_INTEGER);
  return lines.length;
};

/** Whether this session came up with `CARLOS_SAFE=1` (three starts within two minutes). */
export const safeModeNow = (stateDir = journalDir()): SafeModeState => ({
  on: process.env["CARLOS_SAFE"] === "1",
  crashes: crashCount(stateDir),
});

export const reportService = (app: { downloadsDir: string }): Service =>
  defineService({
    name: "report",
    methods: [
      method("saveReport", [], () => new Report({ downloads: app.downloadsDir }).save()),
      method("safeMode", [], () => safeModeNow()),
    ],
    events: [],
  });
