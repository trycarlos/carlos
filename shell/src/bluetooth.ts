/**
 * @file The system's Bluetooth over BlueZ: the adapter's power and name, a scan, the paired and
 * found devices, and pairing, connecting and forgetting them. One `GetManagedObjects` gives the
 * whole picture, and one `gdbus monitor` wakes a refresh that pushes the state whenever it changed.
 * Pairing questions come from `bluetooth-agent.ts`'s `bluetoothctl`. Every call answers in plain
 * words and never throws; a machine without BlueZ is `available: false` and every action says so.
 */
import type {
  BluetoothDevice,
  BluetoothResult,
  BluetoothState,
  BluetoothStateResult,
} from "../contract.ts";
import { hostname } from "node:os";
import { recordOf } from "../host/check.ts";
import { asyncMethod, defineService, type Service } from "../host/service.ts";
import {
  ADAPTER,
  BATTERY,
  DEVICE,
  OBJECT_MANAGER,
  boolProperty,
  defaultCall,
  defaultMonitor,
  defaultRead,
  interfaceAt,
  keyOf,
  numberProperty,
  plainError,
  stringOf,
  stringsOf,
  type BusCall,
  type BusMonitor,
  type BusRead,
  type BusReply,
} from "./heart.ts";
import { BluetoothAgent } from "./bluetooth-agent.ts";

const PROPERTIES = "org.freedesktop.DBus.Properties";
const REFRESH_MS = 500;
/** How long each kind of call may take; pairing can wait on a person, connecting on the device. */
const TIMEOUT_MS = { default: 5000, pair: 60000, connect: 30000, disconnect: 15000 } as const;
/** The kinds the backend connects after a successful pairing; a watch, strap, phone or computer waits. */
const CONNECT_KINDS: ReadonlyArray<BluetoothDevice["kind"]> = ["headset", "speaker", "keyboard", "mouse", "other"];

const isConnectable = (kind: BluetoothDevice["kind"]): boolean => CONNECT_KINDS.includes(kind);

/** The agent the module drives: start and stop with power, scan, and answer its questions. */
export interface BluetoothAgentControl {
  start(): void;
  stop(): void;
  answer(askId: string, accept: boolean, pin?: string): boolean;
  scanStart(transport: "auto" | "le", uuids?: string[]): boolean;
  scanStop(): boolean;
}

export interface BluetoothOptions {
  /** A D-Bus call; tests give a fake. */
  call?: BusCall;
  /** A BlueZ read through gdbus's text; tests give a fake. */
  read?: BusRead;
  /** The property monitor; tests give a fake. */
  monitor?: BusMonitor;
  emit?: (event: string, value: unknown) => void;
  /** The pairing agent; tests give a fake. */
  agent?: BluetoothAgentControl;
  /** How long a scan runs before it stops itself, 30 s by default. */
  scanMs?: number;
}

const emptyState = (): BluetoothState => ({ available: false, powered: false, name: "", scanning: false, devices: [] });

/** BlueZ's own default adapter name, before carlOS gives it the hostname. */
const isDefaultName = (name: string): boolean => /^BlueZ(?: \d+(?:\.\d+)*)?$/.test(name);

const hasUuid = (uuids: string[], prefix: string): boolean => {
  for (const uuid of uuids) if (uuid.toLowerCase().startsWith(prefix)) return true;
  return false;
};

/** BlueZ's `Icon`, then the service UUIDs, in the model's kinds. */
export const kindOfDevice = (props: Record<string, unknown>): BluetoothDevice["kind"] => {
  const icon = stringOf(props, "Icon").toLowerCase();
  if (icon.includes("headset") || icon.includes("headphone")) return "headset";
  if (icon.includes("speaker") || icon.includes("audio-card")) return "speaker";
  if (icon.includes("keyboard")) return "keyboard";
  if (icon.includes("mouse") || icon.includes("pointer")) return "mouse";
  if (icon.includes("watch")) return "watch";
  if (icon.includes("phone")) return "phone";
  if (icon.includes("computer")) return "computer";
  const uuids = stringsOf(props, "UUIDs");
  if (hasUuid(uuids, "0000180d") || hasUuid(uuids, "00002a37")) return "heart";
  if (hasUuid(uuids, "00001812") || hasUuid(uuids, "00001124")) return "keyboard";
  if (hasUuid(uuids, "00001805")) return "watch";
  if (hasUuid(uuids, "00001108") || hasUuid(uuids, "0000111e") || hasUuid(uuids, "0000111f")) return "headset";
  if (hasUuid(uuids, "0000110b") || hasUuid(uuids, "0000110a") || hasUuid(uuids, "0000110e")) return "speaker";
  return "other";
};

