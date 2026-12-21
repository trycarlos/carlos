/**
 * @file The graphical session, through sway (the backend runs under it, so SWAYSOCK is set): the
 * screen off and on for the power key and idle, and leaving the session. Without sway (a test, the
 * laptop) each answers false.
 */
import { spawn } from "node:child_process";
import { whileLocked } from "@carlos/models/while-locked.ts";
import { parseJson, recordOf } from "../host/check.ts";
import { defineService, asyncMethod, method, type Service } from "../host/service.ts";
import { run, runSync, type Runner } from "../host/run.ts";

export type Run = Runner;

export interface SessionOptions {
  run?: Run;
}

/** A missing tool or a timeout is a failed run, not an exception; the child is killed. */
const defaultRun: Run = run;

const swaymsg = (args: string[]): boolean => {
  if ((process.env.SWAYSOCK ?? "").length === 0) return false;
  try {
    const result = runSync("swaymsg", args, { timeoutMs: 3000 });
    return result.code === 0;
  } catch {
    return false;
  }
};

/** Whether every output is powered as asked, from sway's outputs (JSON). */
const screenIs = (on: boolean): boolean => {
  try {
    const result = runSync("swaymsg", ["-r", "-t", "get_outputs"], { timeoutMs: 3000 });
    if (result.code !== 0) return false;
    const outputs = parseJson(result.stdout);
    if (!Array.isArray(outputs) || outputs.length === 0) return false;
    return outputs.every((output: unknown) => {
      const record = recordOf(output);
      if (record === null) return false;
      const power = typeof record["power"] === "boolean" ? record["power"] : record["dpms"];
      return power === on;
    });
  } catch {
    return false;
  }
};

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The screen off or on, checked: on the phone the panel's first commit after it was off can fail
 * ("Backend commit failed": the display driver still busy), so it is asked again until sway says so.
 * @param on whether the screen shows
 */
export const setScreen = async (on: boolean): Promise<boolean> => {
  if ((process.env.SWAYSOCK ?? "").length === 0) return false;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    swaymsg(["output", "*", "power", on ? "on" : "off"]);
    if (screenIs(on)) return true;
    await pause(400);
  }
  return false;
};

/** Ends the session: sway exits, and the login screen comes back. */
export const leaveSession = (): boolean => swaymsg(["exit"]);

/**
 * Asks logind for an action; its permission for the active session's user needs no root. systemd
 * answers through systemctl; elogind (Alpine with OpenRC) has no systemctl, and loginctl asks it.
 */
const askLogind = async (action: string, options: SessionOptions): Promise<boolean> => {
  const run = options.run ?? defaultRun;
  for (const tool of ["systemctl", "loginctl"]) {
    try {
      const result = await run(tool, [action]);
      if (result.code === 0) return true;
    } catch {
      // Not installed: the next tool.
    }
  }
  return false;
};

/**
 * Reboots the machine through logind.
 * @returns whether logind accepted the request
 */
export const restart = (options: SessionOptions = {}): Promise<boolean> => askLogind("reboot", options);

/**
 * Powers the machine off through logind.
 * @returns whether logind accepted the request
 */
export const powerOff = (options: SessionOptions = {}): Promise<boolean> => askLogind("poweroff", options);

/**
 * Follows the screen going off and on (the power key, which sway handles itself, or idle): sway
 * announces every output change on its IPC; each one is answered with the outputs' power, so the
 * session can lock when the screen goes dark. Without sway it does nothing.
 * @param changed called with whether the screen shows, on every change
 * @param ended called each time the watch ends, before it is taken again, since nothing then says the screen is on
 */
export const watchScreen = (changed: (on: boolean) => void, ended: () => void): void => {
  if ((process.env.SWAYSOCK ?? "").length === 0) return;
  const start = (): void => {
    const child = spawn("swaymsg", ["-m", "-t", "subscribe", '["output"]'], { stdio: ["ignore", "pipe", "ignore"] });
    let last: boolean | null = null;
    child.stdout?.on("data", () => {
      const on = screenIs(true);
      if (on === last) return;
      last = on;
      changed(on);
    });
    // swaymsg ends with sway; while the session runs, a lost subscription is taken again.
    child.on("exit", () => {
      ended();
      setTimeout(start, 2000);
    });
  };
  start();
};

export const sessionService = (options: SessionOptions = {}): Service =>
  defineService({
    name: "session",
    methods: [
      whileLocked(method("setScreen", ["boolean"], (args) => setScreen(args.bool(0)))),
      method("leaveSession", [], () => leaveSession()),
      asyncMethod("restart", [], () => restart(options)),
      asyncMethod("powerOff", [], () => powerOff(options)),
    ],
    events: [],
  });
