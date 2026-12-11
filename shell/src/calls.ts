/**
 * @file Phone calls over ModemManager: the current call, the log carlOS keeps because the modem
 * forgets (the `call` model, its last 500; the old `calls.json` is brought in once), and the phone's
 * audio routes. mmcli is run the way messages.ts runs it, with a replaceable
 * runner; a D-Bus monitor says when to look again, so a call is not found by polling. Without a
 * modem or mmcli every answer is empty and nothing throws. Numbers are never written to a log.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, renameSync } from "node:fs";
import { join } from "node:path";
import type { CallAudio, CallInfo, CallLogEntry, CallsState } from "../contract.ts";
import { parseJson, recordOf } from "../host/check.ts";
import callModel from "@carlos/models/call.ts";
import { readJson } from "../host/json-file.ts";
import { run as hostRun } from "../host/run.ts";
import type { Runner as Run } from "../host/run.ts";
import { asyncMethod, defineService, type Service } from "../host/service.ts";

export { RunResult } from "../host/run.ts";
export type { Runner as Run, RunOptions } from "../host/run.ts";

/** What calls need of the contacts: a name for a number. */
export interface NameBook {
  nameFor(number: string): string;
}

/** Who a handle belongs to, looked up when a call starts or is logged. */
export interface CallLookup {
  lookup(handle: string): Promise<{ person: string; name: string; picture: string } | null>;
}

export interface CallsOptions {
  /** The directory the old log (`calls.json`) lives in. */
  dir: string;
  contacts?: NameBook;
  /** People, which names the caller from its records; preferred over the old contacts cache. */
  lookup?: CallLookup;
  run?: Run;
  clock?: () => number;
  /** Starts the D-Bus monitor; it calls `changed` when a call event arrives. */
  watch?: (changed: () => void) => void;
  /** Rings (true) or stops ringing (false). */
  ring?: (on: boolean) => void;
  /** Whether the phone's voice device exists. */
  voiceDevice?: () => boolean;
  emitCall?: (call: CallInfo | null) => void;
  emitLog?: (log: CallLogEntry[]) => void;
}

/**
 * The ringtone: feedbackd's phone-incoming-call event, stopped when the call is taken or ends. fbcli
 * ends the feedback when its input ends (its "press RETURN" stop), so its input stays open while it
 * rings, and a line on it stops the ring before the process goes.
 */
const defaultRing = ((): ((on: boolean) => void) => {
  let child: ChildProcess | null = null;
  return (on: boolean): void => {
    if (on) {
      if (child !== null) return;
      let started: ChildProcess;
      try {
        started = spawn("fbcli", ["-E", "phone-incoming-call", "-t", "60"], { stdio: ["pipe", "ignore", "ignore"] });
      } catch {
        return;
      }
      child = started;
      started.stdin?.on("error", () => {
        // fbcli already ended (its 60 s, or feedbackd's answer).
      });
      const gone = (): void => {
        if (child === started) child = null;
      };
      started.on("exit", gone);
      started.on("error", gone);
      return;
    }
    if (child === null) return;
    const ringing = child;
    child = null;
    try {
      ringing.stdin?.end("\n");
    } catch {
      // Already gone.
    }
    setTimeout(() => {
      try {
        ringing.kill("SIGTERM");
      } catch {
        // Already gone.
      }
    }, 500);
  };
})();

/** The D-Bus monitor: any Call event says to look at the modem again; a lost monitor comes back. */
const defaultWatch = (changed: () => void): void => {
  const start = (): void => {
    let child: ChildProcess;
    try {
      child = spawn("gdbus", ["monitor", "--system", "--dest", "org.freedesktop.ModemManager1"], {
        stdio: ["ignore", "pipe", "ignore"],
      });
    } catch {
      setTimeout(start, 2000);
      return;
    }
    child.stdout?.on("data", (chunk: Buffer) => {
      if (chunk.toString().includes("Call")) changed();
    });
    child.on("error", () => setTimeout(start, 2000));
    child.on("exit", () => setTimeout(start, 2000));
  };
  start();
};

