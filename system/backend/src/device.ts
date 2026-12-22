/**
 * @file The device's state the backend owns (`@carlos/models/device.ts`): each reading is a value the
 * page mirrors, read at the start, again every 30 seconds for the battery, the modem and the
 * network, when the page asks (`device.refresh`) and after each of the device's actions, which are
 * served beside carlOS's actions, and the lock's session each time its client says it changed. A
 * failed read keeps the last value with the read's error.
 */
import type { MirrorSignal } from "@lightstart/rpc";
import type { Airplane, Battery, Brightness, Form, Hotspot, MobileData, Modem, Network, Privacy, Reading, ReadingName, Session, Volume, Wifi } from "@carlos/models/device.ts";
import { POLLED_READINGS, READING_NAMES, readingSignal, readingsOf } from "@carlos/models/device.ts";

const POLL = 30000;

/** Where each reading comes from and what changes it: the services that know the device. */
export interface DeviceParts {
  battery(): Promise<Battery>;
  modem(): Promise<Modem>;
  network(): Promise<Network>;
  wifi(): Promise<Wifi>;
  hotspot(): Promise<Hotspot>;
  mobileData(): Promise<MobileData>;
  airplane(): Promise<Airplane>;
  volume(): Promise<Volume>;
  brightness(): Promise<Brightness>;
  privacy(): Promise<Privacy>;
  /** The machine's form; a backend that has not wired a reader yet answers null. */
  form?(): Promise<Form>;
  /** Display state reported by the lock client. */
  session(): Promise<Session>;
  setBrightness(level: number): Promise<Brightness>;
  setVolume(level: number): Promise<Volume>;
  setMuted(muted: boolean): Promise<Volume>;
  setWifi(on: boolean): Promise<Wifi>;
  setHotspot(on: boolean): Promise<Hotspot>;
  setHotspotConfig(name: string, password: string, autoOff: boolean): Promise<Hotspot>;
  setMobileData(on: boolean): Promise<MobileData>;
  /** The choice as the page sent it; the part checks it. */
  setMobileApn(choice: unknown): Promise<MobileData>;
  setAirplane(on: boolean): Promise<Airplane>;
  setBlocking(on: boolean): Promise<Privacy>;
}

/** One reading as `mirror` follows it: its value, its changes, and a subscriber told the value at once. */
export class OwnedReading implements MirrorSignal<unknown> {
  private current: Reading<unknown> = { value: null, error: "" };
  private readonly listeners: Array<(value: unknown) => void> = [];

  get value(): unknown {
    return this.current;
  }

  set value(next: unknown) {
    this.current = next as Reading<unknown>;
    for (const listener of [...this.listeners]) listener(next);
  }

  peek(): unknown {
    return this.current;
  }

  /** The reading as it is now. */
  reading(): Reading<unknown> {
    return this.current;
  }

  subscribe(callback: (value: unknown) => void): () => void {
    this.listeners.push(callback);
    callback(this.current);
    return () => {
      const at = this.listeners.indexOf(callback);
      if (at >= 0) this.listeners.splice(at, 1);
    };
  }
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const hotspotOn = (value: unknown): boolean => typeof value === "object" && value !== null && (value as Record<string, unknown>)["on"] === true;

const field = (payload: unknown, key: string): unknown => (typeof payload === "object" && payload !== null ? (payload as Record<string, unknown>)[key] : undefined);

const levelOf = (payload: unknown): number => {
  const level = field(payload, "level");
  if (typeof level !== "number" || !Number.isFinite(level)) throw new Error("a level is a number from 0 to 100");
  return level;
};

const flagOf = (payload: unknown, key: string): boolean => {
  const flag = field(payload, key);
  if (typeof flag !== "boolean") throw new Error(key + " is true or false");
  return flag;
};

const stringOf = (payload: unknown, key: string): string => {
  const value = field(payload, key);
  if (typeof value !== "string") throw new Error(key + " is text");
  return value;
};

export class DeviceState {
  private readonly parts: DeviceParts;
  private readonly readings = new Map<string, OwnedReading>();
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(parts: DeviceParts) {
    this.parts = parts;
    for (const name of READING_NAMES) this.readings.set(name, new OwnedReading());
  }

