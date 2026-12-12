/**
 * @file Carlos's voice on the phone: a sentence spoken aloud by the `carlos-voice` helper. The
 * helper turns the text into American English phonemes and runs the voice, which says them with
 * Carlos's Brazilian accent (`@carlos/ai/voice.ts`) and is played by PipeWire. The helper starts on
 * the first `say` and stays running; a new `say` replaces what was queued and stops what plays.
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { brazilianAccent, phonemeIds, type PhonemeIdMap } from "@carlos/ai/voice.ts";
import { defineService, method, type Service } from "../host/service.ts";
import type { VoiceStatus } from "../contract.ts";

/** The scales Carlos's voice was tuned with. */
export const NOISE_SCALE = 0.45;
export const LENGTH_SCALE = 1.12;
export const NOISE_W = 0.6;

/** One answer from the helper: a line, or a `speak`'s PCM. */
export interface VoiceReply {
  kind: "line" | "audio";
  /** The line's text, without its newline ("" for audio). */
  line: string;
  /** The PCM, 16-bit little-endian mono (empty for a line). */
  bytes: Uint8Array;
  /** The sample rate the helper named (0 for a line). */
  rate: number;
}

const HEADER = /^audio (\d+) (\d+)\r?$/;

/**
 * Reads the helper's answers from the chunks as they come: a line, or a line that says
 * `audio <bytes> <rate>` followed by exactly that many bytes of PCM. Chunks may split either.
 */
export class VoiceReader {
  private buffer: Buffer = Buffer.alloc(0);
  private pending: { remaining: number; rate: number; parts: Buffer[] } | null = null;

  /** Add a chunk; answers the replies it completed. */
  push(chunk: Uint8Array): VoiceReply[] {
    this.buffer = this.buffer.length === 0 ? Buffer.from(chunk) : Buffer.concat([this.buffer, Buffer.from(chunk)]);
    const replies: VoiceReply[] = [];
    for (;;) {
      const pending = this.pending;
      if (pending !== null) {
        if (this.buffer.length < pending.remaining) {
          pending.parts.push(this.buffer);
          pending.remaining -= this.buffer.length;
          this.buffer = Buffer.alloc(0);
          break;
        }
        const tail = this.buffer.subarray(0, pending.remaining);
        const parts = pending.parts.length === 0 ? tail : Buffer.concat([...pending.parts, tail]);
        this.buffer = this.buffer.subarray(pending.remaining);
        this.pending = null;
        replies.push({ kind: "audio", line: "", bytes: new Uint8Array(parts), rate: pending.rate });
        continue;
      }
      const newline = this.buffer.indexOf(10);
      if (newline < 0) break;
      const line = this.buffer.subarray(0, newline).toString("utf8").replace(/\r$/, "");
      this.buffer = this.buffer.subarray(newline + 1);
      const header = HEADER.exec(line);
      if (header === null) {
        replies.push({ kind: "line", line, bytes: new Uint8Array(0), rate: 0 });
      } else if (Number(header[1]) === 0) {
        replies.push({ kind: "audio", line: "", bytes: new Uint8Array(0), rate: Number(header[2]) });
      } else {
        this.pending = { remaining: Number(header[1]), rate: Number(header[2]), parts: [] };
      }
    }
    return replies;
  }
}

/** What the voice needs of a running child (the helper or `pw-play`), so tests can fake it. */
export interface VoiceStdin {
  write(data: string | Uint8Array): unknown;
  end?(data?: string | Uint8Array): unknown;
  /** A child that died leaves its input closed: writing then fails here, not as an uncaught EPIPE. */
  on?(event: "error", listener: (error: unknown) => void): unknown;
}

export interface VoiceChild {
  stdin: VoiceStdin | null;
  stdout: { on(event: "data", listener: (chunk: Uint8Array) => void): unknown } | null;
  kill(signal?: string): unknown;
  on(event: "exit" | "error", listener: (value?: unknown) => void): unknown;
}

export type VoiceSpawn = (command: string, args: string[]) => VoiceChild;