/**
 * The audio controls for a call, the phone's only route (the loudspeaker): the q6voice path opened
 * by q6voiced, then the codec's playback and capture mixers. Kept in one place, on and off.
 */
const AUDIO_ON: [string, string][] = [
  ["TERT_MI2S_RX Voice Mixer VoiceMMode1", "1"],
  ["VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3", "1"],
  ["TX DEC0 MUX", "SWR_MIC"],
  ["TX SMIC MUX0", "ADC0"],
  ["TX_AIF1_CAP Mixer DEC0", "1"],
  ["ADC1_MIXER Switch", "1"],
  ["ADC1 Switch", "1"],
];

const AUDIO_OFF: [string, string][] = [
  ["TERT_MI2S_RX Voice Mixer VoiceMMode1", "0"],
  ["VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3", "0"],
  ["ADC1_MIXER Switch", "0"],
  ["ADC1 Switch", "0"],
  ["TX SMIC MUX0", "ZERO"],
  ["TX_AIF1_CAP Mixer DEC0", "0"],
];

const MUTE_CONTROL = "VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3";

/** A number: digits, spaces, +, -, (, ), * and #; at most 32 characters and at least one digit. */
const NUMBER = /^[0-9+\-()*# ]{1,32}$/;

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

const callPathOf = (text: string): string => {
  const match = /\/org\/freedesktop\/ModemManager1\/Call\/\d+/.exec(text);
  return match === null ? "" : match[0];
};

/** ModemManager's call state, as the page names it. */
export const stateOf = (value: string): CallInfo["state"] => {
  if (value === "ringing-in" || value === "waiting") return "ringing";
  if (value === "active") return "active";
  if (value === "held") return "held";
  if (value === "terminated") return "ended";
  if (value === "dialing" || value === "ringing-out") return "dialing";
  return "dialing";
};

const directionOf = (value: string): CallInfo["direction"] => (value.startsWith("out") ? "out" : "in");

const entryOf = (value: unknown): CallLogEntry | null => {
  const record = recordOf(value);
  if (record === null) return null;
  const id = stringOf(record["id"]);
  const number = stringOf(record["number"]);
  if (id.length === 0 || number.length === 0) return null;
  return {
    id,
    number,
    name: stringOf(record["name"]),
    direction: record["direction"] === "out" ? "out" : "in",
    missed: record["missed"] === true,
    at: typeof record["at"] === "number" && Number.isFinite(record["at"]) ? record["at"] : 0,
    seconds: typeof record["seconds"] === "number" && Number.isFinite(record["seconds"]) ? record["seconds"] : 0,
  };
};

/** How many calls the log keeps. */
const LOG_SIZE = 500;

const copyCall = (call: CallInfo): CallInfo => ({ ...call });

const sameCall = (left: CallInfo | null, right: CallInfo | null): boolean => {
  if (left === null || right === null) return left === right;
  return (
    left.id === right.id &&
    left.number === right.number &&
    left.name === right.name &&
    left.direction === right.direction &&
    left.state === right.state &&
    left.startedAt === right.startedAt &&
    left.answeredAt === right.answeredAt
  );
};

interface SeenCall {
  path: string;
  number: string;
  direction: CallInfo["direction"];
  state: CallInfo["state"];
}

export class Calls {
  run: Run;
  dir: string;
  clock: () => number;
  contacts: NameBook;
  lookup: CallLookup | null;
  ring: (on: boolean) => void;
  voiceDevice: () => boolean;
  private emitCall: (call: CallInfo | null) => void;
  private emitLog: (log: CallLogEntry[]) => void;
  private call: CallInfo | null;
  private muted: boolean;
  private audioOn: boolean;
  private lastState: CallInfo["state"] | null;
  private emitted: boolean;
  private emittedCall: CallInfo | null;
  private running: Promise<void> | null;
  private pending: boolean;
  private debounce: ReturnType<typeof setTimeout> | null;

  constructor(options: CallsOptions) {
    this.run = options.run ?? hostRun;
    this.dir = options.dir;
    this.clock = options.clock ?? (() => Date.now());
    this.contacts = options.contacts ?? { nameFor: () => "" };
    this.lookup = options.lookup ?? null;
    this.ring = options.ring ?? defaultRing;
    this.voiceDevice = options.voiceDevice ?? (() => existsSync("/proc/asound/card0/pcm6p"));
    this.emitCall = options.emitCall ?? (() => {});
    this.emitLog = options.emitLog ?? (() => {});
    this.call = null;
    this.muted = false;
    this.audioOn = false;
    this.lastState = null;
    this.emitted = false;
    this.emittedCall = null;
    this.running = null;
    this.pending = false;
    this.debounce = null;
    (options.watch ?? defaultWatch)(() => this.schedule());
  }

  /** The caller's name from People, else the old contacts cache, else "". */
  private async nameOf(number: string): Promise<string> {
    if (this.lookup !== null) {
      const found = await this.lookup.lookup(number);
      if (found !== null) return found.name;
    }
    return this.contacts.nameFor(number);
  }

  private file(): string {
    return join(this.dir, "calls.json");
  }

  /** Bring the old `calls.json` into the `call` model once (when it holds no call yet), kept as `calls.json.bak`. */
  async open(): Promise<void> {
    if (!existsSync(this.file())) return;
    if ((await callModel.count()) === 0) {
      const parsed = readJson(this.file());
      const wrapper = recordOf(parsed);
      const list = Array.isArray(parsed) ? parsed : wrapper !== null && Array.isArray(wrapper["log"]) ? wrapper["log"] : [];
      let kept = 0;
      for (const item of list) {
        const entry = entryOf(item);
        if (entry === null || kept >= LOG_SIZE) continue;
        await callModel.add({ id: entry.id, number: entry.number, name: entry.name, direction: entry.direction, missed: entry.missed, at: entry.at, seconds: entry.seconds });
        kept += 1;
      }
    }
    try {
      renameSync(this.file(), this.file() + ".bak");
    } catch {
      // Left where it is: the model holds its rows, so the next start only tries again.
    }
  }

  /** The log, newest first, as many as it keeps. */
  private async logEntries(): Promise<CallLogEntry[]> {
    const entries: CallLogEntry[] = [];
    for (const row of await callModel.getAll({ order: [{ field: "at", direction: "desc" }], limit: LOG_SIZE })) {
      const entry = entryOf(row);
      if (entry !== null) entries.push(entry);
    }
    return entries;
  }

  private schedule(): void {
    if (this.debounce !== null) clearTimeout(this.debounce);
    this.debounce = setTimeout(() => {
      this.debounce = null;
      void this.refresh();
    }, 150);
  }

  private audioState(): CallAudio {
    return { available: this.voiceDevice(), speaker: true, muted: this.muted };
  }

  /** The current call, the log and the audio; it does not ask the modem. */
  async state(): Promise<CallsState> {
    return {
      current: this.call === null ? null : copyCall(this.call),
      log: await this.logEntries(),
      audio: this.audioState(),
    };
  }

  private async amixer(control: string, value: string): Promise<void> {
    await this.run("amixer", ["-c0", "-q", "cset", "name=" + control, value]);
  }

  private async audioSetOn(): Promise<void> {
    for (const [control, value] of AUDIO_ON) await this.amixer(control, value);
    if (this.muted) await this.amixer(MUTE_CONTROL, "0");
  }

  private async audioSetOff(): Promise<void> {
    for (const [control, value] of AUDIO_OFF) await this.amixer(control, value);
  }

  private emitCurrent(): void {
    const next = this.call === null ? null : copyCall(this.call);
    if (this.emitted && sameCall(this.emittedCall, next)) return;
    this.emitted = true;
    this.emittedCall = next;
    this.emitCall(next);
  }

  private async emitLogNow(): Promise<void> {
    this.emitLog(await this.logEntries());
  }

  /** A call is over: ring and audio off, one log entry, then the modem's call is deleted. */
  private async finish(call: CallInfo, now: number): Promise<void> {
    this.ring(false);
    if (this.audioOn) {
      this.audioOn = false;
      await this.audioSetOff();
    }
    this.muted = false;
    this.lastState = null;
    const current = this.call !== null && this.call.id === call.id;
    if (current) this.call = null;
    if (current && call.startedAt > 0) {
      const missed = call.direction === "in" && call.answeredAt === 0;
      const seconds = call.answeredAt > 0 ? Math.max(0, Math.round((now - call.answeredAt) / 1000)) : 0;
      const entry: CallLogEntry = {
        id: call.id + "@" + String(call.startedAt),
        number: call.number,
        name: await this.nameOf(call.number),
        direction: call.direction,
        missed,
        at: call.startedAt,
        seconds,
      };
      await callModel.add({ id: entry.id, number: entry.number, name: entry.name, direction: entry.direction, missed: entry.missed, at: entry.at, seconds: entry.seconds });
      const beyond = await callModel.getAll({ order: [{ field: "at", direction: "desc" }], offset: LOG_SIZE });
      for (const row of beyond) await callModel.remove(String(row["id"]));
      await this.emitLogNow();
    }
    await this.run("mmcli", ["-m", "any", "--voice-delete-call=" + call.id]);
    this.emitCurrent();
  }

  /** Ring, audio and the page follow the call's state as it changes. */
  private async effects(): Promise<void> {
    const call = this.call;
    const before = this.lastState;
    const after = call === null ? null : call.state;
    if (call !== null && after === "ringing" && call.direction === "in" && before !== "ringing") this.ring(true);
    if (before === "ringing" && after !== "ringing") this.ring(false);
    if (after === "active" && before !== "active" && !this.audioOn && this.voiceDevice()) {
      this.audioOn = true;
      await this.audioSetOn();
    }
    this.lastState = after;
    this.emitCurrent();
  }

  private async syncOnce(): Promise<void> {
    const now = this.clock();
    const listed = await this.run("mmcli", ["-m", "any", "--voice-list-calls", "-J"]);
    const paths: string[] = [];
    if (listed.code === 0) {
      // mmcli prints the list under one flat key, {"modem.voice.call": [paths]}; a nested
      // modem.voice.calls is read too.
      const document = recordOf(parseJson(listed.stdout));
      const flat = document === null ? undefined : document["modem.voice.call"];
      const modem = document === null ? null : recordOf(document["modem"]);
      const voice = modem === null ? null : recordOf(modem["voice"]);
      const nested = voice === null ? undefined : voice["calls"];
      const calls: unknown[] = Array.isArray(flat) ? flat : Array.isArray(nested) ? nested : [];
      for (const item of calls) if (typeof item === "string") paths.push(item);
    }
    const seen: SeenCall[] = [];
    for (const path of paths) {
      const shown = await this.run("mmcli", ["-o", path, "-J"]);
      if (shown.code !== 0) continue;
      const document = recordOf(parseJson(shown.stdout));
      if (document === null) continue;
      const body = recordOf(document["call"]);
      if (body === null) continue;
      const properties = recordOf(body["properties"]) ?? body;
      const number = stringOf(properties["number"]);
      const direction = directionOf(stringOf(properties["direction"]));
      const state = stateOf(stringOf(properties["state"]));
      seen.push({ path, number, direction, state });
    }

    const previous = this.call;
    const match = previous === null ? undefined : seen.find((item) => item.path === previous.id);
    if (previous !== null && (match === undefined || match.state === "ended")) {
      await this.finish(previous, now);
    }

    const live = seen.filter((item) => item.state !== "ended");
    const primary = live[0];
    if (primary === undefined) {
      if (this.call !== null) await this.finish(this.call, now);
      await this.effects();
      return;
    }

    const current = this.call;
    if (current !== null && current.id === primary.path) {
      current.number = primary.number;
      current.name = await this.nameOf(primary.number);
      current.direction = primary.direction;
      if (primary.state === "active" && current.answeredAt === 0) current.answeredAt = now;
      current.state = primary.state;
    } else {
      if (current !== null) await this.finish(current, now);
      this.call = {
        id: primary.path,
        number: primary.number,
        name: await this.nameOf(primary.number),
        direction: primary.direction,
        state: primary.state,
        startedAt: now,
        answeredAt: primary.state === "active" ? now : 0,
      };
    }
    await this.effects();
  }

  /** Ask the modem about the calls; overlapping calls share the work. */
  async refresh(): Promise<void> {
    if (this.running !== null) {
      this.pending = true;
      await this.running;
      if (this.pending) {
        this.pending = false;
        await this.refresh();
      }
      return;
    }
    const work = (async () => {
      do {
        this.pending = false;
        await this.syncOnce();
      } while (this.pending);
    })();
    this.running = work;
    try {
      await work;
    } finally {
      if (this.running === work) this.running = null;
    }
  }

  /** Place a call; an invalid number answers a call that never started. */
  async dial(raw: string): Promise<CallInfo> {
    const number = raw.trim();
    const empty: CallInfo = {
      id: "",
      number,
      name: await this.nameOf(number),
      direction: "out",
      state: "ended",
      startedAt: this.clock(),
      answeredAt: 0,
    };
    if (!NUMBER.test(number) || !/[0-9]/.test(number)) return empty;
    // One call at a time: a second tap while one is dialling or on would make another, which the
    // modem refuses (DeviceInUse) and which ends the first.
    if (this.call !== null && this.call.state !== "ended") return copyCall(this.call);
    // The modem gets the digits alone (and a leading +, * and #): spaces, dashes and brackets are
    // only for reading.
    const dialled = number.replace(/[ ()\-]/g, "");
    const created = await this.run("mmcli", ["-m", "any", "--voice-create-call=number=" + dialled]);
    const path = created.code === 0 ? callPathOf(created.stdout) : "";
    if (path.length > 0) await this.run("mmcli", ["-o", path, "--start"]);
    await this.refresh();
    return this.call === null ? empty : copyCall(this.call);
  }

  /** Answer the ringing call. */
  async answer(): Promise<void> {
    const call = this.call;
    if (call === null || call.state !== "ringing") return;
    await this.run("mmcli", ["-o", call.id, "--accept"]);
    await this.refresh();
  }

  /** Hang up the current call; a ringing one is declined. */
  async hangup(): Promise<void> {
    const call = this.call;
    if (call === null) return;
    await this.run("mmcli", ["-o", call.id, "--hangup"]);
    await this.refresh();
  }

  /** Send DTMF tones, one digit at a time; only 0-9, * and #. */
  async sendTones(digits: string): Promise<void> {
    if (!/^[0-9*#]+$/.test(digits)) return;
    const call = this.call;
    if (call === null) return;
    for (const digit of digits) await this.run("mmcli", ["-o", call.id, "--send-dtmf=" + digit]);
  }

  /** Mute or unmute the uplink; the loudspeaker stays the only route. */
  async setAudio(speaker: boolean, muted: boolean): Promise<CallAudio> {
    void speaker;
    this.muted = muted;
    if (this.audioOn && this.call !== null && (this.call.state === "active" || this.call.state === "held")) {
      await this.amixer(MUTE_CONTROL, muted ? "0" : "1");
    }
    return this.audioState();
  }
}

export const callsService = (calls: Calls): Service =>
  defineService({
    name: "calls",
    methods: [
      asyncMethod("calls", [], async () => {
        await calls.refresh();
        return calls.state();
      }),
      asyncMethod("dial", ["string"], (args) => calls.dial(args.str(0))),
      asyncMethod("answer", [], () => calls.answer()),
      asyncMethod("hangup", [], () => calls.hangup()),
      asyncMethod("sendTones", ["string"], (args) => calls.sendTones(args.str(0))),
      asyncMethod("setCallAudio", ["boolean", "boolean"], (args) => calls.setAudio(args.bool(0), args.bool(1))),
    ],
    events: ["call"],
  });