  /** Read every reading, then the polled ones every 30 seconds. */
  start(): Promise<void> {
    if (this.timer === null) this.timer = setInterval(() => void this.refresh(POLLED_READINGS), POLL);
    return this.refresh(READING_NAMES);
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  /** A reading as it is now. */
  reading(name: ReadingName): Reading<unknown> {
    return this.owned(name).reading();
  }

  /** Read these readings again. */
  async refresh(names: ReadingName[]): Promise<void> {
    const reads: Promise<void>[] = [];
    for (const name of names) reads.push(this.read(name));
    await Promise.all(reads);
  }

  /** The readings as `defineWorker({ mirror })` takes them, the backend the owner of each. */
  mirrors(): Record<string, { signal: MirrorSignal<unknown>; owner: boolean }> {
    const table: Record<string, { signal: MirrorSignal<unknown>; owner: boolean }> = {};
    for (const name of READING_NAMES) table[readingSignal(name)] = { signal: this.owned(name), owner: true };
    return table;
  }

  /** The device's actions as a serve table: each answers once its reading holds the new state. */
  actions(): Record<string, (payload: unknown) => Promise<null>> {
    const parts = this.parts;
    return {
      "device.refresh": async (payload) => {
        await this.refresh(readingsOf(payload));
        return null;
      },
      "device.setBrightness": async (payload) => this.keep("brightness", await parts.setBrightness(levelOf(payload))),
      "device.setVolume": async (payload) => this.keep("volume", await parts.setVolume(levelOf(payload))),
      "device.setMuted": async (payload) => this.keep("volume", await parts.setMuted(flagOf(payload, "muted"))),
      "device.setWifi": async (payload) => this.keep("wifi", await parts.setWifi(flagOf(payload, "on"))),
      "device.setHotspot": async (payload) => {
        const on = flagOf(payload, "on");
        try {
          this.keep("hotspot", await parts.setHotspot(on));
        } catch (error) {
          await this.refresh(["hotspot", "wifi"]);
          throw error;
        }
        await this.refresh(["wifi"]);
        return null;
      },
      "device.setHotspotConfig": async (payload) => {
        const name = stringOf(payload, "name");
        const password = stringOf(payload, "password");
        const autoOff = flagOf(payload, "autoOff");
        try {
          this.keep("hotspot", await parts.setHotspotConfig(name, password, autoOff));
        } catch (error) {
          await this.refresh(["hotspot"]);
          throw error;
        }
        return null;
      },
      "device.setMobileData": async (payload) => this.keep("mobileData", await parts.setMobileData(flagOf(payload, "on"))),
      "device.setMobileApn": async (payload) => this.keep("mobileData", await parts.setMobileApn(field(payload, "choice"))),
      "device.setAirplane": async (payload) => {
        this.keep("airplane", await parts.setAirplane(flagOf(payload, "on")));
        await this.refresh(["wifi", "mobileData", "modem", "network"]);
        return null;
      },
      "device.setBlocking": async (payload) => this.keep("privacy", await parts.setBlocking(flagOf(payload, "on"))),
    };
  }

  private owned(name: ReadingName): OwnedReading {
    const owned = this.readings.get(name);
    if (owned === undefined) throw new Error("no reading " + name);
    return owned;
  }

  /** A reading's new value, set only when it changed (a poll that finds the same posts nothing). */
  private keep(name: ReadingName, value: unknown): null {
    this.put(name, { value, error: "" });
    return null;
  }

  private put(name: ReadingName, next: Reading<unknown>): void {
    const owned = this.owned(name);
    if (JSON.stringify(owned.reading()) === JSON.stringify(next)) return;
    owned.value = next;
  }

  private async read(name: ReadingName): Promise<void> {
    try {
      const before = this.owned(name).reading().value;
      const value = await this.readOne(name);
      this.keep(name, value);
      if (name === "hotspot" && hotspotOn(before) && !hotspotOn(value)) await this.read("wifi");
    } catch (error) {
      this.put(name, { value: this.owned(name).reading().value, error: messageOf(error) });
    }
  }

  // Omit the default so TypeScript flags any new reading without a handler.
  private readOne(name: ReadingName): Promise<unknown> {
    const parts = this.parts;
    switch (name) {
      case "battery":
        return parts.battery();
      case "modem":
        return parts.modem();
      case "network":
        return parts.network();
      case "wifi":
        return parts.wifi();
      case "hotspot":
        return parts.hotspot();
      case "mobileData":
        return parts.mobileData();
      case "airplane":
        return parts.airplane();
      case "volume":
        return parts.volume();
      case "brightness":
        return parts.brightness();
      case "privacy":
        return parts.privacy();
      case "form":
        return parts.form === undefined ? Promise.reject(new Error("no form reader")) : parts.form();
      case "session":
        return parts.session();
    }
  }
}
