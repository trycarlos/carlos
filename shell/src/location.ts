/**
 * @file The phone's position, read from the modem's GPS through ModemManager (`mmcli`), and given
 * to controlled frames over CDP. The GPS is turned on only while some frame uses location, and
 * off again a little after the last one stops, for the battery. Without a modem or mmcli there is
 * no source: starting logs once and nothing breaks. Cell-tower location is still to do; nothing
 * here asks a third party.
 */
import { run as hostRun } from "../host/run.ts";
import type { Runner as Run } from "../host/run.ts";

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

/** The timers the source uses, injected so tests can drive the clock. */
export interface Timers {
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
}

/** The controlled frames the source feeds: their CDP sessions, and a way to send one a command. */
export interface LocationFrames {
  sessions: () => Iterable<string>;
  send: (sessionId: string, method: string, params?: Record<string, unknown>) => void;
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
 * every controlled frame's session gets `Emulation.setGeolocationOverride`; on the last stop the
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
  private enabled = false;
  private stopped = true;
  private failureLogged = false;
  private pollTimer: unknown = null;
  private offTimer: unknown = null;
  private current: Position | null = null;
  private waiters = new Set<(position: Position | null) => void>();

  constructor(options: LocationOptions = {}) {
    this.run = options.run ?? defaultRun;
    this.now = options.now ?? Date.now;
    this.timers = options.timers ?? defaultTimers;
    this.pollMs = options.pollMs ?? 2000;
    this.offMs = options.offMs ?? 30000;
    this.log = options.log ?? ((text) => process.stderr.write("carlos-shell: " + text + "\n"));
    this.frames = options.frames ?? null;
  }

  /** The last position read, or null when none is known. */
  get position(): Position | null {
    return this.current;
  }

  /** Whether any frame is using location right now. */
  get inUse(): boolean {
    return this.users > 0;
  }

  /** One frame (or a user of the GPS) starts; the GPS comes on with the first. */
  async start(): Promise<void> {
    if (this.users > 0) {
      this.users += 1;
      return;
    }
    this.users = 1;
    const generation = ++this.generation;
    if (this.offTimer !== null) {
      this.timers.clearTimeout(this.offTimer);
      this.offTimer = null;
    }
    this.stopped = false;
    if (!this.enabled) {
      const ready = await this.enable();
      if (generation !== this.generation || this.stopped) return;
      if (!ready) {
        this.stopped = true;
        this.users = 0;
        return;
      }
      this.enabled = true;
    }
    await this.pollOnce(generation);
  }

  /** One user stops; with the last, the overrides clear and the GPS is disabled `offMs` later. */
  stop(): void {
    if (this.users === 0) return;
    this.users -= 1;
    if (this.users > 0) return;
    this.stopped = true;
    this.generation += 1;
    this.clearPoll();
    this.current = null;
    this.clearOverrides();
    if (this.offTimer !== null) this.timers.clearTimeout(this.offTimer);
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
   * A controlled frame's session just attached: while a position is known and location is in use,
   * it gets the override too.
   * @param sessionId
   */
  attach(sessionId: string): void {
    if (this.users === 0 || this.current === null) return;
    this.override(sessionId, this.current);
  }

  private async enable(): Promise<boolean> {
    const result = await this.run("mmcli", ENABLE_ARGS);
    if (result.code === 0) return true;
    if (!this.failureLogged) {
      this.failureLogged = true;
      const reason = result.stderr.trim() || result.stdout.trim() || "mmcli exited " + String(result.code);
      this.log("no modem location source: " + reason);
    }
    return false;
  }

  private async disable(): Promise<void> {
    if (!this.enabled) return;
    this.enabled = false;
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
    }, this.pollMs);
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
    const position: Position = { ...parsed, at: this.now() };
    this.current = position;
    for (const waiter of [...this.waiters]) waiter(position);
    const frames = this.frames;
    if (frames === null) return;
    for (const sessionId of frames.sessions()) this.override(sessionId, position);
  }

  private override(sessionId: string, position: Position): void {
    const params: Record<string, unknown> = {
      latitude: position.latitude,
      longitude: position.longitude,
      accuracy: position.accuracy,
    };
    if (position.altitude !== undefined) params["altitude"] = position.altitude;
    this.send(sessionId, "Emulation.setGeolocationOverride", params);
  }

  private clearOverrides(): void {
    const frames = this.frames;
    if (frames === null) return;
    for (const sessionId of frames.sessions()) this.send(sessionId, "Emulation.clearGeolocationOverride", {});
  }

  private send(sessionId: string, method: string, params: Record<string, unknown>): void {
    const frames = this.frames;
    if (frames === null) return;
    try {
      frames.send(sessionId, method, params);
    } catch (error) {
      this.log("could not give a frame the position: " + (error instanceof Error ? error.message : String(error)));
    }
  }
}