export class Bluetooth {
  private call: BusCall;
  private read: BusRead;
  private monitor: BusMonitor;
  private emit: (event: string, value: unknown) => void;
  private agent: BluetoothAgentControl;
  /** The shared bluetoothctl session, for the heart-rate sensors to scan with too. */
  readonly session: BluetoothAgentControl;
  private scanMs: number;
  private scanning = false;
  private scanTimer: ReturnType<typeof setTimeout> | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private unmonitor: (() => void) | null = null;
  private lastText = "";
  private lastGood: BluetoothState | null = null;
  private lastFailure = "";
  private lastReadFailed = false;
  private nameChecked = false;
  private refreshing = false;
  private refreshAgain = false;

  constructor(options: BluetoothOptions = {}) {
    this.call = options.call ?? defaultCall;
    this.read = options.read ?? defaultRead;
    this.monitor = options.monitor ?? defaultMonitor;
    this.emit = options.emit ?? (() => undefined);
    this.session =
      options.agent ??
      new BluetoothAgent({ emit: (event, value) => this.emit(event, value) });
    this.agent = this.session;
    this.scanMs = options.scanMs ?? 30000;
  }

  /** The whole picture, read from BlueZ now; starts the monitor and the agent on first use. */
  async state(): Promise<BluetoothState> {
    this.ensureMonitor();
    return this.settle();
  }

  /** Turn the adapter on or off through BlueZ; one timeout while turning on is retried once. */
  async setPowered(on: boolean): Promise<BluetoothStateResult> {
    this.ensureMonitor();
    const adapter = await this.adapterPath();
    if (adapter === "") return this.failed("Bluetooth is not available");
    let reply = await this.setProperty(adapter, ADAPTER, "Powered", "b", on ? "true" : "false");
    if (!reply.ok && on && reply.timedOut === true) {
      reply = await this.setProperty(adapter, ADAPTER, "Powered", "b", "true");
    }
    if (!reply.ok) {
      const reason = reply.timedOut === true ? "the Bluetooth chip did not answer" : plainError(reply.error);
      this.noteFailure(on ? "powering Bluetooth on" : "powering Bluetooth off", reason);
      return { ok: false, reason, state: await this.settle() };
    }
    const state = await this.settle();
    return { ok: true, reason: "", state };
  }

  /** Set the adapter's Alias, the name other devices see. */
  async setName(name: string): Promise<BluetoothStateResult> {
    this.ensureMonitor();
    const adapter = await this.adapterPath();
    if (adapter === "") return this.failed("Bluetooth is not available");
    const value = name.trim();
    if (value.length === 0) return { ok: false, reason: "a name is needed", state: await this.settle() };
    const reply = await this.setProperty(adapter, ADAPTER, "Alias", "s", value);
    if (!reply.ok) {
      const reason = plainError(reply.error);
      this.noteFailure("setting the name", reason);
      return { ok: false, reason, state: await this.settle() };
    }
    const state = await this.settle();
    return { ok: true, reason: "", state };
  }

  /** Start a scan (Pairable and Discoverable on, stopping by itself) or stop it. */
  async scan(on: boolean): Promise<BluetoothStateResult> {
    this.ensureMonitor();
    if (!on) {
      await this.stopScan();
      const state = await this.settle();
      return { ok: true, reason: "", state };
    }
    const adapter = await this.adapterPath();
    if (adapter === "") return this.failed("Bluetooth is not available");
    const before = await this.readState();
    if (!before.powered) return { ok: false, reason: "Bluetooth is off", state: before };
    if (!before.scanning) {
      await this.setProperty(adapter, ADAPTER, "Pairable", "b", "true");
      await this.setProperty(adapter, ADAPTER, "Discoverable", "b", "true");
      this.agent.start();
      const started = this.agent.scanStart("auto");
      if (!started) {
        await this.setProperty(adapter, ADAPTER, "Pairable", "b", "false");
        await this.setProperty(adapter, ADAPTER, "Discoverable", "b", "false");
        const reason = "the scan did not start";
        this.noteFailure("starting a scan", reason);
        return { ok: false, reason, state: await this.settle() };
      }
    }
    this.startScanTimer();
    const state = await this.settle();
    return { ok: true, reason: "", state };
  }

