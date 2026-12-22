/**
 * @file The Settings app's backend: the network as the system has it, sway's outputs, what sites
 * may ask for, the system's update state and what About shows. Every outside reach is a field
 * (a command runner, a path or a clock), so tests run it against fakes.
 */
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, renameSync, rmSync, statfsSync, writeFileSync } from "node:fs";
import { hostname as osHostname, release as osKernel, uptime as osUptime } from "node:os";
import { join } from "node:path";
import type {
  About,
  Display,
  DisplayMode,
  Network,
  NetworkInterface,
  Output,
  Privacy,
  ScreenSettings,
  Storage,
  Updates,
} from "../contract.ts";
import { onChange } from "@lightstart/light/model";
import settingModel from "@carlos/models/setting.ts";
import { whileLocked } from "@carlos/models/while-locked.ts";
import { recordOf } from "../host/check.ts";
import { fetchNamed } from "../host/fetch.ts";
import { readJson } from "../host/json-file.ts";
import { asyncMethod, defineService, method, type Service } from "../host/service.ts";
import { run, runSync, type RunResult, type Runner } from "../host/run.ts";
import type { Devices } from "./devices.ts";

export type Run = (command: string, args: string[]) => RunResult;

/** The network path's runner: a Promise that never rejects. */
export type RunAsync = Runner;

/** The timers the settings use to debounce saved levels, injected so tests can drive the clock. */
export interface Timers {
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
}

/** How long a brightness or volume level waits after its last change before it is written. */
const LEVEL_SAVE_DELAY = 1000;

const defaultTimers: Timers = {
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};

export interface SettingsOptions {
  run?: Run;
  runAsync?: RunAsync;
  /** /sys/class/net: one directory per interface. */
  netRoot?: string;
  /** /proc/meminfo. */
  meminfo?: string;
  /** /etc/os-release. */
  osRelease?: string;
  /** Where the setting that survives restarts lives. */
  settingsFile?: string;
  /** Where the session's helper and the backend share sleep files; empty disables them. */
  runtimeDir?: string;
  /** Where a notice for the person goes (the backend relays it to the page). */
  notice?: (text: string) => void;
  /** Where root-run requests are left for the update runner. */
  requestsDir?: string;
  /** What the update runner last reported. */
  updateState?: string;
  /** /etc/apk/repositories: the carlOS repository line names the update channel. */
  repositories?: string;
  /** Where the release notes are fetched from, when a test names it; else the repository line. */
  updateNotesBase?: string;
  /** /etc/sysupdate.d: the transfers that name the update server. */
  transfersDir?: string;
  /** /etc/resolv.conf, when resolvectl has no servers. */
  resolvConf?: string;
  /** /sys/block: the device-mapper devices. */
  sysBlock?: string;
  /** The hosts-format list whose size Privacy shows. */
  blocklist?: string;
  /** The home whose filesystem About's storage describes. */
  home?: string;
  now?: () => number;
  timers?: Timers;
  log?: (text: string) => void;
  hostname?: () => string;
  kernel?: () => string;
  uptime?: () => number;
  storage?: () => Storage;
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const textOf = (value: unknown): string => (typeof value === "string" ? value : "");

const readText = (path: string): string => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
};

const ROOT_POLICY = "/etc/carlos/root-policy";
const ROOT_POLICIES = ["none", "approved", "development"] as const;
// Read one byte beyond the longest valid line to detect trailing data.
const ROOT_POLICY_READ = Math.max(...ROOT_POLICIES.map((word) => word.length)) + 2;

/** Return null unless the file contains exactly one recognized policy and a newline. */
export const readRootPolicy = (): About["rootPolicy"] => {
  let fd: number;
  try {
    fd = openSync(ROOT_POLICY, "r");
  } catch {
    return null;
  }
  const buffer = Buffer.alloc(ROOT_POLICY_READ);
  let length: number;
  try {
    length = readSync(fd, buffer, 0, buffer.length, 0);
  } catch {
    return null;
  } finally {
    closeSync(fd);
  }
  const text = buffer.subarray(0, length).toString("utf8");
  return ROOT_POLICIES.find((word) => text === word + "\n") ?? null;
};

const defaultRun: Run = (command, args) => runSync(command, args);

/** A missing tool or a timeout is a failed run, not an exception; the child is killed. */
const defaultRunAsync: RunAsync = (command, args, options) => run(command, args, options);

