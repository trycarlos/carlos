/**
 * @file Heart-rate sensors over BlueZ. A scan filters the adapter's discovery to LE and the Heart
 * Rate service, pairs and connects the one picked, and subscribes to the `0x2A37` measurement
 * characteristic. A device belongs to the app that connected it first, kept in
 * `<state>/heart.json`. The notifications come from `bluetooth-gatt.ts`, which owns the LE
 * connection; this file parses them with `parseHeartRate` and pushes `heartRate` events, and while
 * the running workout's app owns the device it also reaches `workout.noteHeart`.
 * A machine without BlueZ answers empty, fails to connect in plain words, and never throws.
 *
 * Reads go through `gdbus` and its GVariant text (through `gvariant.ts`), because `busctl`'s
 * `--json` cannot carry the dictionaries BlueZ answers (a device's ManufacturerData is keyed by a
 * uint16). Calls and property sets that return nothing still go through `busctl`, and one
 * long-running `gdbus monitor` wakes a refresh when any BlueZ property changed. All are fields,
 * so tests feed a fake bus.
 */
import { spawn, type ChildProcess } from "node:child_process";
import type { HeartDevice, HeartOwnedDevice, HeartRateEvent, HeartResult } from "../contract.ts";
import { recordOf } from "../host/check.ts";
import { readJson, writeJson } from "../host/json-file.ts";
import { run as hostRun } from "../host/run.ts";
import { asyncMethod, defineService, type Service } from "../host/service.ts";
import { parseGVariant } from "./gvariant.ts";
import { BluetoothGatt } from "./bluetooth-gatt.ts";

const HEART_SERVICE = "0000180d-0000-1000-8000-00805f9b34fb";
const HEART_CHARACTERISTIC = "00002a37-0000-1000-8000-00805f9b34fb";
const BATTERY_SERVICE = "0000180f-0000-1000-8000-00805f9b34fb";
export const ADAPTER = "org.bluez.Adapter1";
export const DEVICE = "org.bluez.Device1";
export const BATTERY = "org.bluez.Battery1";
export const OBJECT_MANAGER = "org.freedesktop.DBus.ObjectManager";

/** What a D-Bus call answered: its parsed `data`, and plain words when it failed. */
export interface BusReply {
  ok: boolean;
  data: unknown;
  error: string;
  /** The call was killed at its timeout; not every failure has one. */
  timedOut?: boolean;
}

export type BusCall = (
  service: string,
  path: string,
  iface: string,
  method: string,
  signature: string,
  args: string[],
  timeoutMs?: number,
) => Promise<BusReply>;

/** What a read returned: the parsed answer, and plain words when it failed. */
export interface BusReadReply {
  ok: boolean;
  data: unknown;
  error: string;
}

/** A BlueZ read (GetManagedObjects today) through the GVariant-text route. */
export type BusRead = (
  service: string,
  path: string,
  iface: string,
  method: string,
) => Promise<BusReadReply>;

/** The bluetoothctl session a scan can be asked of, as `bluetooth-agent.ts`'s agent is one. */
export interface ScanSession {
  start(): void;
  scanStart(transport: "auto" | "le", uuids?: string[]): boolean;
  scanStop(): boolean;
}

/** Starts a watcher calling `signal` on a BlueZ property change; returns its stop. */
export type BusMonitor = (signal: () => void) => () => void;

/** A heart reading: beats per minute, whether the sensor touches skin, and the RR intervals. */
export interface HeartReading {
  bpm: number;
  contact: boolean | null;
  rr: number[];
}

/** What `Heart` needs of the workout: the running one and where a reading goes. */
export interface HeartWorkout {
  state(): { app: string } | null;
  noteHeart(at: number, bpm: number): void;
}

export interface HeartOptions {
  /** The state folder; ownership lives in `heart.json` under it. */
  dir: string;
  workout?: HeartWorkout | null;
  /** The Bluetooth core that owns the connection; without one this file makes its own. */
  gatt?: BluetoothGatt;
  /** A D-Bus call; tests give a fake. */
  call?: BusCall;
  /** A BlueZ read through gdbus's text; tests give a fake. */
  read?: BusRead;
  /** The property monitor; tests give a fake. */
  monitor?: BusMonitor;
  /** The shared bluetoothctl session for an LE scan; without one the scan uses the bus. */
  session?: ScanSession | null;
  now?: () => number;
  emit?: (event: string, value: unknown) => void;
}

