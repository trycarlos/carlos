/**
 * @file Phone calls: the broker that owns the one current call, its ringtone and log, and the
 * providers that make calls (the modem first). The `call` model keeps the log the modem forgets
 * (its last 500; the old `calls.json` is brought in once). A provider pushes its call state; the
 * broker routes answer, hangup and tones to the provider that holds the call, and the audio route
 * goes through WirePlumber. Numbers are never written to a log.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readdirSync, readFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import type { CallAudio, CallInfo, CallLogEntry, CallsState } from "../contract.ts";
import { recordOf } from "../host/check.ts";
import callModel from "@carlos/models/call.ts";
import { readJson } from "../host/json-file.ts";
import { run as hostRun } from "../host/run.ts";
import type { Runner as Run } from "../host/run.ts";
import { asyncMethod, defineService, type Service } from "../host/service.ts";
import { ModemCallProvider, handleOf } from "./providers/modem-call.ts";

export { RunResult } from "../host/run.ts";
export type { Runner as Run, RunOptions } from "../host/run.ts";
export { stateOf } from "./providers/modem-call.ts";

/** A call as a provider reports it: its own id, the handle, and the state the page names. */
export interface ProviderCall {
  provider: string;
  id: string;
  handle: string;
  direction: CallInfo["direction"];
  state: CallInfo["state"];
}

/** One source of calls: the modem, a SIP stack, or an app that reports its own. */
export interface CallProvider {
  id: string;
  dial(handle: string): Promise<string>;
  answer(id: string): Promise<void>;
  hangup(id: string): Promise<void>;
  hold?(id: string): Promise<void>;
  dtmf?(id: string, digits: string): Promise<void>;
  start(onState: (state: ProviderCall) => void): () => void;
  /** Ask the provider to look now, when it can; the modem polls its calls this way. */
  refresh?(): Promise<void>;
}

/** What an app reports of one of its calls, the broker drawing the screen. */
export interface AppCallReport {
  id: string;
  handle: string;
  direction: CallInfo["direction"];
  state: CallInfo["state"];
}

/** How a provider app is asked to act: the app's id, the action and what it needs. */
export interface CallRequest {
  action: "dial" | "answer" | "hangup" | "hold" | "dtmf";
  id: string;
  handle?: string;
  digits?: string;
}

/** Sends a call request to the app that provides it, through the page. */
export type CallForward = (app: string, request: CallRequest) => void;

/** An app's calls, as the broker's provider: the broker draws them, the app acts. */
class AppCallProvider implements CallProvider {
  id: string;
  private app: string;
  private forward: CallForward;
  private onState: ((state: ProviderCall) => void) | null;
  private next: number;

  constructor(app: string, forward: CallForward) {
    this.app = app;
    this.id = "app:" + app;
    this.forward = forward;
    this.onState = null;
    this.next = 0;
  }

  dial(handle: string): Promise<string> {
    this.next += 1;
    const id = this.id + ":" + String(this.next);
    this.forward(this.app, { action: "dial", id, handle });
    return Promise.resolve(id);
  }

  answer(id: string): Promise<void> {
    this.forward(this.app, { action: "answer", id });
    return Promise.resolve();
  }

  hangup(id: string): Promise<void> {
    this.forward(this.app, { action: "hangup", id });
    return Promise.resolve();
  }

  hold(id: string): Promise<void> {
    this.forward(this.app, { action: "hold", id });
    return Promise.resolve();
  }

  dtmf(id: string, digits: string): Promise<void> {
    this.forward(this.app, { action: "dtmf", id, digits });
    return Promise.resolve();
  }

  start(onState: (state: ProviderCall) => void): () => void {
    this.onState = onState;
    return () => {
      this.onState = null;
    };
  }

  report(call: AppCallReport): void {
    this.onState?.({ provider: this.id, id: call.id, handle: call.handle, direction: call.direction, state: call.state });
  }
}

/** The two routes a call can take; headsets and Bluetooth follow WirePlumber too. */
export type CallRoute = "earpiece" | "speaker";