/** `/etc/os-release` as a map; a missing file is an empty map. */
export const parseOsRelease = (raw: string): Record<string, string> => {
  const values: Record<string, string> = {};
  for (const rawLine of raw.split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith("#")) continue;
    const at = line.indexOf("=");
    if (at <= 0) continue;
    const key = line.slice(0, at).trim();
    let value = line.slice(at + 1).trim();
    if (value.length >= 2) {
      const first = value[0];
      const last = value[value.length - 1];
      if ((first === '"' && last === '"') || (first === "'" && last === "'")) value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
};

/** Space, tab, carriage return, vertical tab and form feed: what separates a hosts line's fields. */
const isBlank = (code: number): boolean => code === 32 || code === 9 || code === 13 || code === 11 || code === 12;

/**
 * Each host name a hosts-format list names (the fields after a line's address, up to a `#`), as
 * two 32-bit hashes of the name lowercased with a trailing dot dropped: the names the page's
 * `parseBlocklist` (lib/browser.js) reads. Read character by character, so no string is made per
 * name: scriptc's heap keeps the pages its small objects once took, and the image's 80,000 names
 * as a Set of strings held some 31 MiB for the rest of the session.
 */
const eachHostHash = (text: string, visit: (a: number, b: number) => void): void => {
  const end = text.length;
  let i = 0;
  let field = 0;
  while (i < end) {
    const code = text.charCodeAt(i);
    if (code === 10) {
      field = 0;
      i += 1;
    } else if (code === 35) {
      while (i < end && text.charCodeAt(i) !== 10) i += 1;
    } else if (isBlank(code)) {
      i += 1;
    } else {
      // One field; the last character waits a step so a trailing dot can be left out.
      let a = 0x811c9dc5;
      let b = 5381;
      let length = 0;
      let held = -1;
      while (i < end) {
        let c = text.charCodeAt(i);
        if (c === 10 || c === 35 || isBlank(c)) break;
        if (c >= 65 && c <= 90) c += 32;
        if (held >= 0) {
          a = Math.imul(a ^ held, 0x01000193) >>> 0;
          b = (Math.imul(b, 33) ^ held) >>> 0;
          length += 1;
        }
        held = c;
        i += 1;
      }
      if (held >= 0 && held !== 46) {
        a = Math.imul(a ^ held, 0x01000193) >>> 0;
        b = (Math.imul(b, 33) ^ held) >>> 0;
        length += 1;
      }
      if (field > 0 && length > 0) visit(a, b === 0 ? 1 : b);
      field += 1;
    }
  }
};

/**
 * How many different host names a hosts-format list names, as the page reads them: duplicates
 * once. The names' hash pairs go into one open-addressed table, a single allocation freed after.
 */
export const countBlocklistHosts = (text: string): number => {
  let names = 0;
  eachHostHash(text, () => {
    names += 1;
  });
  let slots = 16;
  while (slots < names * 2) slots *= 2;
  const table = new Uint32Array(slots * 2);
  const mask = slots - 1;
  let distinct = 0;
  eachHostHash(text, (a, b) => {
    let slot = a & mask;
    for (;;) {
      const held = table[slot * 2 + 1] ?? 0;
      if (held === 0) {
        table[slot * 2] = a;
        table[slot * 2 + 1] = b;
        distinct += 1;
        return;
      }
      if (held === b && table[slot * 2] === a) return;
      slot = (slot + 1) & mask;
    }
  });
  return distinct;
};

/** The settings file as a record; a missing or broken file is empty. */
const readSettings = (path: string): Record<string, unknown> => recordOf(readJson(path)) ?? {};

/** Blocking is on unless the settings file says otherwise; a missing or broken file leaves it on. */
export const readBlocking = (path: string): boolean => {
  const record = readSettings(path);
  return typeof record["blocking"] === "boolean" ? record["blocking"] : true;
};

/** The seconds "Screen off after" offers; 0 is never. */
export const SCREEN_OFF_SECONDS: readonly number[] = [0, 30, 60, 120, 300, 600];

/** The screen turns off after a minute unless the settings file says otherwise. */
const DEFAULT_SCREEN_OFF_SECONDS = 60;

/** The seconds "Sleep after the screen turns off" offers; 0 is never. */
export const SLEEP_AFTER_SECONDS: readonly number[] = [0, 30, 60, 300, 900];

/** The device sleeps 30 seconds after the screen goes off unless the person chose otherwise. */
const DEFAULT_SLEEP_AFTER_SECONDS = 30;

/** The notice when the last sleep never woke the device. */
export const SLEEP_DID_NOT_WAKE_NOTICE =
  "Automatic sleep is off: this device did not wake from it last time. Settings › Display can turn it back on.";

/** A desktop on battery turns the screen off after ten minutes. */
export const BATTERY_SCREEN_OFF_SECONDS = 600;

/**
 * Whether a row's timeout is the machine's own. A row written before the choice had a name holds
 * the old default of a minute when it was never touched, so that is automatic now; anything else
 * the person saved is theirs.
 * @param row the person's `setting` row
 */
export const isScreenOffAuto = (row: Record<string, unknown>): boolean => {
  const automatic = row["screenOffAuto"];
  if (typeof automatic === "boolean") return automatic;
  const seconds = row["screenOffSeconds"];
  return typeof seconds !== "number" || seconds === DEFAULT_SCREEN_OFF_SECONDS;
};

/** The person's one `setting` row (the page's preferences keep the same). */
export const SETTINGS_ID = "device";

/** The interface follows the machine's form unless the person pins one. */
const DEFAULT_MODE: ScreenSettings["mode"] = "auto";

/** Screen off after and the interface's mode; a missing or broken file leaves the defaults. */
export const readScreenSettings = (path: string): ScreenSettings => {
  const record = readSettings(path);
  const seconds = record["screenOffSeconds"];
  const mode = record["mode"];
  return {
    screenOffSeconds:
      typeof seconds === "number" && SCREEN_OFF_SECONDS.includes(seconds) ? seconds : DEFAULT_SCREEN_OFF_SECONDS,
    sleepAfterSeconds: DEFAULT_SLEEP_AFTER_SECONDS,
    sleepBlocked: "",
    screenOffAuto: isScreenOffAuto(record),
    mode: mode === "auto" || mode === "phone" || mode === "desktop" ? mode : DEFAULT_MODE,
  };
};

const updateStateOf = (value: unknown): Updates["state"] => {
  if (value === "checking" || value === "installing" || value === "installed" || value === "error") return value;
  return "idle";
};

interface UpdateFile {
  available: string;
  state: Updates["state"];
  message: string;
  checked: number;
  previous: string;
  changes: Updates["changes"];
}

/** carlOS's repository line, trailing slashes and a channel's `/testing` taken off. */
export const readUpdateRepository = (path: string): string => {
  for (const rawLine of readText(path).split("\n")) {
    const line = rawLine.trim();
    if (!line.startsWith("https://") && !line.startsWith("http://")) continue;
    if (!line.includes("/carlos")) continue;
    return line.replace(/\/+$/, "").replace(/\/testing$/, "");
  }
  return "";
};

/** carlOS's repository line names its channel: the root for stable, a `testing` subdirectory otherwise. */
export const readUpdateChannel = (path: string): Updates["channel"] => {
  for (const rawLine of readText(path).split("\n")) {
    const line = rawLine.trim();
    if (!line.startsWith("https://") && !line.startsWith("http://")) continue;
    if (!line.includes("/carlos")) continue;
    return line.replace(/\/+$/, "").endsWith("/testing") ? "testing" : "stable";
  }
  return "stable";
};

/** The most a release's notes may weigh; more is refused rather than shown. */
export const UPDATE_NOTES_LIMIT = 32 * 1024;

/** The changes the root helper reported; anything it did not write is left out. */
const updateChangesOf = (value: unknown): Updates["changes"] => {
  if (!Array.isArray(value)) return [];
  const changes: Updates["changes"] = [];
  for (const entry of value) {
    const record = recordOf(entry);
    if (record === null) continue;
    const name = textOf(record["name"]);
    if (name.length === 0) continue;
    changes.push({ name, from: textOf(record["from"]), to: textOf(record["to"]) });
  }
  return changes;
};

/**
 * Whether the running session uses one of these packages, so installing it needs the session (or,
 * for the kernel and firmware, the phone) restarted before the new version is loaded.
 */
export const needsRestart = (changes: ReadonlyArray<{ name: string }>): boolean =>
  changes.some((change) => {
    const name = change.name;
    return name === "chromium" || name.startsWith("chromium-") ||
      name === "mesa" || name.startsWith("mesa-") ||
      name.startsWith("linux-") || name.includes("firmware");
  });

export class Settings {
  run: Run;
  runAsync: RunAsync;
  netRoot: string;
  meminfo: string;
  osRelease: string;
  /** os-release as this backend found it at its start: the carlOS running, which an install replaces on disk before the restart. */
  private runningRelease: Record<string, string> | null = null;
  /** The old file the blocking, the screen's timeout and when to lock were kept in. */
  settingsFile: string;
  runtimeDir: string;
  private notice: (text: string) => void;
  /** The person's `setting` row as last read. */
  private row: Record<string, unknown>;
  private stopWatching: (() => void) | null;
  requestsDir: string;
  updateState: string;
  repositories: string;
  updateNotesBase: string;
  transfersDir: string;
  resolvConf: string;
  sysBlock: string;
  blocklistPath: string;
  /** The blocklist's host count once read (it changes only with the image); -1 before. */
  blocklistHosts: number;
  home: string;
  now: () => number;
  timers: Timers;
  log: (text: string) => void;
  /** The debounced brightness and volume writes waiting for their second to pass. */
  private levelTimers: Map<string, unknown>;
  private pendingLevels: Map<string, number>;
  hostnameFn: () => string;
  kernelFn: () => string;
  uptimeFn: () => number;
  storageFn: () => Storage;

  constructor(options: SettingsOptions = {}) {
    this.run = options.run ?? defaultRun;
    const syncRun = options.run;
    this.runAsync = options.runAsync ?? (syncRun === undefined ? defaultRunAsync : (command, args) => Promise.resolve(syncRun(command, args)));
    this.netRoot = options.netRoot ?? "/sys/class/net";
    this.meminfo = options.meminfo ?? "/proc/meminfo";
    this.osRelease = options.osRelease ?? "/etc/os-release";
    this.settingsFile = options.settingsFile ?? "/var/lib/carlos/settings.json";
    this.runtimeDir = options.runtimeDir ?? "";
    this.notice = options.notice ?? ((text) => this.log("notice: " + text));
    this.row = {};
    this.stopWatching = null;
    this.requestsDir = options.requestsDir ?? "/run/carlos-root/requests";
    this.updateState = options.updateState ?? "/run/carlos-root/state.json";
    this.repositories = options.repositories ?? "/etc/apk/repositories";
    this.updateNotesBase = options.updateNotesBase ?? "";
    this.transfersDir = options.transfersDir ?? "/etc/sysupdate.d";
    this.resolvConf = options.resolvConf ?? "/etc/resolv.conf";
    this.sysBlock = options.sysBlock ?? "/sys/block";
    this.blocklistPath = options.blocklist ?? "";
    this.blocklistHosts = -1;
    this.home = options.home ?? "/var/lib/carlos/home";
    this.now = options.now ?? ((): number => Date.now());
    this.timers = options.timers ?? defaultTimers;
    this.log = options.log ?? ((text) => process.stderr.write("carlos-shell: " + text + "\n"));
    this.levelTimers = new Map();
    this.pendingLevels = new Map();
    this.hostnameFn = options.hostname ?? ((): string => osHostname());
    this.kernelFn = options.kernel ?? ((): string => osKernel());
    this.uptimeFn = options.uptime ?? ((): number => osUptime());
    this.storageFn = options.storage ?? ((): Storage => this.diskStorage());
  }

  async network(): Promise<Network> {
    const names: string[] = [];
    try {
      for (const name of readdirSync(this.netRoot)) names.push(name);
    } catch {
      names.length = 0;
    }
    names.sort();
    const candidates: { name: string; kind: NetworkInterface["kind"] }[] = [];
    for (const name of names) {
      if (name === "lo") continue;
      const base = join(this.netRoot, name);
      let kind: NetworkInterface["kind"] = "other";
      if (existsSync(join(base, "wireless"))) kind = "wireless";
      else if (readText(join(base, "type")).trim() === "1") kind = "wired";
      // Tunnels and other virtual links (sit0, ...) are not a network the person has.
      if (kind === "other") continue;
      candidates.push({ name, kind });
    }
    const [found, gateways, dns] = await Promise.all([this.ipAddresses(), this.ipGateways(), this.dnsServers()]);
    const addresses = found.addresses;
    const statuses = await Promise.all(candidates.map((candidate) => this.networkdStatus(candidate.name)));
    const ordered = await Promise.all(
      candidates.map(async (candidate, index): Promise<{ entry: NetworkInterface; rank: number; index: number }> => {
        const name = candidate.name;
        const base = join(this.netRoot, name);
        const mac = readText(join(base, "address")).trim();
        const operstate = readText(join(base, "operstate")).trim();
        const status = statuses[index] ?? { state: "", dhcp: false };
        const own = addresses.get(name) ?? [];
        const gateway = gateways.get(name) ?? "";
        // Without networkd (the image uses dhcpcd) the kernel's word stands: a link that is up with an
        // address or a route out is online, networkd's "routable".
        let state = status.state.length > 0 ? status.state : operstate;
        if (status.state.length === 0 && operstate === "up" && (gateway.length > 0 || own.some((a) => !a.startsWith("fe80:")))) state = "routable";
        const method = status.dhcp || found.dynamic.has(name)
          ? "DHCP"
          : own.length > 0
            ? (await this.nmMethod(name)) || "static"
            : "";
        const entry: NetworkInterface = {
          name,
          kind: candidate.kind,
          state,
          mac,
          addresses: own,
          gateway,
          method,
        };
        // The interface with the route out speaks for the machine; a down USB gadget (or a link that
        // is down with no address) is not the network the person has, so it goes last.
        const usb = name.startsWith("usb") || name.startsWith("rndis");
        const rank = gateways.has(name) ? 0 : usb || (operstate === "down" && own.length === 0) ? 2 : 1;
        return { entry, rank, index };
      }),
    );
    ordered.sort((a, b) => a.rank - b.rank || a.index - b.index);
    const interfaces: NetworkInterface[] = ordered.map((item) => item.entry);
    let online = gateways.size > 0;
    for (const entry of interfaces) if (entry.state === "routable") online = true;
    return { interfaces, dns, online };
  }

  display(): Display {
    const raw = this.sway(["-t", "get_outputs", "-r"]);
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      throw new Error("sway did not report its outputs");
    }
    const list = Array.isArray(parsed) ? (parsed as unknown[]) : [];
    const outputs: Output[] = [];
    for (const entry of list) {
      const record = recordOf(entry);
      if (record === null) continue;
      const name = textOf(record["name"]);
      if (name.length === 0) continue;
      const make = textOf(record["make"]);
      const model = textOf(record["model"]);
      const modesRaw = Array.isArray(record["modes"]) ? record["modes"] : [];
      const scaleValue = record["scale"];
      outputs.push({
        name,
        description: (make + " " + model).trim().replace(/\s+/g, " "),
        current: this.modeOf(record["current_mode"]) ?? { width: 0, height: 0, refresh: 0 },
        modes: this.uniqueModes(modesRaw),
        scale: typeof scaleValue === "number" && Number.isFinite(scaleValue) ? scaleValue : 1,
      });
    }
    return { outputs };
  }

  setScale(output: string, scale: number): Display {
    if (scale !== 1 && scale !== 1.25 && scale !== 1.5 && scale !== 1.75 && scale !== 2) {
      throw new Error("scale must be 1, 1.25, 1.5, 1.75 or 2");
    }
    this.outputNamed(output);
    this.sway(["output", output, "scale", String(scale)]);
    return this.display();
  }

  setMode(output: string, width: number, height: number): Display {
    const found = this.outputNamed(output);
    let mode: DisplayMode | null = null;
    for (const candidate of found.modes) {
      if (candidate.width !== width || candidate.height !== height) continue;
      if (mode === null || candidate.refresh > mode.refresh) mode = candidate;
    }
    if (mode === null) throw new Error("no mode " + String(width) + "x" + String(height) + " on " + output);
    this.sway(["output", output, "mode", String(mode.width) + "x" + String(mode.height) + "@" + String(mode.refresh) + "Hz"]);
    return this.display();
  }

  /**
   * Bring the old `settings.json` (blocking, the screen's timeout, the interface's mode) into the person's
   * `setting` row once, kept as `settings.json.bak`; read the row, and read it again when it changes.
   */
  async open(): Promise<void> {
    if (existsSync(this.settingsFile)) {
      const old = readSettings(this.settingsFile);
      const changes: Record<string, unknown> = {};
      if (typeof old["blocking"] === "boolean") changes["blocking"] = old["blocking"];
      const screen = readScreenSettings(this.settingsFile);
      changes["screenOffSeconds"] = screen.screenOffSeconds;
      changes["screenOffAuto"] = screen.screenOffAuto;
      changes["mode"] = screen.mode;
      await this.write(changes);
      try {
        renameSync(this.settingsFile, this.settingsFile + ".bak");
      } catch {
        // Left where it is: the row holds its values, which the next start writes again.
      }
    }
    await this.reload();
    await this.consumeSleepFailed();
    if (this.stopWatching === null) this.stopWatching = onChange("setting", undefined, () => void this.reload());
  }

  private async reload(): Promise<void> {
    this.row = (await settingModel.get(SETTINGS_ID)) ?? {};
    this.writeSleepAfter();
  }

  /** The runtime file the auto-suspend helper reads each look; a missing file means 30 s. */
  private runtimeFile(name: string): string {
    return this.runtimeDir.length > 0 ? join(this.runtimeDir, name) : "";
  }

  private sleepAfterValue(): number {
    const value = this.row["sleepAfterSeconds"];
    return typeof value === "number" && SLEEP_AFTER_SECONDS.includes(value) ? value : DEFAULT_SLEEP_AFTER_SECONDS;
  }

  private writeSleepAfter(): void {
    const file = this.runtimeFile("sleep-after");
    if (file.length === 0) return;
    try {
      mkdirSync(this.runtimeDir, { recursive: true });
      writeFileSync(file, String(this.sleepAfterValue()) + "\n");
    } catch (error) {
      this.log("could not write the sleep setting: " + messageOf(error));
    }
  }

  private sleepBlockedReason(): string {
    const file = this.runtimeFile("sleep-blocked");
    return file.length > 0 ? readText(file).trim() : "";
  }

  /**
   * When the session starts with the auto-suspend loop's marker still there, its last sleep never
   * woke: turn automatic sleep off and tell the person. The session left the flag in the runtime
   * folder (and removed its own marker); the flag is taken once.
   */
  private async consumeSleepFailed(): Promise<void> {
    const file = this.runtimeFile("sleep-did-not-wake");
    if (file.length === 0 || !existsSync(file)) return;
    await this.write({ sleepAfterSeconds: 0 });
    try {
      rmSync(file, { force: true });
    } catch {
      // Taken anyway; a flag that cannot be removed is read again next time.
    }
    this.notice(SLEEP_DID_NOT_WAKE_NOTICE);
  }

  /** Change the person's row (made the first time). */
  private async write(changes: Record<string, unknown>): Promise<void> {
    try {
      if (await settingModel.exists({ id: SETTINGS_ID })) await settingModel.edit(SETTINGS_ID, changes);
      else {
        const row: Record<string, unknown> = { id: SETTINGS_ID };
        for (const key of Object.keys(changes)) row[key] = changes[key];
        await settingModel.add(row);
      }
    } catch (error) {
      throw new Error("could not save the setting: " + messageOf(error));
    }
    await this.reload();
  }

  /** Whether sites' ads and trackers are blocked: on unless the person turned it off. */
  blocking(): boolean {
    return this.row["blocking"] !== false;
  }

  privacy(): Privacy {
    if (this.blocklistHosts < 0) this.blocklistHosts = this.blocklistPath.length > 0 ? countBlocklistHosts(readText(this.blocklistPath)) : 0;
    return {
      blocking: this.blocking(),
      hosts: this.blocklistHosts,
    };
  }

  async setBlocking(on: boolean): Promise<Privacy> {
    await this.write({ blocking: on });
    return this.privacy();
  }

  /** The saved screen brightness (0 to 100), or null when the person has never set it. */
  brightnessLevel(): number | null {
    return this.savedLevel("brightness");
  }

  /** The saved sound volume (0 to 100), or null when the person has never set it. */
  volumeLevel(): number | null {
    return this.savedLevel("volume");
  }

  /** Save a brightness level, written once about a second after the last change. */
  saveBrightness(level: number): void {
    this.saveLevel("brightness", level);
  }

  /** Save a volume level, written once about a second after the last change. */
  saveVolume(level: number): void {
    this.saveLevel("volume", level);
  }

  private savedLevel(key: string): number | null {
    const value = this.row[key];
    if (typeof value !== "number" || !Number.isFinite(value)) return null;
    return Math.max(0, Math.min(100, Math.round(value)));
  }

  private saveLevel(key: string, level: number): void {
    if (typeof level !== "number" || !Number.isFinite(level)) return;
    const value = Math.max(0, Math.min(100, Math.round(level)));
    this.pendingLevels.set(key, value);
    const pending = this.levelTimers.get(key);
    if (pending !== undefined) this.timers.clearTimeout(pending);
    const handle = this.timers.setTimeout(() => {
      this.levelTimers.delete(key);
      const saved = this.pendingLevels.get(key);
      this.pendingLevels.delete(key);
      if (saved === undefined) return;
      const changes: Record<string, unknown> = {};
      changes[key] = saved;
      void this.write(changes).catch((error: Error) => {
        this.log("could not save the " + key + ": " + error.message);
      });
    }, LEVEL_SAVE_DELAY);
    this.levelTimers.set(key, handle);
  }

  /**
   * Put the saved brightness and volume back on the devices that are present. Each failure is
   * logged and ignored, so a machine without the device or a failing tool never stops the start.
   */
  async restoreLevels(devices: Devices): Promise<void> {
    const brightness = this.brightnessLevel();
    if (brightness !== null) {
      try {
        if ((await devices.brightness()).present) await devices.setBrightness(brightness);
      } catch (error) {
        this.log("could not restore the brightness: " + messageOf(error));
      }
    }
    const volume = this.volumeLevel();
    if (volume !== null) {
      try {
        if ((await devices.volume()).present) await devices.setVolume(volume);
      } catch (error) {
        this.log("could not restore the volume: " + messageOf(error));
      }
    }
  }

  /** Screen off after and the interface's mode, from the person's row; a value it does not know leaves the default. */
  screenSettings(): ScreenSettings {
    const seconds = this.row["screenOffSeconds"];
    const mode = this.row["mode"];
    return {
      screenOffSeconds: typeof seconds === "number" && SCREEN_OFF_SECONDS.includes(seconds) ? seconds : DEFAULT_SCREEN_OFF_SECONDS,
      sleepAfterSeconds: this.sleepAfterValue(),
      sleepBlocked: this.sleepBlockedReason(),
      screenOffAuto: isScreenOffAuto(this.row),
      mode: mode === "auto" || mode === "phone" || mode === "desktop" ? mode : DEFAULT_MODE,
    };
  }

  async setScreenOffSeconds(seconds: number): Promise<ScreenSettings> {
    if (!SCREEN_OFF_SECONDS.includes(seconds)) {
      throw new Error("screen off must be 0, 30, 60, 120, 300 or 600 seconds");
    }
    await this.write({ screenOffSeconds: seconds, screenOffAuto: false });
    return this.screenSettings();
  }

  async setSleepAfterSeconds(seconds: number): Promise<ScreenSettings> {
    if (!SLEEP_AFTER_SECONDS.includes(seconds)) {
      throw new Error("sleep after must be 0, 30, 60, 300 or 900 seconds");
    }
    await this.write({ sleepAfterSeconds: seconds });
    return this.screenSettings();
  }

  /** Follow the machine's own timeout again, or keep the person's value. */
  async setScreenOffAuto(automatic: boolean): Promise<ScreenSettings> {
    await this.write({ screenOffAuto: automatic });
    return this.screenSettings();
  }

  /** Pin the interface to a phone or a desktop, or follow the machine ("auto"). */
  async setDeviceMode(mode: string): Promise<ScreenSettings> {
    if (mode !== "auto" && mode !== "phone" && mode !== "desktop") {
      throw new Error('mode must be "auto", "phone" or "desktop"');
    }
    await this.write({ mode });
    return this.screenSettings();
  }

  updates(): Updates {
    if (this.runningRelease === null) this.runningRelease = parseOsRelease(readText(this.osRelease));
    const release = this.runningRelease;
    const reported = this.reportedUpdate();
    // The carlos package's whole version (CARLOS_PACKAGE, with its -rN), else the release's.
    const packaged = release["ID"] === "carlos" ? release["CARLOS_PACKAGE"] ?? release["VERSION_ID"] ?? "" : "";
    const current = release["IMAGE_VERSION"] ?? packaged;
    // An answer whose version is the one running is done (an install the restart finished, or a
    // check that offered what is now installed): it is up to date, and Check is offered again.
    // An install of only other packages writes no version (an image's carlOS has no carlos apk),
    // or writes the running one: also done, unless a package the session uses waits for a restart.
    const settled = reported.state === "idle" || reported.state === "installed";
    const sameVersion = reported.available.length > 0 && reported.available === current;
    const noVersion = reported.state === "installed" && reported.available.length === 0;
    const finished = settled && (sameVersion || noVersion);
    const waiting = reported.state === "installed" && needsRestart(reported.changes);
    const done = finished && !waiting;
    return {
      current,
      available: done ? "" : reported.available,
      state: done ? "idle" : reported.state,
      message: done ? "" : reported.message,
      checked: reported.checked,
      // An image's own update server (the NixOS images'), else carlOS's package repository (Alpine).
      server: this.updateServer() || readUpdateRepository(this.repositories),
      channel: readUpdateChannel(this.repositories),
      changes: done ? [] : reported.changes,
      previous: reported.previous,
    };
  }

  /** The release notes of `version` from the package repository's `notes/` folder; "" when missing or too big. */
  async updateNotes(version: string): Promise<string> {
    if (!/^[0-9A-Za-z][0-9A-Za-z._-]*$/.test(version)) return "";
    // A release's notes are named by its version (notes/0.3.0.md); the phone knows the package's
    // (0.3.0-r0): that first, then the release's.
    const exact = await this.updateNotesFor(version);
    const release = version.replace(/-r\d+$/, "");
    return exact.length > 0 || release === version ? exact : this.updateNotesFor(release);
  }

  private async updateNotesFor(version: string): Promise<string> {
    const base = (this.updateNotesBase.length > 0 ? this.updateNotesBase : readUpdateRepository(this.repositories)).replace(/\/+$/, "");
    if (base.length === 0) return "";
    let url = "";
    try {
      url = new URL(base + "/notes/" + version + ".md").toString();
    } catch {
      return "";
    }
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 5000);
    try {
      const response = await fetchNamed(url, { signal: stop.signal, headers: { "user-agent": "carlos-shell" } });
      if (!response.ok) return "";
      const length = Number(response.headers.get("content-length") ?? "");
      if (Number.isFinite(length) && length > UPDATE_NOTES_LIMIT) return "";
      const body = await response.text();
      if (new TextEncoder().encode(body).length > UPDATE_NOTES_LIMIT) return "";
      return body;
    } catch {
      return "";
    } finally {
      clearTimeout(timer);
    }
  }

  checkUpdates(): Updates {
    this.request("check");
    const state = this.updates();
    state.state = "checking";
    state.message = "";
    return state;
  }

  installUpdate(): Updates {
    this.request("install");
    const state = this.updates();
    state.state = "installing";
    state.message = "";
    return state;
  }

  rollbackUpdate(): Updates {
    this.request("rollback");
    const state = this.updates();
    state.state = "installing";
    state.message = "";
    return state;
  }

  setUpdateChannel(channel: string): Updates {
    if (channel !== "stable" && channel !== "testing") {
      throw new Error('channel must be "stable" or "testing"');
    }
    this.request("channel-" + channel);
    const state = this.updates();
    state.channel = channel;
    state.message = "Updates come from the " + channel + " channel.";
    return state;
  }

  about(): About {
    const release = parseOsRelease(readText(this.osRelease));
    const pretty = release["PRETTY_NAME"] ?? "";
    const shortName = release["NAME"] ?? "";
    let name = "carlOS";
    if (pretty.includes("carlOS")) name = pretty;
    else if (shortName.includes("carlOS")) name = shortName;
    return {
      name,
      // A sealed image names its build; a packaged carlOS (carlos-release) its version.
      // A development build (platforms/phone/dev: carlos-session names its commit) says so beside the version.
      version: (release["IMAGE_VERSION"] ?? (release["ID"] === "carlos" ? release["VERSION_ID"] ?? "" : "")) +
        ((process.env["CARLOS_DEV_BUILD"] ?? "").length > 0 ? " · development build " + (process.env["CARLOS_DEV_BUILD"] ?? "") : ""),
      sealed: this.sealed(),
      hostname: this.hostnameFn(),
      kernel: this.kernelFn(),
      uptime: this.uptimeFn(),
      memory: this.memory(),
      storage: this.storageFn(),
      rootPolicy: readRootPolicy(),
    };
  }


  private sway(args: string[]): string {
    const result = this.run("swaymsg", args);
    if (result.code !== 0) {
      const reason = result.stderr.trim().length > 0 ? result.stderr.trim() : result.stdout.trim();
      throw new Error("sway: " + (reason.length > 0 ? reason : "command failed"));
    }
    return result.stdout;
  }

  private modeOf(value: unknown): DisplayMode | null {
    const record = recordOf(value);
    if (record === null) return null;
    const width = record["width"];
    const height = record["height"];
    const refresh = record["refresh"];
    if (typeof width !== "number" || typeof height !== "number" || typeof refresh !== "number") return null;
    return { width, height, refresh: Math.round(refresh / 1000) };
  }

  private uniqueModes(values: unknown[]): DisplayMode[] {
    const chosen = new Map<string, DisplayMode>();
    for (const value of values) {
      const mode = this.modeOf(value);
      if (mode === null) continue;
      const key = String(mode.width) + "x" + String(mode.height);
      const kept = chosen.get(key);
      if (kept === undefined || mode.refresh > kept.refresh) chosen.set(key, mode);
    }
    const modes: DisplayMode[] = [];
    for (const mode of chosen.values()) modes.push(mode);
    return modes;
  }

  private outputNamed(name: string): Output {
    for (const output of this.display().outputs) if (output.name === name) return output;
    throw new Error("no such output: " + name);
  }

  private async ipAddresses(): Promise<{ addresses: Map<string, string[]>; dynamic: Set<string> }> {
    const addresses = new Map<string, string[]>();
    const dynamic = new Set<string>();
    const result = await this.runAsync("ip", ["-j", "addr"]);
    if (result.code !== 0) {
      // BusyBox's ip has no -j; its -o text still names every address.
      this.addAddressLines(await this.runAsync("ip", ["-o", "addr"]), addresses, dynamic);
      return { addresses, dynamic };
    }
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(result.stdout) as unknown;
    } catch {
      return { addresses, dynamic };
    }
    const entries = Array.isArray(parsed) ? (parsed as unknown[]) : [];
    for (const entry of entries) {
      const record = recordOf(entry);
      if (record === null) continue;
      const name = textOf(record["ifname"]);
      if (name.length === 0) continue;
      const found: string[] = addresses.get(name) ?? [];
      const info = Array.isArray(record["addr_info"]) ? (record["addr_info"] as unknown[]) : [];
      for (const raw of info) {
        const address = recordOf(raw);
        if (address === null) continue;
        const family = textOf(address["family"]);
        if (family !== "inet" && family !== "inet6") continue;
        const local = textOf(address["local"]);
        if (local.length === 0) continue;
        if (family === "inet" && address["dynamic"] === true) dynamic.add(name);
        const prefix = address["prefixlen"];
        const value = typeof prefix === "number" ? local + "/" + String(prefix) : local;
        if (!found.includes(value)) found.push(value);
      }
      addresses.set(name, found);
    }
    return { addresses, dynamic };
  }

  /** `ip -o addr` lines, as BusyBox prints them: `3: wlan0    inet 192.168.1.20/24 ... dynamic ...`. */
  private addAddressLines(result: RunResult, addresses: Map<string, string[]>, dynamic: Set<string>): void {
    if (result.code !== 0) return;
    for (const rawLine of result.stdout.split("\n")) {
      const line = rawLine.replace(/\\\s*/g, " ").trim();
      const match = /^\d+:\s+(\S+)\s+(inet6?)\s+(\S+)(.*)$/.exec(line);
      if (match === null) continue;
      const name = (match[1] ?? "").replace(/@.*$/, "");
      if (name.length === 0) continue;
      const family = match[2] ?? "";
      const value = match[3] ?? "";
      if (value.length === 0 || !value.includes("/")) continue;
      const found: string[] = addresses.get(name) ?? [];
      if (!found.includes(value)) found.push(value);
      if (family === "inet" && (match[4] ?? "").split(/\s+/).includes("dynamic")) dynamic.add(name);
      addresses.set(name, found);
    }
  }

  private async ipGateways(): Promise<Map<string, string>> {
    const gateways = new Map<string, string>();
    const result = await this.runAsync("ip", ["-j", "route"]);
    if (result.code !== 0) {
      // BusyBox's ip route prints `default via 192.168.1.1 dev wlan0 ...`.
      this.addRouteLines(await this.runAsync("ip", ["route"]), gateways);
      return gateways;
    }
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(result.stdout) as unknown;
    } catch {
      return gateways;
    }
    const entries = Array.isArray(parsed) ? (parsed as unknown[]) : [];
    for (const entry of entries) {
      const record = recordOf(entry);
      if (record === null || textOf(record["dst"]) !== "default") continue;
      const dev = textOf(record["dev"]);
      if (dev.length === 0) continue;
      if (!gateways.has(dev)) gateways.set(dev, textOf(record["gateway"]));
    }
    return gateways;
  }

  private addRouteLines(result: RunResult, gateways: Map<string, string>): void {
    if (result.code !== 0) return;
    for (const rawLine of result.stdout.split("\n")) {
      const fields = rawLine.trim().split(/\s+/);
      if ((fields[0] ?? "") !== "default") continue;
      let dev = "";
      let gateway = "";
      for (let i = 1; i < fields.length; i += 1) {
        if (fields[i] === "dev") dev = fields[i + 1] ?? "";
        else if (fields[i] === "via") gateway = fields[i + 1] ?? "";
      }
      if (dev.length === 0 || gateways.has(dev)) continue;
      gateways.set(dev, gateway);
    }
  }

  /** NetworkManager's IP4.METHOD for an interface; never its SSID or connection name. */
  private async nmMethod(name: string): Promise<string> {
    const result = await this.runAsync("nmcli", ["-t", "-f", "IP4.METHOD", "dev", "show", name]);
    if (result.code !== 0) return "";
    const first = (result.stdout.split("\n")[0] ?? "").trim().toLowerCase();
    const colon = first.lastIndexOf(":");
    const value = colon >= 0 ? first.slice(colon + 1) : first;
    if (value === "auto") return "DHCP";
    if (value === "manual") return "static";
    return "";
  }

  private async networkdStatus(name: string): Promise<{ state: string; dhcp: boolean }> {
    const result = await this.runAsync("networkctl", ["--json=short", "status", name]);
    if (result.code !== 0) return { state: "", dhcp: false };
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(result.stdout) as unknown;
    } catch {
      return { state: "", dhcp: false };
    }
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    const record = recordOf(first);
    if (record === null) return { state: "", dhcp: false };
    return {
      state: textOf(record["State"]) || textOf(record["state"]),
      dhcp: this.hasDhcp(record),
    };
  }

  private hasDhcp(record: Record<string, unknown>): boolean {
    for (const [key, value] of Object.entries(record)) {
      if (!key.toLowerCase().includes("dhcp")) continue;
      if (value === true || value === 1) return true;
      if (typeof value === "string") {
        const lower = value.toLowerCase();
        if (lower.length > 0 && lower !== "no" && lower !== "false" && lower !== "disabled") return true;
      }
      if (typeof value === "object" && value !== null) return true;
    }
    return false;
  }

  private async dnsServers(): Promise<string[]> {
    const result = await this.runAsync("resolvectl", ["dns"]);
    if (result.code === 0) {
      const found: string[] = [];
      for (const rawLine of result.stdout.split("\n")) {
        const colon = rawLine.indexOf(":");
        if (colon < 0) continue;
        for (const token of rawLine.slice(colon + 1).trim().split(/\s+/)) {
          if (!this.looksLikeAddress(token)) continue;
          if (!found.includes(token)) found.push(token);
        }
      }
      const real: string[] = [];
      for (const server of found) if (server !== "127.0.0.53") real.push(server);
      if (real.length > 0) return real;
    }
    const servers: string[] = [];
    for (const rawLine of readText(this.resolvConf).split("\n")) {
      const line = rawLine.trim();
      if (!line.startsWith("nameserver")) continue;
      const fields = line.split(/\s+/);
      const server = fields[1] ?? "";
      if (this.looksLikeAddress(server) && !servers.includes(server)) servers.push(server);
    }
    return servers;
  }

  private looksLikeAddress(value: string): boolean {
    if (value.length === 0) return false;
    if (value.includes("(") || value.includes(")") || value === "(none)") return false;
    return value.includes(".") || value.includes(":");
  }

  private reportedUpdate(): UpdateFile {
    const idle: UpdateFile = { available: "", state: "idle", message: "", checked: 0, previous: "", changes: [] };
    const record = recordOf(readJson(this.updateState));
    if (record === null) return idle;
    const checked = record["checked"];
    return {
      available: textOf(record["available"]),
      state: updateStateOf(record["state"]),
      message: textOf(record["message"]),
      checked: typeof checked === "number" && Number.isFinite(checked) ? checked : 0,
      previous: textOf(record["previous"]),
      changes: updateChangesOf(record["changes"]),
    };
  }

  private updateServer(): string {
    let names: string[] = [];
    try {
      names = readdirSync(this.transfersDir);
    } catch {
      return "";
    }
    names.sort();
    for (const name of names) {
      if (!name.endsWith(".transfer")) continue;
      const raw = readText(join(this.transfersDir, name));
      let section = "";
      for (const rawLine of raw.split("\n")) {
        const line = rawLine.trim();
        if (line.startsWith("[") && line.endsWith("]")) {
          section = line.slice(1, -1).trim();
          continue;
        }
        if (section !== "Source") continue;
        const at = line.indexOf("=");
        if (at <= 0) continue;
        const key = line.slice(0, at).trim();
        if (key !== "Path" && key !== "URL") continue;
        let value = line.slice(at + 1).trim();
        if (value.length >= 2) {
          const first = value[0];
          const last = value[value.length - 1];
          if ((first === '"' && last === '"') || (first === "'" && last === "'")) value = value.slice(1, -1);
        }
        return value;
      }
    }
    return "";
  }

  private request(action: string): void {
    try {
      mkdirSync(this.requestsDir, { recursive: true });
      // A new file every time: carlos-root sees a file made, never one rewritten, so a request left
      // unanswered would otherwise hide every later one of its name.
      rmSync(join(this.requestsDir, action), { force: true });
      writeFileSync(join(this.requestsDir, action), String(this.now()) + "\n", { mode: 0o644 });
    } catch (error) {
      throw new Error("could not ask the system to " + action + ": " + messageOf(error));
    }
  }

  private memory(): { total: number; available: number } {
    let total = 0;
    let available = 0;
    let free = 0;
    for (const rawLine of readText(this.meminfo).split("\n")) {
      const match = /^([A-Za-z_]+):\s+(\d+)\s*kB$/.exec(rawLine.trim());
      if (match === null) continue;
      const key = match[1] ?? "";
      const value = Number(match[2] ?? "0") * 1024;
      if (key === "MemTotal") total = value;
      else if (key === "MemAvailable") available = value;
      else if (key === "MemFree") free = value;
    }
    return { total, available: available > 0 ? available : free };
  }

  private sealed(): boolean {
    let names: string[] = [];
    try {
      names = readdirSync(this.sysBlock);
    } catch {
      return false;
    }
    for (const name of names) {
      if (!name.startsWith("dm-")) continue;
      if (readText(join(this.sysBlock, name, "dm", "name")).trim() === "usr") return true;
    }
    return false;
  }

  private diskStorage(): Storage {
    try {
      const info = statfsSync(this.home);
      return { total: info.bsize * info.blocks, free: info.bsize * info.bavail };
    } catch {
      return { total: 0, free: 0 };
    }
  }
}