interface Subscription {
  app: string;
}

const isByte = (value: number): boolean => Number.isInteger(value) && value >= 0 && value <= 255;

/**
 * Parse a Heart Rate Measurement notification (`0x2A37`): bit 0 a 16-bit value, bits 1 and 2 the
 * contact status, bit 3 energy expended (skipped), bit 4 RR intervals in 1/1024 s. Answers null
 * for a buffer that does not fit its flags.
 * @param bytes the notification's bytes
 */
export const parseHeartRate = (bytes: number[]): HeartReading | null => {
  if (!Array.isArray(bytes) || bytes.length < 2) return null;
  for (const value of bytes) if (!isByte(value)) return null;
  const flags = bytes[0] as number;
  const wide = (flags & 0x01) !== 0;
  const supported = (flags & 0x04) !== 0;
  const detected = (flags & 0x02) !== 0;
  const energy = (flags & 0x08) !== 0;
  const intervals = (flags & 0x10) !== 0;
  let at = 1;
  let bpm = 0;
  if (wide) {
    if (at + 2 > bytes.length) return null;
    bpm = (bytes[at] as number) | ((bytes[at + 1] as number) << 8);
    at += 2;
  } else {
    if (at + 1 > bytes.length) return null;
    bpm = bytes[at] as number;
    at += 1;
  }
  if (energy) {
    if (at + 2 > bytes.length) return null;
    at += 2;
  }
  const rr: number[] = [];
  if (intervals) {
    while (at < bytes.length) {
      if (at + 2 > bytes.length) return null;
      const value = (bytes[at] as number) | ((bytes[at + 1] as number) << 8);
      rr.push(value / 1024);
      at += 2;
    }
  }
  if (at !== bytes.length) return null;
  return { bpm, contact: supported ? detected : null, rr };
};