  /** Pair with a device by address, then trust it. */
  async pair(id: string): Promise<BluetoothResult> {
    this.ensureMonitor();
    const key = keyOf(id);
    if (key.length === 0) return { ok: false, reason: "a device id is needed" };
    const adapter = await this.adapterPath();
    if (adapter === "") return { ok: false, reason: "Bluetooth is not available" };
    await this.refreshNow();
    const device = await this.devicePath(key);
    if (device === "") return { ok: false, reason: "the device was not found" };
    const objects = await this.objects();
    const props = objects === null ? null : interfaceAt(objects, device, DEVICE);
    const name = props === null ? "" : stringOf(props, "Alias") || stringOf(props, "Name");
    const kind = props === null ? "other" : kindOfDevice(props);
    const paired = await this.call("org.bluez", device, DEVICE, "Pair", "", [], TIMEOUT_MS.pair);
    if (!paired.ok) {
      const reason = paired.timedOut === true ? this.timeoutReason(name) : plainError(paired.error);
      this.noteFailure("pairing", reason);
      return { ok: false, reason };
    }
    const trusted = await this.setProperty(device, DEVICE, "Trusted", "b", "true");
    await this.refreshNow();
    if (!trusted.ok) {
      const reason = plainError(trusted.error);
      this.noteFailure("trusting a device", reason);
      return { ok: false, reason };
    }
    if (isConnectable(kind)) {
      const connected = await this.call("org.bluez", device, DEVICE, "Connect", "", [], TIMEOUT_MS.connect);
      await this.refreshNow();
      if (!connected.ok) {
        const reason = connected.timedOut === true ? this.timeoutReason(name) : plainError(connected.error);
        this.noteFailure("connecting after pairing", reason);
      }
    }
    return { ok: true, reason: "" };
  }

  /** Connect to a device by address. */
  async connect(id: string): Promise<BluetoothResult> {
    return this.deviceCall(id, "Connect", TIMEOUT_MS.connect);
  }

  /** Disconnect a device by address. */
  async disconnect(id: string): Promise<BluetoothResult> {
    return this.deviceCall(id, "Disconnect", TIMEOUT_MS.disconnect);
  }

  /** Remove a device's pairing through the adapter. */
  async forget(id: string): Promise<BluetoothResult> {
    this.ensureMonitor();
    const key = keyOf(id);
    if (key.length === 0) return { ok: false, reason: "a device id is needed" };
    const adapter = await this.adapterPath();
    if (adapter === "") return { ok: false, reason: "Bluetooth is not available" };
    const device = await this.devicePath(key);
    if (device === "") return { ok: false, reason: "the device was not found" };
    const removed = await this.call("org.bluez", adapter, ADAPTER, "RemoveDevice", "o", [device], TIMEOUT_MS.default);
    if (!removed.ok) {
      const reason = plainError(removed.error);
      this.noteFailure("forgetting a device", reason);
      return { ok: false, reason };
    }
    await this.refreshNow();
    return { ok: true, reason: "" };
  }

  /** Answer the agent's question; a question not waiting is ignored. */
  answer(askId: string, accept: boolean, pin?: string): void {
    this.agent.answer(askId, accept, pin);
  }

  /** Stop the scan, the agent and the monitor: the backend is going away. */
  stop(): void {
    void this.stopScan();
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.agent.stop();
    if (this.unmonitor !== null) {
      this.unmonitor();
      this.unmonitor = null;
    }
  }

  private async deviceCall(id: string, method: string, timeoutMs: number): Promise<BluetoothResult> {
    this.ensureMonitor();
    const key = keyOf(id);
    if (key.length === 0) return { ok: false, reason: "a device id is needed" };
    const adapter = await this.adapterPath();
    if (adapter === "") return { ok: false, reason: "Bluetooth is not available" };
    const device = await this.devicePath(key);
    if (device === "") return { ok: false, reason: "the device was not found" };
    const objects = await this.objects();
    const props = objects === null ? null : interfaceAt(objects, device, DEVICE);
    const name = props === null ? "" : stringOf(props, "Alias") || stringOf(props, "Name");
    const reply = await this.call("org.bluez", device, DEVICE, method, "", [], timeoutMs);
    if (!reply.ok && method === "Connect" && (await this.isConnected(device))) {
      // BlueZ answers Connect once every profile has; a phone's audio and hands-free profiles may
      // never answer, while the link is up and the device in use: connected, not a failure.
      await this.refreshNow();
      return { ok: true, reason: "" };
    }
    if (!reply.ok) {
      const reason = reply.timedOut === true ? this.timeoutReason(name) : plainError(reply.error);
      this.noteFailure(method === "Connect" ? "connecting" : "disconnecting", reason);
      return { ok: false, reason };
    }
    await this.refreshNow();
    return { ok: true, reason: "" };
  }