export const settingsService = (settings: Settings): Service =>
  defineService({
    name: "settings",
    methods: [
      method("display", [], () => settings.display()),
      method("setScale", ["string", "number"], (args) => settings.setScale(args.str(0), args.num(1))),
      method("setMode", ["string", "number", "number"], (args) => settings.setMode(args.str(0), args.num(1), args.num(2))),
      whileLocked(method("screenSettings", [], () => settings.screenSettings())),
      asyncMethod("setScreenOffSeconds", ["number"], (args) => settings.setScreenOffSeconds(args.num(0))),
      asyncMethod("setSleepAfterSeconds", ["number"], (args) => settings.setSleepAfterSeconds(args.num(0))),
      asyncMethod("setScreenOffAuto", ["boolean"], (args) => settings.setScreenOffAuto(args.bool(0))),
      asyncMethod("setDeviceMode", ["string"], (args) => settings.setDeviceMode(args.str(0))),
      method("updates", [], () => settings.updates()),
      asyncMethod("updateNotes", ["string"], (args) => settings.updateNotes(args.str(0))),
      method("checkUpdates", [], () => settings.checkUpdates()),
      method("installUpdate", [], () => settings.installUpdate()),
      method("rollbackUpdate", [], () => settings.rollbackUpdate()),
      method("setUpdateChannel", ["string"], (args) => settings.setUpdateChannel(args.str(0))),
      method("about", [], () => settings.about()),
    ],
    events: ["sleepNotice"],
  });
