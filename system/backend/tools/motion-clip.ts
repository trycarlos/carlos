/**
 * @file Film one of the shell's transitions on the phone's layout (360x800 at pixel ratio 3), on the
 * demo backend, at a steady 60 fps with tools/capture.ts, to look at it or to use it.
 * Run from system/backend/: `node tools/motion-clip.ts <scene> [out.mp4]`. Scenes: `launch` (a project of
 * Tasks out of its tile on Start and back into it with Home), `switcher` (three apps as cards, one
 * thrown away, another opened, then Home), `quick` (quick settings pulled down, a toggle, pushed back up),
 * `keyboard` (search from the dock, a word typed, Back),
 * `pivots` (Tasks swiped across its pivots, then one tapped),
 * `homes` (the classic home in Solid, Music opened on the first album and Play pressed, Home, the
 * switch to the new home as the glass theme comes on with its Now playing tile, then back),
 * `teaser` (video 1 in one take: design/video/phone-30s.md).
 */
import "../test/desktop-isolation.ts";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ChromiumApp } from "../src/app.ts";
import type { Cdp } from "../engine/chromium/cdp.ts";
import { recordClip } from "./capture.ts";
import { pageDir } from "./page.ts";
import { installFakeBackend } from "./demo/fake-backend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const shell = join(here, "..");
const scene = process.argv[2] || "launch";
const out = process.argv[3] || "/tmp/carlos-clips/" + scene + ".mp4";

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await delay(100);
  }
  return false;
};

/**
 * A finger's tap at (x, y) in CSS pixels. The touch's end carries
 * the point: without it Chromium ends the touch at (0, 0), which reads as a long swipe.
 */
const tap = async (cdp: Cdp, sessionId: string, x: number, y: number): Promise<void> => {
  const point = { x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 };
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] }, sessionId);
  // Held in real time: the page's timers are not slowed, so a slowed hold would be a long press.
  await delay(70);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [point] }, sessionId);
};

/**
 * A finger's swipe from (x0, y0) to (x1, y1) over `ms` of the page's time, eased out, one move
 * every 1/60 s; each event goes through `quiet` (no screenshot in flight).
 */
const swipe = async (
  cdp: Cdp, sessionId: string, from: [number, number], to: [number, number], ms: number,
  slow: (ms: number) => Promise<void>, quiet: <T>(fn: () => Promise<T>) => Promise<T>,
): Promise<void> => {
  const point = (x: number, y: number): Record<string, number> => ({ x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 });
  await quiet(() => cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point(from[0], from[1])] }, sessionId));
  const steps = Math.max(2, Math.round(ms / (1000 / 60)));
  let last = point(from[0], from[1]);
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const eased = 1 - (1 - t) ** 2;
    last = point(from[0] + (to[0] - from[0]) * eased, from[1] + (to[1] - from[1]) * eased);
    const at = last;
    await slow(1000 / 60);
    await quiet(() => cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [at] }, sessionId));
  }
  const end = last;
  await quiet(() => cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [end] }, sessionId));
};

/** The centre of the first element `selector` finds, visible; null without one. */
const centreOf = async (app: ChromiumApp, selector: string): Promise<[number, number] | null> => {
  const box = await app.evaluate("(() => { const n = [...document.querySelectorAll(" + JSON.stringify(selector) + ")].find((e) => e.getBoundingClientRect().width > 0); if (!n) return null; const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()");
  return Array.isArray(box) ? [Number(box[0]), Number(box[1])] : null;
};