  /** Whether BlueZ holds the device at `path` connected now. */
  private async isConnected(path: string): Promise<boolean> {
    const objects = await this.objects();
    const props = objects === null ? null : interfaceAt(objects, path, DEVICE);
    return props !== null && boolProperty(props, "Connected");
  }

  /** Plain words for a call killed at its timeout, naming the device when it is known. */
  private timeoutReason(name: string): string {
    return name.length > 0 ? name + " did not answer in time" : "the device did not answer in time";
  }

  private async failed(reason: string): Promise<BluetoothStateResult> {
    return { ok: false, reason, state: await this.settle() };
  }

  /** Read the state, fix BlueZ's default name, start or stop the agent, and push what changed. */
  private async settle(): Promise<BluetoothState> {
    let state = await this.readState();
    state = await this.ensureName(state);
    if (state.available && state.powered) this.agent.start();
    else this.agent.stop();
    if (!state.powered) this.clearScanTimer();
    this.publish(state);
    return state;
  }

  /** BlueZ's default name becomes the machine's hostname once, the first time it is read. */
  private async ensureName(state: BluetoothState): Promise<BluetoothState> {
    if (this.nameChecked || this.lastReadFailed || !state.available) return state;
    this.nameChecked = true;
    if (!isDefaultName(state.name)) return state;
    const adapter = await this.adapterPath();
    if (adapter === "") return state;
    const reply = await this.setProperty(adapter, ADAPTER, "Alias", "s", hostname());
    if (!reply.ok) {
      this.noteFailure("setting the name", plainError(reply.error));
      return state;
    }
    return this.readState();
  }

  private publish(state: BluetoothState): void {
    const text = JSON.stringify(state);
    if (text === this.lastText) return;
    this.lastText = text;
    this.emit("bluetoothState", state);
  }

  private ensureMonitor(): void {
    if (this.unmonitor !== null) return;
    this.unmonitor = this.monitor(() => {
      this.refresh();
    });
  }

  /** A change BlueZ reported: while scanning, wait to coalesce the flood into one read. */
  private refresh(): void {
    if (this.scanning) {
      if (this.debounceTimer !== null) return;
      const timer = setTimeout(() => {
        this.debounceTimer = null;
        void this.refreshNow();
      }, REFRESH_MS);
      timer.unref();
      this.debounceTimer = timer;
      return;
    }
    void this.refreshNow();
  }

  /** Read once, without overlapping another refresh. */
  private async refreshNow(): Promise<void> {
    if (this.refreshing) {
      this.refreshAgain = true;
      return;
    }
    this.refreshing = true;
    try {
      do {
        this.refreshAgain = false;
        await this.settle();
      } while (this.refreshAgain);
    } finally {
      this.refreshing = false;
    }
  }

  /** One line per failure in a row, in the journal's `carlos-shell:` shape. */
  private noteFailure(what: string, reason: string): void {
    const text = "carlos-shell: bluetooth: " + what + " failed: " + reason;
    if (text === this.lastFailure) return;
    this.lastFailure = text;
    process.stderr.write(text + "\n");
  }

  private async readState(): Promise<BluetoothState> {
    const read = await this.readObjects();
    if (!read.ok || read.objects === null) return this.lastGood ?? emptyState();
    const objects = read.objects;
    const adapter = this.firstAdapter(objects);
    if (adapter === "") {
      this.lastGood = emptyState();
      return this.lastGood;
    }
    const props = interfaceAt(objects, adapter, ADAPTER);
    if (props === null) {
      this.lastGood = emptyState();
      return this.lastGood;
    }
    const scanning = boolProperty(props, "Discovering");
    this.scanning = scanning;
    const state: BluetoothState = {
      available: true,
      powered: boolProperty(props, "Powered"),
      name: stringOf(props, "Alias") || stringOf(props, "Name"),
      scanning,
      devices: this.devicesOf(objects, adapter),
    };
    this.lastGood = state;
    return state;
  }

  private async readObjects(): Promise<{ ok: boolean; objects: Record<string, unknown> | null }> {
    const reply = await this.read("org.bluez", "/", OBJECT_MANAGER, "GetManagedObjects");
    if (!reply.ok) {
      this.lastReadFailed = true;
      this.noteFailure("reading BlueZ", plainError(reply.error));
      return { ok: false, objects: null };
    }
    const objects = recordOf(reply.data);
    if (objects === null) {
      this.lastReadFailed = true;
      this.noteFailure("reading BlueZ", "the answer could not be read");
      return { ok: false, objects: null };
    }
    this.lastReadFailed = false;
    this.lastFailure = "";
    return { ok: true, objects };
  }

  private async objects(): Promise<Record<string, unknown> | null> {
    const read = await this.readObjects();
    return read.ok ? read.objects : null;
  }