/** One line of a BlueZ failure in plain words. */
export const plainError = (text: string): string => {
  const line = text.split("\n")[0] ?? "";
  if (line.trim().length === 0) return "the device did not answer";
  if (/Page Timeout|Host is down|ConnectionAttemptFailed/i.test(line)) return "the device did not answer: is it on, near and ready to pair?";
  if (/Authentication ?Canceled|AuthenticationCanceled|Canceled by user/i.test(line)) return "the pairing was cancelled on the device";
  if (/Authentication ?Rejected|AuthenticationRejected/i.test(line)) return "the device refused to pair";
  if (/UnknownObject|doesn't exist|DoesNotExist/i.test(line)) return "the device is no longer in reach: look for it again";
  if (/AlreadyExists|Already Exists/i.test(line)) return "the device is already paired";
  if (/profile-unavailable|Protocol not available/i.test(line)) return "the device offers nothing this phone can use with it";
  if (/Authentication|Pairing/i.test(line)) return "the device did not pair";
  if (/InProgress/i.test(line)) return "the device is busy";
  if (/NotReady|not ready/i.test(line)) return "the adapter is not ready";
  if (/NotPowered|not powered/i.test(line)) return "Bluetooth is off";
  if (/NotSupported/i.test(line)) return "the device does not support that";
  const cleaned = line.replace(/^.*?(org\.[A-Za-z0-9_.]+\.Error\.[A-Za-z0-9_]+):?\s*/, "").trim();
  return cleaned.length > 0 ? cleaned : "the device did not answer";
};

export const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** `busctl call` with JSON output; a missing busctl or BlueZ is a failed call, not an exception. */
export const defaultCall: BusCall = async (service, path, iface, method, signature, args, timeoutMs = 5000) => {
  const seconds = Math.ceil(timeoutMs / 1000);
  const argv = ["--timeout=" + String(seconds), "--json=short", "call", service, path, iface, method];
  if (signature.length > 0) argv.push(signature, ...args);
  // elogind's busctl writes its errors to syslog, not stderr, unless told otherwise: without
  // this, every failed call came back with no reason at all.
  const result = await hostRun("busctl", argv, { timeoutMs: timeoutMs + 2000, env: { SYSTEMD_LOG_TARGET: "console" } });
  if (result.code !== 0) {
    return {
      ok: false,
      data: null,
      error: result.stderr.trim().replace(/^Call failed:\s*/, "") || result.stdout.trim() || "the device did not answer",
      timedOut: result.timedOut,
    };
  }
  let data: unknown = null;
  try {
    const parsed = recordOf(JSON.parse(result.stdout) as unknown);
    if (parsed !== null) data = parsed["data"];
  } catch {
    data = null;
  }
  return { ok: true, data, error: "" };
};

/**
 * `gdbus call` with GVariant text; a method's single return value is the tuple's first element.
 * A missing gdbus or BlueZ is a failed read, not an exception.
 */
export const defaultRead: BusRead = async (service, path, iface, method) => {
  const result = await hostRun(
    "gdbus",
    ["call", "--system", "--dest", service, "--object-path", path, "--method", iface + "." + method],
    { timeoutMs: 5000 },
  );
  if (result.code !== 0) {
    return { ok: false, data: null, error: result.stderr.trim() || result.stdout.trim() || "the read failed" };
  }
  try {
    const value = parseGVariant(result.stdout);
    const data = Array.isArray(value) && value.length > 0 ? value[0] : value;
    return { ok: true, data, error: "" };
  } catch (error) {
    return { ok: false, data: null, error: error instanceof Error ? error.message : String(error) };
  }
};

/** A `gdbus monitor` on org.bluez; a lost monitor comes back. It only wakes a refresh. */
export const defaultMonitor: BusMonitor = (signal) => {
  let current: ChildProcess | null = null;
  let stopped = false;
  const start = (): void => {
    if (stopped) return;
    let child: ChildProcess;
    try {
      child = spawn("gdbus", ["monitor", "--system", "--dest", "org.bluez"], { stdio: ["ignore", "pipe", "ignore"] });
    } catch {
      setTimeout(start, 2000);
      return;
    }
    current = child;
    child.stdout?.on("data", (chunk: Buffer) => {
      if (!stopped && chunk.toString().includes("PropertiesChanged")) signal();
    });
    child.on("error", () => {
      if (!stopped) setTimeout(start, 2000);
    });
    child.on("exit", () => {
      if (!stopped) setTimeout(start, 2000);
    });
  };
  start();
  return () => {
    stopped = true;
    try {
      current?.kill("SIGTERM");
    } catch {
      // Already gone.
    }
  };
};

/** The property's value inside a managed object's `{ type, data }` record, or the plain value. */
export const valueOf = (props: Record<string, unknown>, key: string): unknown => {
  if (!(key in props)) return undefined;
  const wrapper = recordOf(props[key]);
  if (wrapper !== null && "type" in wrapper && "data" in wrapper) return wrapper["data"];
  return props[key];
};

export const stringOf = (props: Record<string, unknown>, key: string): string => {
  const value = valueOf(props, key);
  return typeof value === "string" ? value : "";
};

export const numberProperty = (props: Record<string, unknown>, key: string, fallback: number): number => {
  const value = valueOf(props, key);
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
};

export const boolProperty = (props: Record<string, unknown>, key: string): boolean => valueOf(props, key) === true;

export const stringsOf = (props: Record<string, unknown>, key: string): string[] => {
  const value = valueOf(props, key);
  if (!Array.isArray(value)) return [];
  const list: string[] = [];
  for (const item of value as unknown[]) if (typeof item === "string") list.push(item);
  return list;
};

/** The interface's properties at a path in a GetManagedObjects answer, or null. */
export const interfaceAt = (objects: Record<string, unknown>, path: string, iface: string): Record<string, unknown> | null => {
  const object = recordOf(objects[path]);
  if (object === null) return null;
  return recordOf(object[iface]);
};

const matchesHeart = (props: Record<string, unknown>): boolean => {
  for (const uuid of stringsOf(props, "UUIDs")) if (uuid.toLowerCase() === HEART_SERVICE) return true;
  return valueOf(props, "RSSI") !== undefined;
};

export const keyOf = (value: string): string => value.trim().toUpperCase();

export class Heart {
  private dir: string;
  private workout: HeartWorkout | null;
  private call: BusCall;
  private read: BusRead;
  private gatt: BluetoothGatt;
  private session: ScanSession | null;
  private clock: () => number;
  private emit: (event: string, value: unknown) => void;
  private owners = new Map<string, string>();
  private subscriptions = new Map<string, Subscription>();
  private held = new Set<string>();

  constructor(options: HeartOptions) {
    this.dir = options.dir;
    this.workout = options.workout ?? null;
    this.call = options.call ?? defaultCall;
    this.read = options.read ?? defaultRead;
    this.session = options.session ?? null;
    this.clock = options.now ?? (() => Date.now());
    this.emit = options.emit ?? (() => undefined);
    this.gatt =
      options.gatt ??
      new BluetoothGatt({
        dir: options.dir,
        call: this.call,
        read: this.read,
        monitor: options.monitor ?? defaultMonitor,
        now: this.clock,
      });
    this.gatt.onValue((event) => this.onValue(event));
    this.load();
  }

  private file(): string {
    return this.dir + "/heart.json";
  }

  private load(): void {
    const record = recordOf(readJson(this.file()));
    if (record === null) return;
    for (const entry of Object.entries(record)) {
      if (typeof entry[1] === "string") this.owners.set(entry[0], entry[1]);
    }
  }

  private save(): void {
    const record: Record<string, string> = {};
    for (const entry of this.owners) record[entry[0]] = entry[1];
    writeJson(this.file(), record);
  }

  /** The managed objects BlueZ answers, or null without BlueZ. */
  private async objects(): Promise<Record<string, unknown> | null> {
    const reply = await this.read("org.bluez", "/", OBJECT_MANAGER, "GetManagedObjects");
    if (!reply.ok) return null;
    const objects = recordOf(reply.data);
    return objects === null ? null : objects;
  }

  private async adapterPath(): Promise<string> {
    const objects = await this.objects();
    if (objects === null) return "";
    for (const entry of Object.entries(objects)) {
      const ifaces = recordOf(entry[1]);
      if (ifaces !== null && recordOf(ifaces[ADAPTER]) !== null) return entry[0];
    }
    return "";
  }

  private pathOfDevice(objects: Record<string, unknown>, id: string): string {
    for (const entry of Object.entries(objects)) {
      const props = interfaceAt(objects, entry[0], DEVICE);
      if (props === null) continue;
      if (keyOf(stringOf(props, "Address")) === keyOf(id)) return entry[0];
    }
    return "";
  }

  private async devicePath(adapter: string, id: string): Promise<string> {
    const objects = await this.objects();
    if (objects === null) return "";
    const found = this.pathOfDevice(objects, id);
    if (found !== "") return found;
    const guess = adapter + "/dev_" + keyOf(id).replace(/:/g, "_");
    return recordOf(objects[guess]) === null ? "" : guess;
  }

  /** One device's reading in the shape both calls answer. */
  private deviceOf(objects: Record<string, unknown>, path: string): HeartDevice | null {
    const props = interfaceAt(objects, path, DEVICE);
    if (props === null) return null;
    const battery = interfaceAt(objects, path, BATTERY);
    return {
      id: stringOf(props, "Address"),
      name: stringOf(props, "Name") || stringOf(props, "Alias"),
      rssi: numberProperty(props, "RSSI", 0),
      battery: battery === null ? -1 : Math.round(numberProperty(battery, "Percentage", -1)),
      paired: boolProperty(props, "Paired"),
    };
  }

  private listOf(objects: Record<string, unknown>): HeartDevice[] {
    const devices: HeartDevice[] = [];
    for (const entry of Object.entries(objects)) {
      const props = interfaceAt(objects, entry[0], DEVICE);
      if (props === null || !matchesHeart(props)) continue;
      const device = this.deviceOf(objects, entry[0]);
      if (device !== null) devices.push(device);
    }
    devices.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
    return devices;
  }

  /**
   * Scan for Heart Rate sensors for `seconds` (1 to 30), pushing `heartDevices` as they appear, and
   * answer what was seen once discovery stops. A machine without BlueZ answers empty.
   * @param seconds how long to scan, clamped to 1..30
   */
  async scan(seconds: number): Promise<HeartDevice[]> {
    const adapter = await this.adapterPath();
    if (adapter === "") return [];
    const length = Math.max(1, Math.min(30, Number.isFinite(seconds) ? Math.round(seconds) : 1));
    if (!(await this.startScan(adapter))) return [];
    const seen = new Map<string, HeartDevice>();
    let announced = "";
    try {
      const deadline = this.clock() + length * 1000;
      for (;;) {
        const objects = await this.objects();
        if (objects !== null) {
          let changed = false;
          for (const device of this.listOf(objects)) {
            if (seen.has(device.id)) continue;
            seen.set(device.id, device);
            changed = true;
          }
          const list = this.devicesIn(seen);
          const text = JSON.stringify(list);
          if (changed && text !== announced) {
            announced = text;
            this.emit("heartDevices", list);
          }
        }
        if (this.clock() >= deadline) break;
        await wait(500);
      }
    } finally {
      await this.stopScan(adapter);
    }
    const list = this.devicesIn(seen);
    this.emit("heartDevices", list);
    return list;
  }

  /** Start an LE-only scan through the shared bluetoothctl, or through the bus without one. */
  private async startScan(adapter: string): Promise<boolean> {
    if (this.session !== null) {
      this.session.start();
      return this.session.scanStart("le", [HEART_SERVICE]);
    }
    const filter = await this.call("org.bluez", adapter, ADAPTER, "SetDiscoveryFilter", "a{sv}", [
      "2",
      "UUIDs",
      "as",
      "1",
      HEART_SERVICE,
      "Transport",
      "s",
      "le",
    ]);
    if (!filter.ok) return false;
    const started = await this.call("org.bluez", adapter, ADAPTER, "StartDiscovery", "", []);
    return started.ok;
  }

  private async stopScan(adapter: string): Promise<void> {
    if (this.session !== null) {
      this.session.scanStop();
      return;
    }
    await this.call("org.bluez", adapter, ADAPTER, "StopDiscovery", "", []);
  }

  private devicesIn(seen: Map<string, HeartDevice>): HeartDevice[] {
    const list: HeartDevice[] = [];
    for (const device of seen.values()) list.push(device);
    list.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
    return list;
  }

  /**
   * Pair (if needed), connect and subscribe to a device's heart-rate characteristic. A device
   * belongs to the app that connected it first.
   * @param app the app asking
   * @param id the device's address, as `heartScan` answered it
   */
  async connect(app: string, id: string): Promise<HeartResult> {
    const key = keyOf(id);
    const owner = this.owners.get(key);
    if (owner !== undefined && owner !== app) return { ok: false, reason: key + " belongs to " + owner };
    const adapter = await this.adapterPath();
    if (adapter === "") return { ok: false, reason: "Bluetooth is not available" };
    if (key.length === 0) return { ok: false, reason: "a device id is needed" };
    const device = await this.devicePath(adapter, key);
    if (device === "") return { ok: false, reason: "the device was not found" };

    const objects = await this.objects();
    const props = objects === null ? null : interfaceAt(objects, device, DEVICE);
    if (props === null) return { ok: false, reason: "the device was not found" };
    const name = stringOf(props, "Alias") || stringOf(props, "Name");
    if (!boolProperty(props, "Paired")) {
      const paired = await this.call("org.bluez", device, DEVICE, "Pair", "", []);
      if (!paired.ok) return { ok: false, reason: plainError(paired.error) };
    }

    this.gatt.grant(app, key, name, [HEART_SERVICE, BATTERY_SERVICE]);
    const connected = await this.gatt.connect(app, key);
    if (!connected.ok) return { ok: false, reason: connected.reason };
    let sensor = false;
    for (const service of connected.services) {
      if (service.uuid !== HEART_SERVICE) continue;
      for (const characteristic of service.characteristics) if (characteristic.uuid === HEART_CHARACTERISTIC) sensor = true;
    }
    if (!sensor) {
      await this.gatt.disconnect(app, key);
      return { ok: false, reason: "the device has no heart rate sensor" };
    }
    const notify = await this.gatt.notify(app, key, HEART_SERVICE, HEART_CHARACTERISTIC, true);
    if (!notify.ok) {
      await this.gatt.disconnect(app, key);
      return { ok: false, reason: notify.reason };
    }

    this.owners.set(key, app);
    this.save();
    this.subscriptions.set(key, { app });
    this.syncHold(app, key);
    return { ok: true, reason: "" };
  }

  /** Disconnect a device and stop listening; its app keeps owning it. */
  async disconnect(id: string): Promise<boolean> {
    const key = keyOf(id);
    const subscription = this.subscriptions.get(key);
    if (subscription === undefined) return false;
    this.subscriptions.delete(key);
    this.releaseHold(key);
    await this.gatt.notify(subscription.app, key, HEART_SERVICE, HEART_CHARACTERISTIC, false);
    await this.gatt.disconnect(subscription.app, key);
    return true;
  }

  /** Remove the app's ownership and BlueZ's pairing; another app's device is refused. */
  async forget(app: string, id: string): Promise<boolean> {
    const key = keyOf(id);
    const owner = this.owners.get(key);
    if (owner !== undefined && owner !== app) return false;
    await this.disconnect(key);
    this.owners.delete(key);
    this.save();
    await this.gatt.revoke(app, key);
    const adapter = await this.adapterPath();
    if (adapter === "") return true;
    const device = await this.devicePath(adapter, key);
    if (device !== "") await this.call("org.bluez", adapter, ADAPTER, "RemoveDevice", "o", [device]);
    return true;
  }

  /** Forget an app entirely: drop its sensors, its ownership and its Bluetooth grants. */
  async forgetApp(app: string): Promise<void> {
    const keys: string[] = [];
    for (const entry of this.owners) if (entry[1] === app) keys.push(entry[0]);
    for (const key of keys) {
      await this.disconnect(key);
      this.owners.delete(key);
    }
    if (keys.length > 0) this.save();
    await this.gatt.forgetApp(app);
  }

  /** The devices an app owns, with whether each is connected now. */
  async devices(app: string): Promise<HeartOwnedDevice[]> {
    const objects = await this.objects();
    const list: HeartOwnedDevice[] = [];
    for (const entry of this.owners) {
      const key = entry[0];
      if (entry[1] !== app) continue;
      const path = objects === null ? "" : this.pathOfDevice(objects, key);
      const props = objects === null || path === "" ? null : interfaceAt(objects, path, DEVICE);
      const device = objects === null || path === "" ? null : this.deviceOf(objects, path);
      list.push({
        id: key,
        name: device === null ? "" : device.name,
        rssi: device === null ? 0 : device.rssi,
        battery: device === null ? -1 : device.battery,
        paired: device === null ? false : device.paired,
        connected: props !== null && boolProperty(props, "Connected"),
      });
    }
    return list;
  }

  /** A value the core read for a subscribed characteristic: parse and push it if it is a heart rate. */
  private onValue(event: { app: string; device: string; characteristic: string; value: string }): void {
    if (event.characteristic !== HEART_CHARACTERISTIC) return;
    const key = keyOf(event.device);
    const subscription = this.subscriptions.get(key);
    if (subscription === undefined || subscription.app !== event.app) return;
    const reading = parseHeartRate(bytesOfBase64(event.value));
    if (reading === null) return;
    const at = this.clock();
    const heartRate: HeartRateEvent = { device: key, app: subscription.app, at, bpm: reading.bpm, rr: reading.rr, contact: reading.contact };
    this.emit("heartRate", heartRate);
    const workout = this.workout === null ? null : this.workout.state();
    if (workout !== null && workout !== undefined && workout.app === subscription.app) this.workout?.noteHeart(at, reading.bpm);
    this.syncHold(subscription.app, key);
  }

  /** A running workout keeps its sensor's connection through the core's hold. */
  private syncHold(app: string, key: string): void {
    const workout = this.workout === null ? null : this.workout.state();
    const running = workout !== null && workout !== undefined && workout.app === app;
    if (running) {
      if (!this.held.has(key)) {
        this.held.add(key);
        this.gatt.hold("workout", key);
      }
    } else {
      this.releaseHold(key);
    }
  }

  private releaseHold(key: string): void {
    if (!this.held.has(key)) return;
    this.held.delete(key);
    this.gatt.release("workout", key);
  }
}

/** The bytes a base64 value carries. */
const bytesOfBase64 = (text: string): number[] => {
  const buffer = Buffer.from(text, "base64");
  const list: number[] = [];
  for (const byte of buffer) list.push(byte);
  return list;
};

export const heartService = (heart: Heart): Service =>
  defineService({
    name: "heart",
    methods: [
      asyncMethod("heartScan", ["number"], (args) => heart.scan(args.num(0))),
      asyncMethod("heartConnect", ["string", "string"], (args) => heart.connect(args.str(0), args.str(1))),
      asyncMethod("heartDisconnect", ["string"], (args) => heart.disconnect(args.str(0))),
      asyncMethod("heartForget", ["string", "string"], (args) => heart.forget(args.str(0), args.str(1))),
      asyncMethod("heartDevices", ["string"], (args) => heart.devices(args.str(0))),
    ],
    events: ["heartDevices", "heartRate"],
  });
