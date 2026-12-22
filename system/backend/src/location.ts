/**
 * @file The phone's position, read from the modem's GPS through ModemManager (`mmcli`), and given
 * to controlled frames over CDP. The position may come from the modem's GPS or from a fixed place
 * the person set (accuracy 5000 m); the GPS is never powered for a set place, and a workout hold
 * gets nothing from one, since a fixed point is not a track. The system's Location switch is on by
 * default; while it is off, starts and holds are counted but do not power the GPS or give a place,
 * one-off readings answer null at once, and turning it off powers the GPS off at once and clears
 * any frame's position. While it is on, the GPS is turned on only while some frame or hold uses
 * location, and off again a little after the last one stops, for the battery. At construction the
 * modem is looked for with `mmcli -L`: without one there is no GPS source, starting logs once and
 * nothing breaks. Cell-tower location is still to do; nothing here asks a third party.
 */
import { run as hostRun } from "../host/run.ts";
import type { Runner as Run } from "../host/run.ts";
import type { LocationPlace, LocationSource, LocationSourceChoice, LocationStatus } from "../contract.ts";
import type { Frame } from "../engine/engine.ts";

/** What a reading from the GPS gives, before the clock stamps it. */
export interface ParsedPosition {
  latitude: number;
  longitude: number;
  /** Metres; ModemManager's raw GPS does not say, so a small honest default. */
  accuracy: number;
  altitude?: number;
}

/** One position, as frames and the backend see it. */
export interface Position extends ParsedPosition {
  /** Milliseconds since the epoch, from the source's clock. */
  at: number;
}

/** The GPS raw output has no accuracy of its own; 10 m is a conservative outdoor fix. */
const GPS_ACCURACY = 10;
/** A fixed place the person set is a neighbourhood-sized point, not a GPS fix. */
const PLACE_ACCURACY = 5000;
/** How long the modem listing may take at start. */
const PROBE_TIMEOUT_MS = 2000;

const LIST_ARGS = ["-L"];
const ENABLE_ARGS = ["-m", "any", "--location-enable-gps-nmea", "--location-enable-gps-raw"];
const DISABLE_ARGS = ["-m", "any", "--location-disable-gps-nmea", "--location-disable-gps-raw"];
const GET_ARGS = ["-m", "any", "--location-get"];

const NUMBER = "([-+]?\\d+(?:\\.\\d+)?)";

const numberFrom = (value: unknown): number => {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value.trim()) : NaN;
  return Number.isFinite(parsed) ? parsed : NaN;
};

/** A field in mmcli's human output: `Latitude: 37.7749`, whatever indentation or `|` precedes it. */
const field = (text: string, name: string): number => {
  const match = new RegExp("\\b" + name + "\\s*:\\s*" + NUMBER, "i").exec(text);
  return match === null ? NaN : numberFrom(match[1]);
};

/** The first object anywhere in a JSON document that holds both a latitude and a longitude. */
const rawFromJson = (value: unknown): Record<string, unknown> | null => {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = rawFromJson(item);
      if (found !== null) return found;
    }
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (Number.isFinite(numberFrom(record["latitude"])) && Number.isFinite(numberFrom(record["longitude"]))) return record;
  for (const item of Object.values(record)) {
    const found = rawFromJson(item);
    if (found !== null) return found;
  }
  return null;
};

/**
 * A position from `mmcli --location-get`'s output, or null when it holds none (the GPS is off,
 * still looking, or the modem says "n/a"). Accepts mmcli's human output and its `-J` JSON: both
 * name the raw GPS fields `Latitude`, `Longitude` and `Altitude`.
 * @param text
 */
