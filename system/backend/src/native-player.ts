/** One foreground player per session. Only the grant-checked route supplies paths. */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";

const helper = "/usr/bin/carlos-media";
let enabled = false;
let active = false;

export const setNativePlayback = (on: boolean): void => {
  enabled = on;
};

export const openOriginal = (path: string): string => {
  if (!enabled) return "browser";
  if (active) return "busy";
  if (!existsSync(helper)) return "missing";
  try {
    const child = spawn(helper, [path], { stdio: ["ignore", "ignore", "inherit"] });
    active = true;
    child.on("error", () => process.stderr.write("carlos-media failed to start\n"));
    child.on("close", () => {
      active = false;
    });
    return "starting";
  } catch {
    return "missing";
  }
};
