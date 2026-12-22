/**
 * @file Start Chromium through chromium-launch, whose stdin and stdout are Chromium's
 * --remote-debugging-pipe file descriptors, and wrap them as one CDP connection.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { Cdp } from "./cdp.ts";

export interface LaunchOptions {
  launcher: string;
  chromium: string;
  args: string[];
}

export interface Launched {
  cdp: Cdp;
  child: ChildProcess;
}

/** @param options */
export const launchChromium = (options: LaunchOptions): Launched => {
  const child = spawn(options.launcher, [options.chromium, ...options.args], {
    stdio: ["pipe", "pipe", "inherit"],
  });
  const stdin = child.stdin;
  const stdout = child.stdout;
  if (stdin === null || stdout === null) {
    child.kill("SIGTERM");
    throw new Error("chromium-launch did not expose its DevTools pipe");
  }
  return { cdp: new Cdp(stdin, stdout), child };
};