export const parseLocation = (text: string): ParsedPosition | null => {
  if (typeof text !== "string" || text.trim().length === 0) return null;
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    let value: unknown = null;
    try {
      value = JSON.parse(trimmed) as unknown;
    } catch {
      value = null;
    }
    const raw = rawFromJson(value);
    if (raw === null) return null;
    const latitude = numberFrom(raw["latitude"]);
    const longitude = numberFrom(raw["longitude"]);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    const accuracy = numberFrom(raw["accuracy"]);
    const altitude = numberFrom(raw["altitude"]);
    const position: ParsedPosition = {
      latitude,
      longitude,
      accuracy: Number.isFinite(accuracy) && accuracy > 0 ? accuracy : GPS_ACCURACY,
    };
    if (Number.isFinite(altitude)) position.altitude = altitude;
    return position;
  }
  const latitude = field(text, "Latitude");
  const longitude = field(text, "Longitude");
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  const accuracy = field(text, "Accuracy");
  const altitude = field(text, "Altitude");
  const position: ParsedPosition = {
    latitude,
    longitude,
    accuracy: Number.isFinite(accuracy) && accuracy > 0 ? accuracy : GPS_ACCURACY,
  };
  if (Number.isFinite(altitude)) position.altitude = altitude;
  return position;
};