/** The real child process, its three streams piped (scriptc calls `spawn` only directly, never as a value). */
const spawnChild: VoiceSpawn = (command, args) => spawn(command, args, { stdio: ["pipe", "pipe", "ignore"] }) as unknown as VoiceChild;

/** Plays one sentence's PCM, answering once it has finished (or was stopped). */
export interface VoicePlayer {
  play(bytes: Uint8Array, rate: number): Promise<void>;
  stop(): void;
}

/** PipeWire's `pw-play`, fed the PCM on its standard input. */
export class PipeWirePlayer implements VoicePlayer {
  private spawn: VoiceSpawn;
  private child: VoiceChild | null = null;

  constructor(spawnChild: VoiceSpawn) {
    this.spawn = spawnChild;
  }

  play(bytes: Uint8Array, rate: number): Promise<void> {
    this.stop();
    return new Promise((resolve) => {
      let child: VoiceChild;
      try {
        child = this.spawn("pw-play", ["--raw", "--rate", String(rate), "--channels", "1", "--format", "s16", "-"]);
      } catch {
        resolve();
        return;
      }
      this.child = child;
      let done = false;
      const finish = (): void => {
        if (done) return;
        done = true;
        if (this.child === child) this.child = null;
        resolve();
      };
      child.on("exit", finish);
      child.on("error", finish);
      const stdin = child.stdin;
      if (stdin === null) {
        finish();
        return;
      }
      if (stdin.on !== undefined) stdin.on("error", finish);
      if (stdin.end !== undefined) stdin.end(bytes);
      else stdin.write(bytes);
    });
  }

  stop(): void {
    const child = this.child;
    this.child = null;
    if (child === null) return;
    try {
      child.kill("SIGTERM");
    } catch {
      // It is being dropped anyway.
    }
  }
}

export interface VoiceOptions {
  /** The person's home; the voice lives at `.local/share/carlos/voice`. */
  home?: string;
  /** Where the helper is; beside the backend's own binary by default. */
  helper?: string;
  /** espeak-ng's data directory; beside the helper's libraries by default. */
  espeakData?: string;
  /** The voice's `.onnx`; its `.onnx.json` is read for the phoneme ids. */
  voice?: string;
  spawn?: VoiceSpawn;
  player?: VoicePlayer;
  exists?: (path: string) => boolean;
  /** The voice's phoneme id map, when a caller has it already (tests). */
  map?: PhonemeIdMap;
  threads?: number;
}

export class Voice {
  helper: string;
  espeakData: string;
  model: string;
  private spawn: VoiceSpawn;
  private player: VoicePlayer;
  private exists: (path: string) => boolean;
  private map: PhonemeIdMap | null;
  private threads: number;
  private child: VoiceChild | null = null;
  private reader = new VoiceReader();
  private pending: { resolve: (reply: VoiceReply) => void; reject: (error: Error) => void } | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private generation = 0;
  private failure = "";

  constructor(options: VoiceOptions = {}) {
    const helper = options.helper ?? join(dirname(process.execPath), "carlos-voice");
    const base = dirname(helper);
    const home = options.home ?? "";
    this.helper = helper;
    this.espeakData = options.espeakData ?? join(base, "..", "lib", "espeak-ng-data");
    this.model = options.voice ?? join(home, ".local", "share", "carlos", "voice", "carlos-voice.onnx");
    this.spawn = options.spawn ?? spawnChild;
    this.player = options.player ?? new PipeWirePlayer(this.spawn);
    this.exists = options.exists ?? existsSync;
    this.map = options.map ?? null;
    this.threads = options.threads ?? 2;
  }

  /** Whether the voice can speak now, and why not when it cannot. */
  status(): VoiceStatus {
    if (this.failure.length > 0) return { ready: false, reason: this.failure };
    if (!this.exists(this.helper)) return { ready: false, reason: "no helper" };
    if (!this.exists(this.model) || !this.exists(this.model + ".json")) return { ready: false, reason: "no voice file" };
    return { ready: true, reason: "" };
  }

  /** Stop what plays and drop what was queued. */
  stop(): void {
    this.generation++;
    this.player.stop();
  }