/** Where a call's sound goes, through WirePlumber's default sink. */
export interface CallRouter {
  route(target: CallRoute): Promise<boolean>;
  routes(): Promise<CallRoute[]>;
}

const ROUTE_WORDS: Record<CallRoute, RegExp> = {
  earpiece: /earpiece|receiver|handset|voice/,
  speaker: /speaker|loudspeaker|built-in|analog|line out/,
};

interface Sink {
  id: string;
  name: string;
}

/** The sinks `wpctl status` lists, with the section's tree drawing stripped. */
const sinksOf = (text: string): Sink[] => {
  const sinks: Sink[] = [];
  let inside = false;
  for (const raw of text.split("\n")) {
    if (/Sinks:\s*$/.test(raw)) {
      inside = true;
      continue;
    }
    if (inside && /(Sources|Filters|Streams|Clients|Devices):\s*$/.test(raw)) {
      inside = false;
      continue;
    }
    if (!inside) continue;
    const match = /^\s*[│|├└─*\s]*(\d+)\.\s*(.*?)\s*$/.exec(raw);
    if (match === null) continue;
    const id = match[1];
    const name = match[2].replace(/\s*\[.*$/, "").trim();
    if (id !== undefined && name.length > 0) sinks.push({ id, name });
  }
  return sinks;
};

/** The audio route through WirePlumber: the default sink is the one the call hears and speaks on. */
export class WpctlRoutes implements CallRouter {
  run: Run;

  constructor(run: Run) {
    this.run = run;
  }

  private async sinks(): Promise<Sink[]> {
    const listed = await this.run("wpctl", ["status"]);
    return listed.code === 0 ? sinksOf(listed.stdout) : [];
  }

  async route(target: CallRoute): Promise<boolean> {
    const sinks = await this.sinks();
    const sink = sinks.find((entry) => ROUTE_WORDS[target].test(entry.name.toLowerCase()));
    if (sink === undefined) return false;
    const set = await this.run("wpctl", ["set-default", sink.id]);
    return set.code === 0;
  }

  async routes(): Promise<CallRoute[]> {
    const sinks = await this.sinks();
    const found: CallRoute[] = [];
    for (const target of ["earpiece", "speaker"] as CallRoute[]) {
      if (sinks.some((entry) => ROUTE_WORDS[target].test(entry.name.toLowerCase()))) found.push(target);
    }
    return found;
  }
}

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
  /** The providers to start with; the modem alone when omitted. */
  providers?: CallProvider[];
  /** Where calls' audio goes; WirePlumber through `run` when omitted. */
  router?: CallRouter;
  /** Rings (true) or stops ringing (false). */
  ring?: (on: boolean) => void;
  /** Whether the phone's voice device exists. */
  voiceDevice?: () => boolean;
  emitCall?: (call: CallInfo | null) => void;
  emitLog?: (log: CallLogEntry[]) => void;
  /** How an app provider is asked to act; the page relays it to the app's frame. */
  forwardToApp?: CallForward;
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

/**
 * The audio controls for a call: the q6voice path opened by q6voiced, the uplink from the bottom
 * microphone, and the downlink to the earpiece or, when the person asks, the loudspeaker. Kept in
 * one place, on and off. They go on as soon as there is a call, before it is answered: q6voiced
 * opens the voice stream the moment the call is active, and the stream refuses to open while no
 * route reaches it. The uplink's DSP chain is the plain one (VPM_TX_NONE): the single-mic echo
 * canceller the driver picks by default needs the phone's calibration, which carlOS does not have,
 * and without it sends silence. The chain is read when the voice session starts, so it is set
 * with the routes.
 */
const AUDIO_ON: [string, string][] = [
  ["VoiceMMode1 TX Topology", "69488"],
  ["VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3", "1"],
  ["TX DEC0 MUX", "SWR_MIC"],
  ["TX SMIC MUX0", "ADC0"],
  ["TX_AIF1_CAP Mixer DEC0", "1"],
  ["ADC1_MIXER Switch", "1"],
  ["ADC1 Switch", "1"],
];

const AUDIO_OFF: [string, string][] = [
  ["VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3", "0"],
  ["ADC1_MIXER Switch", "0"],
  ["ADC1 Switch", "0"],
  ["TX SMIC MUX0", "ZERO"],
  ["TX_AIF1_CAP Mixer DEC0", "0"],
];

/**
 * The earpiece: the voice downlink into the codec's RX0, through the left headphone stage to the
 * EAR DAC, as Android routes this phone's handset. The left SoundWire port's switch comes last:
 * the codec takes it only once the rest is set (set earlier, the earpiece stays silent). EAR_PA
 * Volume counts down, 0 the loudest and 4 unity.
 */
const EARPIECE_ON: [string, string][] = [
  ["RX_CODEC_DMA_RX_0 Voice Mixer VoiceMMode1", "1"],
  ["RX_MACRO RX0 MUX", "AIF1_PB"],
  ["RX INT0_1 MIX1 INP0", "RX0"],
  ["RX INT0 DEM MUX", "CLSH_DSM_OUT"],
  ["RX_EAR Mode Switch", "1"],
  ["HPHL_RDAC Switch", "1"],
  ["RDAC3_MUX", "RX1"],
  ["EAR_RDAC Switch", "1"],
  ["EAR_PA Volume", "4"],
  ["HPHL Volume", "12"],
  ["HPHL Switch", "1"],
];

const EARPIECE_OFF: [string, string][] = [
  ["HPHL Switch", "0"],
  ["HPHL_RDAC Switch", "0"],
  ["EAR_RDAC Switch", "0"],
  ["RX_EAR Mode Switch", "0"],
  ["RX_CODEC_DMA_RX_0 Voice Mixer VoiceMMode1", "0"],
];

/** The loudspeaker: the voice downlink into the TAS2562 amplifier's I2S link. */
const SPEAKER_ON: [string, string][] = [["TERT_MI2S_RX Voice Mixer VoiceMMode1", "1"]];

const SPEAKER_OFF: [string, string][] = [["TERT_MI2S_RX Voice Mixer VoiceMMode1", "0"]];

const MUTE_CONTROL = "VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3";

/**
 * Whether the sound card has the call's voice stream: a playback PCM named VoiceMMode1, which the
 * q6voice kernel adds after the card's MultiMedia front ends (pcm6p on the Redmi Note 9 Pro Max).
 * Found by its name, so its number may change with the card's links.
 */
export const hasVoicePcm = (card = "/proc/asound/card0"): boolean => {
  let names: string[] = [];
  try {
    names = readdirSync(card);
  } catch {
    return false;
  }
  for (const name of names) {
    if (!/^pcm\d+p$/.test(name)) continue;
    try {
      if (/^id: *VoiceMMode1\b/m.test(readFileSync(card + "/" + name + "/info", "utf8"))) return true;
    } catch {
      // A stream that went away while being read.
    }
  }
  return false;
};

/** A number: digits, spaces, +, -, (, ), * and #; at most 32 characters and at least one digit. */
const NUMBER = /^[0-9+\-()*# ]{1,32}$/;

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

const entryOf = (value: unknown): CallLogEntry | null => {
  const record = recordOf(value);
  if (record === null) return null;
  const id = stringOf(record["id"]);
  const number = stringOf(record["number"]);
  if (id.length === 0 || number.length === 0) return null;
  return {
    id,
    provider: stringOf(record["provider"]) || "modem",
    handle: stringOf(record["handle"]) || handleOf(number),
    person: stringOf(record["person"]),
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
    left.provider === right.provider &&
    left.person === right.person &&
    left.number === right.number &&
    left.name === right.name &&
    left.direction === right.direction &&
    left.state === right.state &&
    left.startedAt === right.startedAt &&
    left.answeredAt === right.answeredAt
  );
};

export class Calls {
  run: Run;
  dir: string;
  clock: () => number;
  contacts: NameBook;
  lookup: CallLookup | null;
  ring: (on: boolean) => void;
  voiceDevice: () => boolean;
  private router: CallRouter;
  private emitCall: (call: CallInfo | null) => void;
  private emitLog: (log: CallLogEntry[]) => void;
  private providers: CallProvider[];
  private appProviders: Map<string, AppCallProvider>;
  private forwardToApp: CallForward;
  private stops: Map<string, () => void>;
  private call: CallInfo | null;
  private currentHandle: string;
  private muted: boolean;
  /** Whether the downlink goes to the loudspeaker; the earpiece otherwise. */
  private speaker: boolean;
  private audioOn: boolean;
  private lastState: CallInfo["state"] | null;
  private emitted: boolean;
  private emittedCall: CallInfo | null;
  private work: Promise<void>;

  constructor(options: CallsOptions) {
    this.run = options.run ?? hostRun;
    this.dir = options.dir;
    this.clock = options.clock ?? (() => Date.now());
    this.contacts = options.contacts ?? { nameFor: () => "" };
    this.lookup = options.lookup ?? null;
    this.ring = options.ring ?? defaultRing;
    this.voiceDevice = options.voiceDevice ?? (() => hasVoicePcm());
    this.router = options.router ?? new WpctlRoutes(this.run);
    this.emitCall = options.emitCall ?? (() => {});
    this.emitLog = options.emitLog ?? (() => {});
    this.forwardToApp = options.forwardToApp ?? (() => {});
    this.providers = [];
    this.appProviders = new Map();
    this.stops = new Map();
    this.call = null;
    this.currentHandle = "";
    this.muted = false;
    this.speaker = false;
    this.audioOn = false;
    this.lastState = null;
    this.emitted = false;
    this.emittedCall = null;
    this.work = Promise.resolve();
    if (options.providers === undefined) this.addProvider(new ModemCallProvider({ run: this.run, watch: options.watch }));
    else for (const provider of options.providers) this.addProvider(provider);
  }

  /** Add a provider and let it push its calls; adding the same id twice keeps the first. */
  addProvider(provider: CallProvider): void {
    if (this.providers.some((entry) => entry.id === provider.id)) return;
    this.providers.push(provider);
    this.stops.set(provider.id, provider.start((state) => this.handleState(state)));
  }

  /**
   * An app's report of one of its calls: the first report adds it as a provider (`app:<id>`), and
   * the broker draws the call and its screen as it does the modem's.
   */
  async report(app: string, call: AppCallReport): Promise<void> {
    let provider = this.appProviders.get(app);
    if (provider === undefined) {
      provider = new AppCallProvider(app, this.forwardToApp);
      this.appProviders.set(app, provider);
      this.addProvider(provider);
    }
    provider.report(call);
    await this.work;
  }

  /** Stop listening to a provider; its current call, if any, is forgotten. */
  removeProvider(id: string): void {
    const stop = this.stops.get(id);
    if (stop !== undefined) stop();
    this.stops.delete(id);
    this.providers = this.providers.filter((entry) => entry.id !== id);
    if (this.call !== null && this.call.provider === id) {
      this.call = null;
      this.currentHandle = "";
      this.emitCurrent();
    }
  }

  private providerOf(id: string): CallProvider | undefined {
    return this.providers.find((entry) => entry.id === id);
  }

  /** A provider's call changed; apply the states in the order they came. */
  private handleState(state: ProviderCall): void {
    this.work = this.work.then(() => this.apply(state)).catch(() => undefined);
  }

  /**
   * The caller's person and name from People, else the old contacts cache, else "". A People that
   * cannot answer leaves the caller unnamed: the call itself must still ring and show.
   */
  private async infoOf(handle: string, number: string): Promise<{ person: string; name: string }> {
    if (this.lookup !== null) {
      let found: { person: string; name: string; picture: string } | null = null;
      try {
        found = await this.lookup.lookup(handle);
      } catch {
        found = null;
      }
      if (found !== null) return { person: found.person, name: found.name };
    }
    return { person: "", name: this.contacts.nameFor(number) };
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
        await callModel.add({
          id: entry.id,
          provider: entry.provider,
          handle: entry.handle,
          person: entry.person,
          number: entry.number,
          name: entry.name,
          direction: entry.direction,
          missed: entry.missed,
          at: entry.at,
          seconds: entry.seconds,
        });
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

  private audioState(): CallAudio {
    return { available: this.voiceDevice(), speaker: this.speaker, muted: this.muted };
  }

  /** The current call, the log and the audio; it does not ask a provider. */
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
    for (const [control, value] of this.speaker ? SPEAKER_ON : EARPIECE_ON) await this.amixer(control, value);
    if (this.muted) await this.amixer(MUTE_CONTROL, "0");
  }

  private async audioSetOff(): Promise<void> {
    for (const [control, value] of this.speaker ? SPEAKER_OFF : EARPIECE_OFF) await this.amixer(control, value);
    for (const [control, value] of AUDIO_OFF) await this.amixer(control, value);
  }

  /** The downlink moved from one route to the other while the call's audio is on. */
  private async audioSwitch(speaker: boolean): Promise<void> {
    for (const [control, value] of speaker ? EARPIECE_OFF : SPEAKER_OFF) await this.amixer(control, value);
    for (const [control, value] of speaker ? SPEAKER_ON : EARPIECE_ON) await this.amixer(control, value);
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

  /** A call is over: ring and audio off, one log entry, then the page sees no call. */
  private async finish(call: CallInfo, now: number): Promise<void> {
    const handle = this.currentHandle.length > 0 ? this.currentHandle : handleOf(call.number);
    this.ring(false);
    if (this.audioOn) {
      this.audioOn = false;
      await this.audioSetOff();
    }
    this.muted = false;
    this.speaker = false;
    this.lastState = null;
    const current = this.call !== null && this.call.id === call.id && this.call.provider === call.provider;
    if (current) {
      this.call = null;
      this.currentHandle = "";
    }
    if (current && call.startedAt > 0) {
      const missed = call.direction === "in" && call.answeredAt === 0;
      const seconds = call.answeredAt > 0 ? Math.max(0, Math.round((now - call.answeredAt) / 1000)) : 0;
      const entry: CallLogEntry = {
        id: call.id + "@" + String(call.startedAt),
        provider: call.provider,
        handle,
        person: call.person,
        number: call.number,
        name: call.name,
        direction: call.direction,
        missed,
        at: call.startedAt,
        seconds,
      };
      await callModel.add({
        id: entry.id,
        provider: entry.provider,
        handle: entry.handle,
        person: entry.person,
        number: entry.number,
        name: entry.name,
        direction: entry.direction,
        missed: entry.missed,
        at: entry.at,
        seconds: entry.seconds,
      });
      const beyond = await callModel.getAll({ order: [{ field: "at", direction: "desc" }], offset: LOG_SIZE });
      for (const row of beyond) await callModel.remove(String(row["id"]));
      await this.emitLogNow();
    }
    this.emitCurrent();
  }

  /** One provider call state becomes the broker's current call and its effects. */
  private async apply(state: ProviderCall): Promise<void> {
    const now = this.clock();
    if (state.state === "ended") {
      const call = this.call;
      if (call !== null && call.id === state.id && call.provider === state.provider) await this.finish(call, now);
      await this.effects();
      return;
    }
    const previous = this.call;
    if (previous !== null && !(previous.id === state.id && previous.provider === state.provider)) {
      await this.finish(previous, now);
    }
    const number = state.handle.startsWith("tel:") ? state.handle.slice(4) : state.handle;
    const who = await this.infoOf(state.handle, number);
    this.currentHandle = state.handle;
    const current = this.call;
    if (current !== null && current.id === state.id && current.provider === state.provider) {
      current.number = number;
      current.name = who.name;
      current.person = who.person;
      current.direction = state.direction;
      if (state.state === "active" && current.answeredAt === 0) current.answeredAt = now;
      current.state = state.state;
    } else {
      this.call = {
        id: state.id,
        provider: state.provider,
        person: who.person,
        number,
        name: who.name,
        direction: state.direction,
        state: state.state,
        startedAt: now,
        answeredAt: state.state === "active" ? now : 0,
      };
    }
    await this.effects();
  }

  /** Ring, audio and the page follow the call's state as it changes. */
  private async effects(): Promise<void> {
    const call = this.call;
    const before = this.lastState;
    const after = call === null ? null : call.state;
    if (call !== null && after === "ringing" && call.direction === "in" && before !== "ringing") this.ring(true);
    if (before === "ringing" && after !== "ringing") this.ring(false);
    if (after !== null && after !== "ended" && !this.audioOn && this.voiceDevice()) {
      this.audioOn = true;
      await this.audioSetOn();
    }
    this.lastState = after;
    this.emitCurrent();
  }

  /** Ask every provider to look now, then let the states it reported apply. */
  async refresh(): Promise<void> {
    for (const provider of [...this.providers]) {
      if (provider.refresh !== undefined) await provider.refresh();
    }
    await this.work;
  }

  /** Forget one log entry, or every entry when no id is named. */
  async forget(id: string): Promise<void> {
    if (id.length > 0) await callModel.remove(id);
    else for (const row of await callModel.getAll({})) await callModel.remove(String(row["id"]));
    await this.emitLogNow();
  }

  /** Place a call through the first provider; an invalid number answers a call that never started. */
  async dial(raw: string): Promise<CallInfo> {
    const number = raw.trim();
    const provider = this.providers[0];
    const empty: CallInfo = {
      id: "",
      provider: provider === undefined ? "modem" : provider.id,
      person: "",
      number,
      name: "",
      direction: "out",
      state: "ended",
      startedAt: this.clock(),
      answeredAt: 0,
    };
    if (!NUMBER.test(number) || !/[0-9]/.test(number)) return empty;
    if (provider === undefined) return empty;
    // One call at a time: a second tap while one is dialling or on would make another, which the
    // modem refuses (DeviceInUse) and which ends the first.
    if (this.call !== null && this.call.state !== "ended") return copyCall(this.call);
    await provider.dial(handleOf(number));
    await this.refresh();
    return this.call === null ? empty : copyCall(this.call);
  }

  /** Answer the ringing call through its provider. */
  async answer(): Promise<void> {
    const call = this.call;
    if (call === null || call.state !== "ringing") return;
    const provider = this.providerOf(call.provider);
    if (provider === undefined) return;
    await provider.answer(call.id);
    await this.refresh();
  }

  /** Hang up the current call through its provider; a ringing one is declined. */
  async hangup(): Promise<void> {
    const call = this.call;
    if (call === null) return;
    const provider = this.providerOf(call.provider);
    if (provider === undefined) return;
    await provider.hangup(call.id);
    await this.refresh();
  }

  /** Send DTMF tones, one digit at a time; only 0-9, * and #. */
  async sendTones(digits: string): Promise<void> {
    if (!/^[0-9*#]+$/.test(digits)) return;
    const call = this.call;
    if (call === null) return;
    const provider = this.providerOf(call.provider);
    if (provider === undefined || provider.dtmf === undefined) return;
    await provider.dtmf(call.id, digits);
  }

  /** Send the call's sound to the earpiece or the speaker; false when there is no such sink. */
  async route(target: CallRoute): Promise<boolean> {
    return this.router.route(target);
  }

  /** The routes WirePlumber offers for this call now. */
  async routes(): Promise<CallRoute[]> {
    return this.router.routes();
  }

  /**
   * The loudspeaker or the earpiece for the downlink, and the uplink muted or not. A route chosen
   * before the call's audio is on is used when it comes on; chosen during the call, it is switched
   * at once. A call ends on the earpiece again.
   */
  async setAudio(speaker: boolean, muted: boolean): Promise<CallAudio> {
    const routeChanged = speaker !== this.speaker;
    const muteChanged = muted !== this.muted;
    this.speaker = speaker;
    this.muted = muted;
    if (this.audioOn) {
      if (routeChanged) await this.audioSwitch(speaker);
      if (muteChanged) await this.amixer(MUTE_CONTROL, muted ? "0" : "1");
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
    events: ["call", "callLog", "callProvider"],
  });
