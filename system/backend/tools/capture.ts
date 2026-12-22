/**
 * @file Film the shell page at a steady 60 fps, however slow the machine (MOTION.md §4): every
 * animation's clock is slowed by `rate` (CDP's Animation.setPlaybackRate), screenshots are taken
 * as fast as Chromium gives them, each stamped with the page's slowed time, and for every 1/60 s
 * of the clip the nearest one is kept; ffmpeg makes the video. What `act` does on JavaScript
 * timers (a gesture's steps) must wait `ms / rate` itself: `slow(ms)` answers that. Input goes
 * through `quiet(fn)`, which holds the screenshots while it runs: an input event sent while a
 * screenshot is being taken lands at the wrong scale (divided by the pixel ratio). The page's
 * own clock (Date) is slowed by the same rate while filming, so a clock on screen or an "8 min"
 * keeps the pace of the video rather than the minutes the filming takes.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Cdp } from "../engine/chromium/cdp.ts";

export interface ClipOptions {
  cdp: Cdp;
  sessionId: string;
  /** How long the clip lasts, in the page's (unslowed) ms. */
  ms: number;
  /** The video file to write (.mp4, H.264). */
  out: string;
  /** The animation clock's speed while filming; 0.1 gives about 290 shots per second of video. */
  rate?: number;
  /** Started when filming starts; gets `slow(ms)`, a wait in the page's time, and `quiet(fn)`. */
  act?: (slow: (ms: number) => Promise<void>, quiet: <T>(fn: () => Promise<T>) => Promise<T>) => Promise<void>;
  fps?: number;
}

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** The JSON beside a take, with the same stem: clip.mp4 -> clip.json. */
const sidecarPath = (out: string): string => {
  const slash = Math.max(out.lastIndexOf("/"), out.lastIndexOf("\\"));
  const dot = out.lastIndexOf(".");
  return dot > slash ? out.slice(0, dot) + ".json" : out + ".json";
};

/** Listen for the page's play event once, remembering how far into the take it happened. */
const PLAY_PROBE = `(() => {
  if (window.__carlosPlayHandler) removeEventListener("carlos:play", window.__carlosPlayHandler);
  window.__carlosPlay = null;
  window.__carlosPlayT0 = performance.now();
  window.__carlosPlayHandler = () => {
    if (window.__carlosPlay === null) window.__carlosPlay = performance.now() - window.__carlosPlayT0;
  };
  addEventListener("carlos:play", window.__carlosPlayHandler);
})()`;

const CLEAR_PLAY_PROBE = `(() => {
  if (window.__carlosPlayHandler) removeEventListener("carlos:play", window.__carlosPlayHandler);
  delete window.__carlosPlayHandler;
  delete window.__carlosPlayT0;
  delete window.__carlosPlay;
})()`;

// A Date for the page that runs at `rate` from now on: `new Date()` and Date.now() advance slowly,
// anything given its own time is unchanged, and instances are the real Date's.
const slowDate = (rate: number): string => `(() => {
  if (window.__realDate) return;
  const Real = Date;
  const startedAt = Real.now();
  const since = performance.now();
  function Slow(...args) {
    if (!new.target) return new Real(Slow.now()).toString();
    return args.length > 0 ? new Real(...args) : new Real(Slow.now());
  }
  Slow.now = () => startedAt + (performance.now() - since) * ${rate};
  Slow.parse = Real.parse;
  Slow.UTC = Real.UTC;
  Slow.prototype = Real.prototype;
  window.__realDate = Real;
  window.Date = Slow;
})()`;

export const recordClip = async (options: ClipOptions): Promise<{ frames: number; shots: number; play: number | null }> => {
  const rate = options.rate ?? 0.1;
  const fps = options.fps ?? 60;
  const { cdp, sessionId } = options;
  const work = mkdtempSync(join(tmpdir(), "carlos-clip-"));
  try {
    await cdp.send("Animation.enable", {}, sessionId);
    await cdp.send("Animation.setPlaybackRate", { playbackRate: rate }, sessionId);
    await cdp.send("Runtime.evaluate", { expression: slowDate(rate) }, sessionId);
    const shots: Array<{ t: number; data: string }> = [];
    await cdp.send("Runtime.evaluate", { expression: PLAY_PROBE }, sessionId);
    const started = Date.now();
    const slow = (ms: number): Promise<void> => delay(ms / rate);
    let held: Promise<unknown> | null = null;
    let shooting: Promise<unknown> = Promise.resolve();
    const quiet = async <T>(fn: () => Promise<T>): Promise<T> => {
      let release = (): void => {};
      const hold = new Promise<void>((resolve) => {
        release = resolve;
      });
      held = hold;
      await shooting;
      try {
        return await fn();
      } finally {
        held = null;
        release();
      }
    };
    let acting = true;
    const action = (options.act ? options.act(slow, quiet) : Promise.resolve()).finally(() => {
      acting = false;
    });
    while ((Date.now() - started) * rate < options.ms || acting) {
      if (held !== null) await held;
      const before = Date.now();
      const shot = cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 94, optimizeForSpeed: true }, sessionId);
      shooting = shot.catch(() => null);
      const answer = await shot;
      const data = answer["data"];
      if (typeof data === "string") shots.push({ t: ((before + Date.now()) / 2 - started) * rate, data });
    }
    await action;
    let frames = 0;
    let at = 0;
    for (let frame = 0; frame * (1000 / fps) <= options.ms; frame += 1) {
      const want = frame * (1000 / fps);
      while (at + 1 < shots.length && Math.abs((shots[at + 1]?.t ?? Infinity) - want) <= Math.abs((shots[at]?.t ?? 0) - want)) at += 1;
      const shot = shots[at];
      if (shot === undefined) break;
      writeFileSync(join(work, String(frames).padStart(5, "0") + ".jpg"), Buffer.from(shot.data, "base64"));
      frames += 1;
    }
    mkdirSync(join(options.out, ".."), { recursive: true });
    const encoded = spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-framerate", String(fps), "-i", join(work, "%05d.jpg"),
      "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-crf", "16", "-preset", "slow", options.out], { encoding: "utf8" });
    if (encoded.status !== 0) throw new Error("ffmpeg: " + encoded.stderr);
    let play: number | null = null;
    const probed = await cdp.send("Runtime.evaluate", { expression: "window.__carlosPlay", returnByValue: true }, sessionId).catch(() => null);
    const inner = probed === null ? null : probed["result"];
    if (typeof inner === "object" && inner !== null && !Array.isArray(inner)) {
      const value = (inner as Record<string, unknown>)["value"];
      if (typeof value === "number" && Number.isFinite(value)) play = (value * rate) / 1000;
    }
    if (play !== null) {
      const file = sidecarPath(options.out);
      let sidecar: Record<string, unknown> = {};
      if (existsSync(file)) {
        try {
          const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
          if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) sidecar = parsed as Record<string, unknown>;
        } catch {
          // A broken sidecar is replaced rather than kept.
        }
      }
      sidecar["play"] = play;
      writeFileSync(file, JSON.stringify(sidecar, null, 2) + "\n");
    }
    return { frames, shots: shots.length, play };
  } finally {
    await cdp.send("Runtime.evaluate", { expression: CLEAR_PLAY_PROBE }, sessionId).catch(() => {});
    await cdp.send("Animation.setPlaybackRate", { playbackRate: 1 }, sessionId).catch(() => {});
    await cdp.send("Runtime.evaluate", { expression: "if (window.__realDate) { window.Date = window.__realDate; delete window.__realDate; }" }, sessionId).catch(() => {});
    rmSync(work, { recursive: true, force: true });
  }
};