const main = async (): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "carlos-motion-clip-"));
  const launcher = join(root, "chromium-launch");
  const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
  if (built.status !== 0) throw new Error("could not build chromium-launch: " + built.stderr);
  const app = new ChromiumApp({
    web: pageDir(),
    light: join(shell, "light", "packages", "light"),
    launcher,
    chromium: "/usr/bin/chromium",
    userDataDir: join(root, "profile"),
    flags: ["--headless=new", "--no-proxy-server", "--window-size=360,800"],
    iwa: true,
  });
  await installFakeBackend(app, {});
  let resolveReady: (() => void) | null = null;
  const ready = new Promise<void>((resolve) => {
    resolveReady = resolve;
  });
  app.onConnect = () => {
    if (resolveReady !== null) resolveReady();
  };
  app.start();
  let failed = false;
  try {
    await Promise.race([ready, delay(120000).then(() => Promise.reject(new Error("the shell page never became ready")))]);
    const cdp = app.cdp;
    const sessionId = app.sessionId;
    if (cdp === null || sessionId === null) throw new Error("the page is not attached");
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 3, mobile: true }, sessionId);
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 10 }, sessionId);
    await waitFor(async () => (await app.evaluate("typeof window.__shell")) === "object", 30000);
    await app.evaluate("window.__shell.unlock()");
    await delay(600);
    await app.evaluate("window.__shell.home()");
    await delay(1500);

    if (scene === "launch") {
      const box = await app.evaluate(
        "(() => { const t = [...document.querySelectorAll('.menu .tile')].find((n) => /lisbon trip/i.test(n.textContent || '') && !n.classList.contains('today-strip') && n.offsetParent !== null); if (!t) return null; const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()",
      );
      if (!Array.isArray(box)) throw new Error("no Lisbon trip tile on Start");
      const [x, y] = box.map(Number);
      const result = await recordClip({
        cdp,
        sessionId,
        ms: 3200,
        out,
        rate: 0.03,
        act: async (slow, quiet) => {
          await slow(400);
          await quiet(() => tap(cdp, sessionId, x ?? 0, y ?? 0));
          await slow(1500);
          await quiet(() => app.evaluate("window.__shell.home()"));
        },
      });
      process.stdout.write(out + ": " + String(result.frames) + " frames from " + String(result.shots) + " shots\n");
    } else if (scene === "switcher") {
      // Three apps open, Files in front.
      for (const id of ["browser", "tasks", "files"]) {
        await app.evaluate("window.__shell.open(" + JSON.stringify(id) + ")");
        await delay(700);
      }
      const result = await recordClip({
        cdp,
        sessionId,
        ms: 5200,
        out,
        rate: 0.03,
        act: async (slow, quiet) => {
          await slow(500);
          const apps = await centreOf(app, ".navbar button[aria-label='Apps']");
          if (apps === null) throw new Error("no Apps button");
          await quiet(() => tap(cdp, sessionId, apps[0], apps[1]));
          await slow(1300);
          // Throw the second card (Tasks) away.
          const second = await centreOf(app, ".switcher-hits .switcher-card:nth-child(2)");
          if (second === null) throw new Error("no second card");
          await swipe(cdp, sessionId, second, [second[0], second[1] - 330], 260, slow, quiet);
          await slow(1100);
          // Open the browser from its card.
          const browserCard = await centreOf(app, ".switcher-hits .switcher-card[aria-label='Browser']");
          if (browserCard === null) throw new Error("no Browser card");
          await quiet(() => tap(cdp, sessionId, browserCard[0], browserCard[1]));
          await slow(1100);
          await quiet(() => app.evaluate("window.__shell.home()"));
        },
      });
      process.stdout.write(out + ": " + String(result.frames) + " frames from " + String(result.shots) + " shots\n");
    } else if (scene === "quick") {
      // On Start: quick settings pulled down with the finger, a toggle turned, then pushed back up.
      const result = await recordClip({
        cdp,
        sessionId,
        ms: 4000,
        out,
        rate: 0.03,
        act: async (slow, quiet) => {
          await slow(400);
          await swipe(cdp, sessionId, [180, 12], [180, 470], 420, slow, quiet);
          await slow(1100);
          const tile = await centreOf(app, "#quicksettings .qs-tile:not([hidden])");
          if (tile !== null) await quiet(() => tap(cdp, sessionId, tile[0], tile[1]));
          await slow(900);
          await swipe(cdp, sessionId, [180, 640], [180, 260], 260, slow, quiet);
        },
      });
      process.stdout.write(out + ": " + String(result.frames) + " frames from " + String(result.shots) + " shots\n");
    } else if (scene === "keyboard") {
      // Search from Start's dock: the keyboard rises, a word is typed on its keys (the preview over
      // each, the suggestions), then Back sends it down.
      const result = await recordClip({
        cdp,
        sessionId,
        ms: 4600,
        out,
        rate: 0.03,
        act: async (slow, quiet) => {
          await slow(400);
          const field = await centreOf(app, ".dock-search");
          if (field === null) throw new Error("no search field");
          await quiet(() => tap(cdp, sessionId, field[0], field[1]));
          await slow(900);
          for (const letter of "lisbon") {
            const box = await app.evaluate("(() => { const k = [...document.querySelectorAll('#keyboard .key')].find((e) => (e.textContent || '').toLowerCase() === " + JSON.stringify(letter) + "); if (!k) return null; const r = k.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()");
            if (Array.isArray(box)) await quiet(() => tap(cdp, sessionId, Number(box[0]), Number(box[1])));
            await slow(170);
          }
          await slow(700);
          const back = await centreOf(app, ".navbar button:last-child");
          if (back !== null) await quiet(() => tap(cdp, sessionId, back[0], back[1]));
        },
      });
      process.stdout.write(out + ": " + String(result.frames) + " frames from " + String(result.shots) + " shots\n");
    } else if (scene === "pivots") {
      // Tasks: swiped from today to projects to duties, then today's pivot tapped.
      await app.evaluate("window.__shell.open('tasks')");
      await delay(900);
      const result = await recordClip({
        cdp,
        sessionId,
        ms: 3800,
        out,
        rate: 0.03,
        act: async (slow, quiet) => {
          await slow(400);
          await swipe(cdp, sessionId, [300, 460], [80, 470], 220, slow, quiet);
          await slow(850);
          await swipe(cdp, sessionId, [300, 460], [80, 470], 220, slow, quiet);
          await slow(850);
          const today = await centreOf(app, ".tasks-pivot");
          if (today !== null) await quiet(() => tap(cdp, sessionId, today[0], today[1]));
        },
      });
      process.stdout.write(out + ": " + String(result.frames) + " frames from " + String(result.shots) + " shots\n");
    } else if (scene === "homes") {
      // Classic in Solid for 1.5 s, Music opened on the first album with a real Play tap (so the
      // take carries "carlos:play"), Home, then the switch to the new home at the same moment as
      // the glass theme (the theme cuts; its wallpaper changes at once): its Now playing tile shows
      // the album. 3 s held, then back to classic and Solid for 1.5 s.
      const setTheme = (id: string): Promise<unknown> =>
        app.evaluate(`import(new URL("./ui/theme.js", location.href).href).then((m) => m.setTheme(${JSON.stringify(id)}))`);
      const switchHome = (id: string): Promise<unknown> =>
        app.evaluate(`import(new URL("./ui/home.js", location.href).href).then((m) => m.setHome(${JSON.stringify(id)}))`);
      await setTheme("solid");
      await switchHome("classic");
      await delay(300);
      const result = await recordClip({
        cdp,
        sessionId,
        ms: 10500,
        out,
        rate: 0.03,
        act: async (slow, quiet) => {
          await slow(1500);
          await quiet(() => app.evaluate("window.__shell.open('music')"));
          // Music opens on its collection; wait for the demo albums so the first one is there.
          await waitFor(async () => Number(await app.evaluate("document.querySelectorAll('.music-album').length")) > 0, 15000);
          await slow(700);
          const nowPivot = await centreOf(app, ".music-pivots button[data-place='now']");
          if (nowPivot === null) throw new Error("no now playing pivot");
          await quiet(() => tap(cdp, sessionId, nowPivot[0], nowPivot[1]));
          await slow(600);
          // Play on the empty now page selects the first album and starts it: the play event fires
          // on this real tap, and the page shows the album playing.
          const play = await centreOf(app, ".music-controls button[aria-label='Play']");
          if (play === null) throw new Error("no Play button");
          await quiet(() => tap(cdp, sessionId, play[0], play[1]));
          await slow(1500);
          const home = await centreOf(app, ".navbar button[aria-label='Home']");
          if (home === null) throw new Error("no Home button");
          await quiet(() => tap(cdp, sessionId, home[0], home[1]));
          await slow(1000);
          await quiet(async () => {
            await setTheme("glass");
            await switchHome("new");
          });
          await slow(3000);
          await quiet(async () => {
            await setTheme("solid");
            await switchHome("classic");
          });
          await slow(1500);
        },
      });
      process.stdout.write(out + ": " + String(result.frames) + " frames from " + String(result.shots) + " shots\n");
    } else if (scene === "teaser") {
      // Video 1 (design/video/phone-30s.md) in one take: a live tile, quick settings, an app from its
      // tile and back, the switcher, the keyboard.
      for (const id of ["browser", "files"]) {
        await app.evaluate("window.__shell.open(" + JSON.stringify(id) + ")");
        await delay(700);
      }
      await app.evaluate("window.__shell.home()");
      await delay(800);
      const result = await recordClip({
        cdp,
        sessionId,
        ms: 20500,
        out,
        rate: 0.03,
        act: async (slow, quiet) => {
          const at = async (selector: string): Promise<[number, number]> => {
            const point = await centreOf(app, selector);
            if (point === null) throw new Error("nothing at " + selector);
            return point;
          };
          const press = async (selector: string): Promise<void> => {
            const [x, y] = await at(selector);
            await quiet(() => tap(cdp, sessionId, x, y));
          };
          // A live tile turns (0–3 s): the next turn, brought forward.
          await quiet(() => app.evaluate("(() => { const t = document.querySelector('.menu .tile.flip:not(.flipped)'); if (t) t.classList.add('flipped'); })()"));
          await slow(2600);
          // Quick settings (3–6.5 s).
          await swipe(cdp, sessionId, [180, 12], [180, 470], 420, slow, quiet);
          await slow(900);
          await press("#quicksettings .qs-tile:not([hidden])");
          await slow(700);
          await press("#quicksettings .qs-tile:not([hidden])");
          await slow(600);
          await swipe(cdp, sessionId, [180, 640], [180, 260], 260, slow, quiet);
          await slow(700);
          // A project's tile into Tasks and back (6.5–11 s).
          const box = await app.evaluate("(() => { const t = [...document.querySelectorAll('.menu .tile')].find((n) => /lisbon trip/i.test(n.textContent || '') && n.offsetParent !== null); if (!t) return null; const r = t.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()");
          if (!Array.isArray(box)) throw new Error("no Lisbon trip tile");
          await quiet(() => tap(cdp, sessionId, Number(box[0]), Number(box[1])));
          await slow(2200);
          await press(".navbar button[aria-label='Home']");
          await slow(1300);
          // The switcher (11–16 s): Tasks, Files, Browser as cards; one thrown away, one opened.
          await press(".navbar button[aria-label='Apps']");
          await slow(1400);
          const second = await at(".switcher-hits .switcher-card:nth-child(2)");
          await swipe(cdp, sessionId, second, [second[0], second[1] - 330], 260, slow, quiet);
          await slow(1000);
          await press(".switcher-hits .switcher-card[aria-label='Browser']");
          await slow(1300);
          await press(".navbar button[aria-label='Home']");
          await slow(900);
          // The keyboard (16–20.5 s).
          await press(".dock-search");
          await slow(800);
          for (const letter of "lisbon") {
            const key = await app.evaluate("(() => { const k = [...document.querySelectorAll('#keyboard .key')].find((e) => (e.textContent || '').toLowerCase() === " + JSON.stringify(letter) + "); if (!k) return null; const r = k.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()");
            if (Array.isArray(key)) await quiet(() => tap(cdp, sessionId, Number(key[0]), Number(key[1])));
            await slow(170);
          }
          await slow(800);
          await press(".navbar button:last-child");
        },
      });
      process.stdout.write(out + ": " + String(result.frames) + " frames from " + String(result.shots) + " shots\n");
    } else {
      throw new Error("no scene " + scene);
    }
  } catch (error) {
    process.stdout.write("fail: " + (error instanceof Error ? error.message : String(error)) + "\n");
    failed = true;
  } finally {
    app.quit();
    rmSync(root, { recursive: true, force: true });
  }
  process.exit(failed ? 1 : 0);
};

void main();