  private firstAdapter(objects: Record<string, unknown>): string {
    for (const entry of Object.entries(objects)) {
      const ifaces = recordOf(entry[1]);
      if (ifaces !== null && recordOf(ifaces[ADAPTER]) !== null) return entry[0];
    }
    return "";
  }

  private async adapterPath(): Promise<string> {
    const objects = await this.objects();
    return objects === null ? "" : this.firstAdapter(objects);
  }

  private devicesOf(objects: Record<string, unknown>, adapter: string): BluetoothDevice[] {
    const devices: BluetoothDevice[] = [];
    for (const entry of Object.entries(objects)) {
      if (!entry[0].startsWith(adapter + "/")) continue;
      const props = interfaceAt(objects, entry[0], DEVICE);
      if (props === null) continue;
      const address = stringOf(props, "Address");
      const battery = interfaceAt(objects, entry[0], BATTERY);
      const rssi = numberProperty(props, "RSSI", Number.NaN);
      devices.push({
        id: address,
        name: stringOf(props, "Alias") || stringOf(props, "Name") || address,
        kind: kindOfDevice(props),
        paired: boolProperty(props, "Paired"),
        connected: boolProperty(props, "Connected"),
        battery: battery === null ? -1 : Math.round(numberProperty(battery, "Percentage", -1)),
        rssi: this.scanning && Number.isFinite(rssi) ? rssi : null,
      });
    }
    devices.sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
    return devices;
  }

  private pathOfDevice(objects: Record<string, unknown>, id: string): string {
    for (const entry of Object.entries(objects)) {
      const props = interfaceAt(objects, entry[0], DEVICE);
      if (props === null) continue;
      if (keyOf(stringOf(props, "Address")) === keyOf(id)) return entry[0];
    }
    return "";
  }

  private async devicePath(id: string): Promise<string> {
    const objects = await this.objects();
    if (objects === null) return "";
    const found = this.pathOfDevice(objects, id);
    if (found !== "") return found;
    const adapter = this.firstAdapter(objects);
    if (adapter === "") return "";
    const guess = adapter + "/dev_" + keyOf(id).replace(/:/g, "_");
    return recordOf(objects[guess]) === null ? "" : guess;
  }

  private async setProperty(path: string, iface: string, key: string, signature: string, value: string): Promise<BusReply> {
    return this.call("org.bluez", path, PROPERTIES, "Set", "ssv", [iface, key, signature, value], TIMEOUT_MS.default);
  }

  private startScanTimer(): void {
    this.clearScanTimer();
    const timer = setTimeout(() => {
      this.scanTimer = null;
      void this.endScan();
    }, this.scanMs);
    timer.unref();
    this.scanTimer = timer;
  }

  private clearScanTimer(): void {
    if (this.scanTimer === null) return;
    clearTimeout(this.scanTimer);
    this.scanTimer = null;
  }

  private async endScan(): Promise<void> {
    await this.stopScan();
    await this.refreshNow();
  }

  private async stopScan(): Promise<void> {
    this.clearScanTimer();
    this.scanning = false;
    this.agent.scanStop();
    const adapter = await this.adapterPath();
    if (adapter === "") return;
    await this.setProperty(adapter, ADAPTER, "Pairable", "b", "false");
    await this.setProperty(adapter, ADAPTER, "Discoverable", "b", "false");
  }
}

export const bluetoothService = (bluetooth: Bluetooth): Service =>
  defineService({
    name: "bluetooth",
    methods: [
      asyncMethod("bluetoothState", [], () => bluetooth.state()),
      asyncMethod("bluetoothSetPowered", ["boolean"], (args) => bluetooth.setPowered(args.bool(0))),
      asyncMethod("bluetoothSetName", ["string"], (args) => bluetooth.setName(args.str(0))),
      asyncMethod("bluetoothScan", ["boolean"], (args) => bluetooth.scan(args.bool(0))),
      asyncMethod("bluetoothPair", ["string"], (args) => bluetooth.pair(args.str(0))),
      asyncMethod("bluetoothConnect", ["string"], (args) => bluetooth.connect(args.str(0))),
      asyncMethod("bluetoothDisconnect", ["string"], (args) => bluetooth.disconnect(args.str(0))),
      asyncMethod("bluetoothForget", ["string"], (args) => bluetooth.forget(args.str(0))),
      asyncMethod("bluetoothAnswer", ["string", "boolean", "value"], (args) => {
        bluetooth.answer(args.str(0), args.bool(1), args.str(2));
        return Promise.resolve(undefined);
      }),
    ],
    events: ["bluetoothState", "bluetoothAsk"],
  });