  /** Speak the sentence aloud; a new call replaces what is queued and stops what plays. */
  async say(text: string): Promise<void> {
    if (!this.status().ready) return;
    const generation = ++this.generation;
    this.player.stop();
    if (!this.start()) return;
    let map: PhonemeIdMap;
    try {
      map = this.phonemeMap();
    } catch {
      this.failure = "the helper failed";
      return;
    }
    let phonemes: string;
    try {
      const reply = await this.ask("phonemes " + text);
      if (reply.kind !== "line") return;
      phonemes = reply.line;
    } catch {
      return;
    }
    if (generation !== this.generation) return;
    for (const american of phonemes.split(" | ")) {
      if (generation !== this.generation) return;
      const ids = phonemeIds(brazilianAccent(american), map);
      if (ids.length === 0) continue;
      let reply: VoiceReply;
      try {
        reply = await this.ask("speak " + String(NOISE_SCALE) + " " + String(LENGTH_SCALE) + " " + String(NOISE_W) + " " + ids.join(" "));
      } catch {
        return;
      }
      if (generation !== this.generation) return;
      if (reply.kind !== "audio") continue;
      await this.player.play(reply.bytes, reply.rate);
      if (generation !== this.generation) return;
    }
  }

  private phonemeMap(): PhonemeIdMap {
    if (this.map !== null) return this.map;
    const record = JSON.parse(readFileSync(this.model + ".json", "utf8")) as Record<string, unknown>;
    const found = record["phoneme_id_map"];
    this.map = found !== null && typeof found === "object" ? (found as PhonemeIdMap) : {};
    return this.map;
  }

  /** Start the helper if it is not running; false when it could not start. */
  private start(): boolean {
    if (this.child !== null) return true;
    let child: VoiceChild;
    try {
      child = this.spawn(this.helper, ["--model", this.model, "--threads", String(this.threads), "--espeak-data", this.espeakData]);
    } catch {
      this.failure = "the helper failed";
      return false;
    }
    this.child = child;
    child.on("error", () => {
      if (this.child === child) this.child = null;
      this.failure = "the helper failed";
      this.failPending("the helper failed");
    });
    child.on("exit", () => {
      if (this.child === child) this.child = null;
      this.failPending("the helper stopped");
    });
    const input = child.stdin;
    if (input !== null && input.on !== undefined)
      input.on("error", () => {
        if (this.child === child) this.child = null;
        this.failure = "the helper failed";
        this.failPending("the helper failed");
      });
    const stdout = child.stdout;
    if (stdout !== null) {
      stdout.on("data", (chunk: Uint8Array) => {
        for (const reply of this.reader.push(chunk)) this.accept(reply);
      });
    }
    return true;
  }

  private accept(reply: VoiceReply): void {
    const pending = this.pending;
    if (pending === null) {
      if (reply.kind === "line" && reply.line.startsWith("error ")) this.failure = "the helper failed";
      return;
    }
    this.pending = null;
    if (reply.kind === "line" && reply.line.startsWith("error ")) {
      pending.reject(new Error(reply.line.slice("error ".length)));
      return;
    }
    pending.resolve(reply);
  }

  private failPending(message: string): void {
    const pending = this.pending;
    if (pending === null) return;
    this.pending = null;
    pending.reject(new Error(message));
  }

  /** Send one request, after the one before it has answered. */
  private ask(line: string): Promise<VoiceReply> {
    const run = this.queue.then(() => this.send(line));
    this.queue = run.catch(() => undefined);
    return run;
  }

  private send(line: string): Promise<VoiceReply> {
    return new Promise<VoiceReply>((resolve, reject) => {
      const child = this.child;
      const stdin = child !== null ? child.stdin : null;
      if (stdin === null) {
        reject(new Error("the helper is not running"));
        return;
      }
      this.pending = { resolve, reject };
      stdin.write(line + "\n");
    });
  }
}

export const voiceService = (voice: Voice): Service =>
  defineService({
    name: "voice",
    methods: [
      method("say", ["string"], (args) => voice.say(args.str(0))),
      method("sayStop", [], () => voice.stop()),
      method("voiceStatus", [], () => voice.status()),
    ],
    events: [],
  });