/** A place the person set, or null when it has no usable name or coordinates. */
const normalizePlace = (value: unknown): LocationPlace | null => {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const name = typeof record["name"] === "string" ? record["name"].trim() : "";
  const latitude = numberFrom(record["latitude"]);
  const longitude = numberFrom(record["longitude"]);
  if (name.length === 0 || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { name, latitude, longitude };
};

/** Whether `mmcli -L` lists a modem (anything but an empty answer or "No modems were found"). */
const hasModem = (text: string): boolean =>
  text.split(/\r?\n/).some((line) => {
    const trimmed = line.trim();
    return trimmed.length > 0 && !/no modems/i.test(trimmed);
  });

/** The timers the source uses, injected so tests can drive the clock. */
export interface Timers {
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
}

/** The controlled frames the source feeds. */
export interface LocationFrames {
  /** The frames to give a position, as a plain list. */
  all: () => Frame[];
}

export interface LocationOptions {
  run?: Run;
  now?: () => number;
  timers?: Timers;
  /** How often the GPS is read while in use. */
  pollMs?: number;
  /** How long the GPS stays on after the last frame stops using it. */
  offMs?: number;
  log?: (text: string) => void;
  frames?: LocationFrames;
}

const defaultRun: Run = (command, args, options) =>
  hostRun(command, args, {
    timeoutMs: options?.timeoutMs ?? 4000,
    stdin: options?.stdin,
    env: options?.env,
    cwd: options?.cwd,
  });

const defaultTimers: Timers = {
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};

/**
 * The GPS while frames use it. `start` and `stop` are counted (each true adds one, each false
 * removes one, never below zero): the GPS is enabled once on the first start, read every `pollMs`,
 * and disabled `offMs` after the last stop. While a position is known and the GPS is in use,
 * every controlled frame's session gets the engine's geolocation override; on the last stop the
 * overrides are cleared at once (a frame then gets "position unavailable", which is honest).
 */
export class Location {
  private run: Run;
  private now: () => number;
  private timers: Timers;
  private pollMs: number;
  private offMs: number;
  private log: (text: string) => void;
  private frames: LocationFrames | null;
  private users = 0;
  private generation = 0;
  /** The system switch: true unless the person turned Location off. */
  private allowed = true;
  /** Whether the GPS is powered through mmcli now. */
  private powered = false;
  /** Whether the modem is listed by `mmcli -L`; a failed enable clears it too. */
  private source = false;
  /** Where position comes from: the modem's GPS or the fixed place the person set. */
  private mode: LocationSource = "gps";
  /** The fixed place, when one was chosen. */
  private place: LocationPlace | null = null;
  /** The modem listing read at start. */
  private sourceProbe: Promise<void>;
  private stopped = true;
  private failureLogged = false;
  private pollTimer: unknown = null;
  private offTimer: unknown = null;
  private current: Position | null = null;
  private waiters = new Set<(position: Position | null) => void>();
  private listeners = new Set<(position: Position) => void>();
  /** The interval a workout asked for while it holds the GPS without a frame, or 0 for none. */
  private holdMs = 0;
  /** How many of `users` are holds (workouts), which get nothing from a set place. */
  private holds = 0;

  constructor(options: LocationOptions = {}) {
    this.run = options.run ?? defaultRun;
    this.now = options.now ?? Date.now;
    this.timers = options.timers ?? defaultTimers;
    this.pollMs = options.pollMs ?? 2000;
    this.offMs = options.offMs ?? 30000;
    this.log = options.log ?? ((text) => process.stderr.write("carlos-shell: " + text + "\n"));
    this.frames = options.frames ?? null;
    this.sourceProbe = this.probeSource();
  }

  /** Look for a modem with `mmcli -L`; no modem listed means no GPS source. */
  private async probeSource(): Promise<void> {
    try {
      const result = await this.run("mmcli", LIST_ARGS, { timeoutMs: PROBE_TIMEOUT_MS });
      this.source = result.code === 0 && hasModem(result.stdout);
    } catch {
      this.source = false;
    }
  }

  /** The last position read, or null when none is known. */
  get position(): Position | null {
    return this.current;
  }

  /** Whether any frame is using location right now. */
  get inUse(): boolean {
    return this.users > 0;
  }

  /** Whether the system's Location switch is on. */
  get enabled(): boolean {
    return this.allowed;
  }

  /** The switch, its source mode, whether this machine has a GPS source, and whether the GPS is powered now. */
  status(): LocationStatus {
    return { enabled: this.allowed, source: this.source, on: this.powered, mode: this.mode };
  }

  /**
   * Keep the fixed place for when the source is "place"; when it already is, frames using
   * location get the new place at once.
   * @param place
   */
  setPlace(place: LocationPlace | null): void {
    this.place = normalizePlace(place);
    if (this.mode === "place") this.applyPlace();
  }

  /**
   * Choose the source and its place. "place" stops the GPS at once and feeds the place to frames
   * using location; "gps" clears the place and powers the GPS again when users are counted. The
   * Location switch off wins over both.
   * @param input
   */
  async setLocationSource(input: LocationSourceChoice): Promise<void> {
    const choice = (typeof input === "object" && input !== null ? input : {}) as Partial<LocationSourceChoice>;
    const nextMode: LocationSource = choice.source === "place" ? "place" : "gps";
    this.mode = nextMode;
    this.place = normalizePlace(choice.place ?? null);
    if (!this.allowed) {
      this.current = null;
      this.clearOverrides();
      return;
    }
    if (nextMode === "place") {
      await this.stopGpsNow();
      this.applyPlace();
      return;
    }
    this.current = null;
    this.clearOverrides();
    if (this.users > 0) await this.powerOn();
  }

  /**
   * The person's Location switch. Off stops the GPS and clears any frame's position at once,
   * keeping the users and holds counted; on powers the GPS again when any are counted.
   * @param on
   */
  async setEnabled(on: boolean): Promise<void> {
    if (this.allowed === on) return;
    this.allowed = on;
    if (!on) {
      await this.stopGpsNow();
      for (const waiter of [...this.waiters]) waiter(null);
      return;
    }
    if (this.users > 0) {
      if (this.mode === "place") this.applyPlace();
      else await this.powerOn();
    }
  }

  /** One frame (or a user of the GPS) starts; the GPS comes on with the first while enabled. */
  async start(): Promise<void> {
    if (this.users > 0) {
      this.users += 1;
      if (this.allowed && this.mode === "place") this.applyPlace();
      return;
    }
    this.users = 1;
    if (!this.allowed) {
      this.stopped = true;
      this.generation += 1;
      this.clearPoll();
      this.current = null;
      this.clearOverrides();
      return;
    }
    if (this.mode === "place") {
      this.applyPlace();
      return;
    }
    await this.powerOn();
  }

  /** Turn the GPS off at once, cancelling any pending off timer and clearing frames' positions. */
  private async stopGpsNow(): Promise<void> {
    if (this.offTimer !== null) {
      this.timers.clearTimeout(this.offTimer);
      this.offTimer = null;
    }
    this.stopped = true;
    this.generation += 1;
    this.clearPoll();
    this.current = null;
    this.clearOverrides();
    await this.disable();
  }

  /** Feed a set place to frames using location; holds (workouts) get nothing from it. */
  private applyPlace(): void {
    if (!this.allowed || this.mode !== "place") return;
    const frameUsers = this.users - this.holds;
    if (frameUsers <= 0) {
      this.current = null;
      this.clearOverrides();
      return;
    }
    const place = this.place;
    if (place === null) {
      this.stopped = true;
      this.current = null;
      this.clearOverrides();
      return;
    }
    if (this.offTimer !== null) {
      this.timers.clearTimeout(this.offTimer);
      this.offTimer = null;
    }
    this.generation += 1;
    this.clearPoll();
    this.stopped = false;
    const position: Position = {
      latitude: place.latitude,
      longitude: place.longitude,
      accuracy: PLACE_ACCURACY,
      at: this.now(),
    };
    this.current = position;
    const frames = this.frames;
    if (frames === null) return;
    for (const frame of frames.all()) this.override(frame, position);
  }

  /** Power the source on for counted users and take the first reading. */
  private async powerOn(): Promise<void> {
    await this.sourceProbe;
    const generation = ++this.generation;
    if (this.offTimer !== null) {
      this.timers.clearTimeout(this.offTimer);
      this.offTimer = null;
    }
    this.stopped = false;
    if (!this.powered) {
      if (!this.source) {
        this.noSource("no modem listed by mmcli");
        if (generation === this.generation) {
          this.stopped = true;
          this.users = 0;
        }
        return;
      }
      const ready = await this.enable();
      if (!ready) {
        this.source = false;
        if (generation === this.generation) {
          this.stopped = true;
          this.users = 0;
        }
        return;
      }
      this.powered = true;
      if (generation !== this.generation || this.stopped) {
        await this.disable();
        return;
      }
    }
    await this.pollOnce(generation);
  }

  /** One user stops; with the last, the overrides clear and the GPS is disabled `offMs` later. */
  stop(): void {
    if (this.users === 0) return;
    this.users -= 1;
    if (this.mode === "place" && this.users - this.holds <= 0) {
      this.current = null;
      this.clearOverrides();
      if (this.users > 0) return;
    }
    if (this.users > 0) return;
    this.stopped = true;
    this.generation += 1;
    this.clearPoll();
    this.current = null;
    this.clearOverrides();
    if (this.offTimer !== null) this.timers.clearTimeout(this.offTimer);
    if (!this.powered) return;
    const generation = this.generation;
    this.offTimer = this.timers.setTimeout(() => {
      this.offTimer = null;
      if (generation !== this.generation || this.users > 0) return;
      void this.disable();
    }, this.offMs);
  }

  /**
   * One reading for a caller that is not a frame (the weather's "here"): start the source, resolve
   * on the first fix or with null after `timeoutMs`, then stop. The counted start and stop stay
   * balanced even when there is no modem.
   * @param timeoutMs
   */
  locateOnce(timeoutMs = 60000): Promise<{ latitude: number; longitude: number } | null> {
    if (!this.allowed) return Promise.resolve(null);
    if (this.mode === "place") {
      const place = this.place;
      return Promise.resolve(place === null ? null : { latitude: place.latitude, longitude: place.longitude });
    }
    return new Promise((resolve) => {
      let settled = false;
      let timer: unknown = null;
      const finish = (position: Position | null): void => {
        if (settled) return;
        settled = true;
        if (timer !== null) this.timers.clearTimeout(timer);
        this.waiters.delete(waiter);
        this.stop();
        resolve(position === null ? null : { latitude: position.latitude, longitude: position.longitude });
      };
      const waiter = (position: Position | null): void => finish(position);
      this.waiters.add(waiter);
      timer = this.timers.setTimeout(() => finish(this.current), timeoutMs);
      void this.start().then(() => {
        if (!settled && this.current !== null) finish(this.current);
      }, () => finish(null));
    });
  }

  /**
   * A caller that is not a frame (a workout) holds the GPS and hears every position read, about
   * `intervalMs` apart. A fixed place is a single point, not a workout track, so a hold gets
   * nothing from one. The returned release stops the hold; a hold and a release are counted like
   * a frame's starts and stops.
   * @param listener called with each new position
   * @param intervalMs how often the reading is taken while the hold lasts
   */
  async hold(listener: (position: Position) => void, intervalMs = 1000): Promise<void> {
    this.listeners.add(listener);
    if (this.holdMs === 0 || intervalMs < this.holdMs) this.holdMs = intervalMs;
    this.holds += 1;
    await this.start();
  }

  /** One hold stops; with the last the reading returns to the frames' own interval. @param listener */
  release(listener: (position: Position) => void): void {
    this.listeners.delete(listener);
    if (this.listeners.size === 0) this.holdMs = 0;
    if (this.holds > 0) this.holds -= 1;
    this.stop();
  }

  /**
   * A controlled frame just attached: while a position is known and location is in use, it gets
   * the override too.
   * @param frame
   */
  attach(frame: Frame): void {
    if (this.users === 0 || this.current === null) return;
    this.override(frame, this.current);
  }

  /** Log once that there is no GPS source, with the reason. */
  private noSource(reason: string): false {
    if (!this.failureLogged) {
      this.failureLogged = true;
      this.log("no modem location source: " + reason);
    }
    return false;
  }

  private async enable(): Promise<boolean> {
    const result = await this.run("mmcli", ENABLE_ARGS);
    if (result.code === 0) return true;
    const reason = result.stderr.trim() || result.stdout.trim() || "mmcli exited " + String(result.code);
    return this.noSource(reason);
  }

  private async disable(): Promise<void> {
    if (!this.powered) return;
    this.powered = false;
    const result = await this.run("mmcli", DISABLE_ARGS);
    if (result.code !== 0) {
      const reason = result.stderr.trim() || "mmcli exited " + String(result.code);
      this.log("could not turn the GPS off: " + reason);
    }
  }

  private clearPoll(): void {
    if (this.pollTimer !== null) {
      this.timers.clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private schedulePoll(generation: number): void {
    this.pollTimer = this.timers.setTimeout(() => {
      this.pollTimer = null;
      if (generation !== this.generation || this.stopped) return;
      void this.pollOnce(generation);
    }, this.listeners.size > 0 && this.holdMs > 0 ? this.holdMs : this.pollMs);
  }

  private async pollOnce(generation: number): Promise<void> {
    if (generation !== this.generation || this.stopped) return;
    const result = await this.run("mmcli", GET_ARGS);
    if (generation !== this.generation || this.stopped) return;
    if (result.code === 0) {
      const parsed = parseLocation(result.stdout);
      if (parsed !== null) this.updated(parsed);
    }
    if (generation === this.generation && !this.stopped) this.schedulePoll(generation);
  }

  private updated(parsed: ParsedPosition): void {
    if (!this.allowed) return;
    const position: Position = { ...parsed, at: this.now() };
    this.current = position;
    for (const waiter of [...this.waiters]) waiter(position);
    for (const listener of [...this.listeners]) listener(position);
    const frames = this.frames;
    if (frames === null) return;
    for (const frame of frames.all()) this.override(frame, position);
  }

  private override(frame: Frame, position: Position): void {
    this.setPosition(frame, position);
  }

  private clearOverrides(): void {
    const frames = this.frames;
    if (frames === null) return;
    for (const frame of frames.all()) this.setPosition(frame, null);
  }

  private setPosition(frame: Frame, position: Position | null): void {
    try {
      frame.setPosition(position).catch((error: unknown) => {
        this.log("a frame's position could not be set: " + (error instanceof Error ? error.message : String(error)));
      });
    } catch (error) {
      this.log("could not give a frame the position: " + (error instanceof Error ? error.message : String(error)));
    }
  }
}
