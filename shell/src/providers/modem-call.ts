/**
 * @file The modem's calls, through ModemManager: mmcli lists and reads them, starts and answers
 * them, and sends tones; a D-Bus monitor says when to look again, so a call is not found by
 * polling. The runner and the monitor are injectable, so tests never touch a modem.
 */
import { spawn, type ChildProcess } from "node:child_process";
import type { CallInfo } from "../../contract.ts";
import { parseJson, recordOf } from "../../host/check.ts";
import type { Runner as Run } from "../../host/run.ts";
import type { CallProvider, ProviderCall } from "../calls.ts";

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

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

const callPathOf = (text: string): string => {
  const match = /\/org\/freedesktop\/ModemManager1\/Call\/\d+/.exec(text);
  return match === null ? "" : match[0];
};

/** A number as a handle: `tel:` and the digits alone. */
export const handleOf = (number: string): string => "tel:" + number.replace(/[ ()\-]/g, "");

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

export interface ModemCallOptions {
  run: Run;
  /** Starts the D-Bus monitor; it calls `changed` when a call event arrives. */
  watch?: (changed: () => void) => void;
}

interface SeenCall {
  path: string;
  handle: string;
  direction: CallInfo["direction"];
  state: CallInfo["state"];
}

/** The modem as a call provider: ModemManager holds the calls, this maps and drives them. */
export class ModemCallProvider implements CallProvider {
  id = "modem";
  run: Run;
  watch: (changed: () => void) => void;
  private onState: ((state: ProviderCall) => void) | null = null;
  private current: SeenCall | null = null;
  private running: Promise<void> | null = null;
  private pending = false;

  constructor(options: ModemCallOptions) {
    this.run = options.run;
    this.watch = options.watch ?? defaultWatch;
  }

  start(onState: (state: ProviderCall) => void): () => void {
    this.onState = onState;
    this.watch(() => void this.refresh());
    return () => {
      this.onState = null;
    };
  }

  private emit(call: SeenCall): void {
    this.onState?.({
      provider: this.id,
      id: call.path,
      handle: call.handle,
      direction: call.direction,
      state: call.state,
    });
  }

  private async syncOnce(): Promise<void> {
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
      seen.push({ path, handle: handleOf(number), direction, state });
    }

    const previous = this.current;
    if (previous !== null) {
      const match = seen.find((item) => item.path === previous.path);
      if (match === undefined || match.state === "ended") {
        this.emit({ ...previous, state: "ended" });
        this.current = null;
        await this.run("mmcli", ["-m", "any", "--voice-delete-call=" + previous.path]);
      }
    }

    const primary = seen.find((item) => item.state !== "ended");
    if (primary !== undefined) {
      const call: SeenCall = {
        path: primary.path,
        handle: primary.handle,
        direction: primary.direction,
        state: primary.state,
      };
      this.current = call;
      this.emit(call);
    }
  }

  /** Ask the modem about its calls; overlapping asks share the work. */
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

  async dial(handle: string): Promise<string> {
    // The modem gets the digits alone (and a leading +, * and #): spaces, dashes and brackets are
    // only for reading.
    const dialled = handle.replace(/^tel:/, "").replace(/[ ()\-]/g, "");
    const created = await this.run("mmcli", ["-m", "any", "--voice-create-call=number=" + dialled]);
    const path = created.code === 0 ? callPathOf(created.stdout) : "";
    if (path.length > 0) await this.run("mmcli", ["-o", path, "--start"]);
    return path;
  }

  async answer(id: string): Promise<void> {
    await this.run("mmcli", ["-o", id, "--accept"]);
  }

  async hangup(id: string): Promise<void> {
    await this.run("mmcli", ["-o", id, "--hangup"]);
  }

  async dtmf(id: string, digits: string): Promise<void> {
    if (!/^[0-9*#]+$/.test(digits)) return;
    for (const digit of digits) await this.run("mmcli", ["-o", id, "--send-dtmf=" + digit]);
  }
}
