/**
 * @file Render the shell page to PNGs for a local visual check. It starts the real backend
 * headless, exactly as test/app.test.ts does, with the demo backend in tools/demo/ so it does not
 * depend on the real Files, Tasks, Phone or Settings, then drives window.__shell over CDP and
 * captures 1920x1200 screenshots.
 * Run from shell/: `node tools/shot.ts`; `node tools/shot.ts --phone` renders the Compact layout
 * as the phone runs it (a 540x1200 screen at scale 2, which the page zooms to 360, and touch) into
 * /tmp/flat-shots-phone instead. SHOT_OUT names
 * another folder (for runs side by side).
 */
import "../test/desktop-isolation.ts";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir, uptime } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ChromiumApp } from "../src/app.ts";
import { BOUNDARY, Camera } from "../src/camera.ts";
import { pageDir } from "./page.ts";
import { installFakeBackend } from "./demo/fake-backend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const shell = join(here, "..");
const launcher = "/tmp/chromium-launch";
const phone = process.argv.includes("--phone");
const outDir = process.env.SHOT_OUT || (phone ? "/tmp/flat-shots-phone" : "/tmp/flat-shots");

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await delay(100);
  }
  return false;
};

const pageHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>NixOS/nixpkgs</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #ffffff; color: #1f2328; font: 14px/1.5 "Noto Sans", sans-serif; }
  .top { display: flex; align-items: center; gap: 22px; height: 60px; padding: 0 30px; background: #24292f; color: #fff; font-size: 14px; }
  .top .mark { width: 30px; height: 30px; border-radius: 50%; background: #fff; color: #24292f; display: grid; place-items: center; font-weight: 700; }
  .repo { display: flex; align-items: center; gap: 10px; padding: 22px 34px; font-size: 20px; }
  .repo .owner { color: #0969da; }
  .repo .slash { color: #8c959f; }
  .repo .name { font-weight: 600; }
  .repo .tag { margin-left: 8px; padding: 1px 8px; border-radius: 20px; border: 1px solid #d0d7de; color: #57606a; font-size: 12px; font-weight: 400; }
  .tabs { display: flex; gap: 28px; padding: 0 34px; border-bottom: 1px solid #d0d7de; color: #57606a; }
  .tabs .on { padding: 10px 0; color: #24292f; border-bottom: 2px solid #fd8c73; font-weight: 600; }
  .tabs span { padding: 10px 0; }
  .main { display: grid; grid-template-columns: 1fr 290px; gap: 34px; padding: 24px 34px 60px; }
  .bar { display: flex; align-items: center; gap: 14px; margin-bottom: 16px; }
  .btn { padding: 5px 12px; border: 1px solid #d0d7de; border-radius: 6px; background: #f6f8fa; font-size: 13px; }
  .btn.green { background: #2da44e; border-color: #2da44e; color: #fff; }
  .commit { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border: 1px solid #d0d7de; border-radius: 6px; background: #f6f8fa; margin-bottom: 16px; font-size: 13px; color: #57606a; }
  .files { border: 1px solid #d0d7de; border-radius: 6px; overflow: hidden; }
  .frow { display: grid; grid-template-columns: 1fr 260px 110px; gap: 12px; padding: 10px 16px; font-size: 13px; border-top: 1px solid #eaeef2; }
  .frow:first-child { border-top: 0; }
  .frow .n { color: #0969da; }
  .frow .m { color: #57606a; }
  .side h3 { margin: 0 0 10px; font-size: 15px; }
  .side p { margin: 0 0 14px; color: #57606a; font-size: 13px; }
  .pill { display: inline-block; margin: 0 6px 6px 0; padding: 2px 9px; border-radius: 20px; background: #ddf4ff; color: #0969da; font-size: 12px; }
</style></head>
<body>
  <div class="top"><span class="mark">N</span><span>Products</span><span>Developers</span><span>Businesses</span><span>Resources</span><span>Pricing</span></div>
  <div class="repo"><span class="owner">NixOS</span><span class="slash">/</span><span class="name">nixpkgs</span><span class="tag">Public</span></div>
  <div class="tabs"><span class="on">Code</span><span>Issues 5k+</span><span>Pull requests 5k+</span><span>Actions</span><span>Projects</span><span>Wiki</span><span>Security</span><span>Insights</span></div>
  <div class="main">
    <div>
      <div class="bar"><span class="btn">master</span><span class="btn">303 Branches</span><span class="btn">81 Tags</span><span style="flex:1"></span><span class="btn green">Code</span></div>
      <div class="commit"><b>adamcstephens</b> squeuezlite: 2.0.0.1612 -&gt; 2.0.0.1613 (#591052) &nbsp;·&nbsp; 43dc5dc · 18 minutes ago &nbsp;·&nbsp; 1,125,833 Commits</div>
      <div class="files">
        <div class="frow"><span class="n">.devcontainer</span><span class="m">.devcontainer: update devcontainer image version to 5-li...</span><span class="m">8 months ago</span></div>
        <div class="frow"><span class="n">.github</span><span class="m">.github: Bump korthout/backport-action from 4.7.1 to 5.0...</span><span class="m">2 hours ago</span></div>
        <div class="frow"><span class="n">ci</span><span class="m">ci/OWNERS: add Brave browser maintainers to Brave pac...</span><span class="m">yesterday</span></div>
        <div class="frow"><span class="n">doc</span><span class="m">doc: correct Swift documentation on using macro plugins...</span><span class="m">13 hours ago</span></div>
        <div class="frow"><span class="n">lib</span><span class="m">lib.licenses: add typ0</span><span class="m">2 days ago</span></div>
        <div class="frow"><span class="n">maintainers</span><span class="m">never-idle: init at 0.2.4 (#590786)</span><span class="m">3 hours ago</span></div>
        <div class="frow"><span class="n">modules</span><span class="m">lib/services: make the portable service module self-contai...</span><span class="m">3 months ago</span></div>
        <div class="frow"><span class="n">nixos</span><span class="m">wyoming-piper: 2.5.2 -&gt; 2.5.4; wyoming-faster-whisper: 3....</span><span class="m">1 hour ago</span></div>
        <div class="frow"><span class="n">pkgs</span><span class="m">squeuezlite: 2.0.0.1612 -&gt; 2.0.0.1613 (#591052)</span><span class="m">18 minutes ago</span></div>
        <div class="frow"><span class="n">.editorconfig</span><span class="m">fetchGit: fix single-file torrents (#497402)</span><span class="m">3 months ago</span></div>
      </div>
    </div>
    <aside class="side">
      <h3>About</h3>
      <p>Nix Packages collection &amp; NixOS</p>
      <div><span class="pill">hacktoberfest</span><span class="pill">linux</span><span class="pill">nix</span><span class="pill">nixos</span></div>
      <h3 style="margin-top:22px">Releases</h3>
      <p>81 tags</p>
      <h3>Contributors</h3>
      <p>11,007</p>
    </aside>
  </div>
</body></html>`;

const main = async (): Promise<void> => {
  mkdirSync(outDir, { recursive: true });
  const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../pkgs/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
  if (built.status !== 0) throw new Error("could not build chromium-launch: " + built.stderr);

  const server = createServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(pageHtml);
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("the page server did not bind");
  const pageUrl = "http://127.0.0.1:" + String(address.port) + "/page";

  const root = mkdtempSync(join(tmpdir(), "carlos-shell-shot-"));
  const userDataDir = join(root, "profile");
  const app = new ChromiumApp({
    web: pageDir(),
    light: join(shell, "light", "packages", "light"),
    launcher,
    chromium: "/usr/bin/chromium",
    userDataDir,
    flags: ["--headless=new", "--no-proxy-server", ...(phone ? ["--window-size=540,1200", "--force-device-scale-factor=2"] : ["--window-size=1920,1200"])],
    iwa: true,
    // GStreamer's test pattern stands in for the camera in the Camera app's shot.
    camera: new Camera({
      viewfinder: ["gst-launch-1.0", "-q", "videotestsrc", "pattern=smpte", "!", "video/x-raw,width=960,height=1280,framerate=10/1", "!", "jpegenc", "!", "multipartmux", "boundary=" + BOUNDARY, "!", "fdsink", "fd=1"],
    }),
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

  try {
    await Promise.race([ready, delay(120000).then(() => Promise.reject(new Error("the shell page never became ready")))]);
    const cdp = app.cdp;
    const sessionId = app.sessionId;
    if (cdp === null || sessionId === null) throw new Error("the page is not attached");
    if (phone) {
      // The screen is the window's, as on the phone: an emulated size or pixel ratio reaches the
      // page but not the apps' frames, which then laid themselves out for a much larger screen. The
      // installed app opens its own window, which --window-size doesn't reach, so it is sized here.
      const { windowId } = (await cdp.send("Browser.getWindowForTarget", {}, sessionId)) as { windowId: number };
      await cdp.send("Browser.setWindowBounds", { windowId, bounds: { width: 540, height: 1200 } });
      await waitFor(async () => (await app.evaluate("document.documentElement.dataset.size")) === "compact", 5000);
      await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 10 }, sessionId);
    } else {
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1200, deviceScaleFactor: 1, mobile: false }, sessionId);
    }

    const browserUp = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
    if (!browserUp) throw new Error("the browser app never came up");

    // The Browser's frames are drawn by its window, so the window opens before the tabs.
    await app.evaluate("window.__shell.open('browser')");
    for (let i = 0; i < 3; i += 1) {
      await app.evaluate("window.__browser.openTab(" + JSON.stringify(pageUrl + "?tab=" + String(i)) + ")");
    }
    const loaded = await waitFor(async () => {
      const src = await app.evaluate("(() => { const frame = window.__browser.active(); return frame ? frame.src : ''; })()");
      return typeof src === "string" && src.includes("tab=2");
    }, 30000);
    if (!loaded) throw new Error("the browser never loaded the test page");
    await delay(1600);

    const capture = async (name: string): Promise<void> => {
      await delay(450);
      const result = await cdp.send("Page.captureScreenshot", { format: "png", fromSurface: true }, sessionId);
      const data = result["data"];
      if (typeof data !== "string") throw new Error("no screenshot data");
      const path = join(outDir, name);
      writeFileSync(path, Buffer.from(data, "base64"));
      process.stdout.write("wrote " + path + "\n");
    };

    if (phone) {
      // The Compact layout: an app full screen, home (Start), then each app from home. A phone
      // starts locked; the lock's own shots come later.
      await app.evaluate("window.__shell.unlock()");
      await delay(300);
      await capture("1-browser.png");
      await app.evaluate("document.querySelector('.tabs-count').click()");
      await delay(500);
      await capture("1-tabs.png");
      await app.evaluate("document.querySelector('.tabs-count').click()");
      await app.evaluate('document.querySelector(\'.toolbar .nb[aria-label="More"]\').click()');
      await delay(500);
      await capture("1-more.png");
      await app.evaluate("document.querySelector('.more-scrim').click()");
      await delay(300);
      await app.evaluate('document.querySelector(\'.toolbar .nb[aria-label="More"]\').click()');
      await delay(300);
      await app.evaluate("document.querySelector('.more-downloads').click()");
      await delay(500);
      await capture("1-downloads.png");
      await app.evaluate("document.querySelector('.tabs-count').click()");
      await delay(300);
      await app.evaluate("window.__shell.home()");
      await delay(700);
      // The hub, as the render shows it: Instagram and WhatsApp's latest notifications and the
      // unread counts their tab titles carry, fed through the same path the real backend uses.
      // The notification times are shifted back so the hub's relative time reads like the render.
      await app.evaluate(`(() => {
        const real = Date.now;
        Date.now = () => real() - 300000;
        window.__shell.siteNotification({ origin: "https://www.instagram.com", title: "Ana", body: "Novo post" });
        Date.now = real;
        window.__shell.siteTitle("https://www.instagram.com", "(1) Instagram");
        Date.now = () => real() - 120000;
        window.__shell.siteNotification({ origin: "https://web.whatsapp.com", title: "Mãe", body: "Chegou bem? Me liga quando puder" });
        Date.now = real;
        window.__shell.siteTitle("https://web.whatsapp.com", "(3) WhatsApp");
      })()`);
      await app.evaluate("window.__shell.clearNotifications()");
      await app.evaluate('window.__shell.setWeather({ temp: 27, icon: "sun", place: "Rio de Janeiro" })');
      await delay(300);
      await capture("2-home.png");
      await app.evaluate("window.__shell.notify({ app: \"files\", appName: \"Files\", title: \"report.pdf\", text: \"Downloaded\" })");
      await delay(400);
      await capture("2-notification.png");
      await app.evaluate("window.__shell.quick()");
      await delay(400);
      await capture("2-quick-notes.png");
      await app.evaluate("document.querySelector('.qs-clear')?.click()");
      await app.evaluate("window.__shell.quick()");
      await delay(300);
      await app.evaluate("document.querySelector('.menu .allapps-button').click()");
      await delay(500);
      await capture("2-allapps.png");
      await app.evaluate("window.__shell.home()");
      await delay(300);
      await app.evaluate("window.__shell.search()");
      await delay(600);
      await capture("2-search.png");
      await app.evaluate("window.__shell.back()");
      await delay(300);
      await app.evaluate("window.__shell.quick()");
      await delay(500);
      await capture("2-quick.png");
      await app.evaluate("window.__shell.quick()");
      await delay(300);
      await app.evaluate("window.__shell.open('browser')");
      await app.evaluate("window.__shell.open('files')");
      await app.evaluate("window.__shell.switcher()");
      await delay(500);
      await capture("2-switcher.png");
      await app.evaluate("window.__shell.lock()");
      await delay(400);
      await capture("2-lock.png");
      await app.evaluate("window.__shell.askPin()");
      await delay(300);
      await capture("2-lock-pin.png");
      await app.evaluate("window.__shell.unlock()");
      await app.evaluate("window.__shell.home()");
      // The keyboard: the search page's field takes focus and it comes up; its keys type for real.
      await app.evaluate("window.__shell.search()");
      await delay(400);
      await app.evaluate(`(() => { for (const ch of "carlos") { const key = [...document.querySelectorAll('#keyboard .key')].find((k) => (k.textContent || '').toLowerCase() === ch); if (!key) continue; const r = key.getBoundingClientRect(); const at = { bubbles: true, pointerId: 1, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }; key.dispatchEvent(new PointerEvent("pointerdown", at)); key.dispatchEvent(new PointerEvent("pointerup", at)); } })()`);
      await delay(500);
      process.stdout.write("typed: " + String(await app.evaluate("document.querySelector('.search-page .search-field input').value")) + "\n");
      // Every letter by touch, as a finger presses it: down at the key's middle, up 80 ms later.
      await app.evaluate("document.querySelector('.search-page .search-field input').value = ''");
      const centres = (await app.evaluate(`JSON.stringify([...document.querySelectorAll('#keyboard .key')].filter((k) => /^[a-z]$/i.test(k.textContent || '')).map((k) => { const r = k.getBoundingClientRect(); return [k.textContent, r.x + r.width / 2, r.y + r.height / 2]; }))`)) as string;
      for (const [, x, y] of JSON.parse(centres) as [string, number, number][]) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }, sessionId);
        await delay(80);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }, sessionId);
        await delay(60);
      }
      await delay(400);
      process.stdout.write("touched: " + (JSON.parse(centres) as [string][]).map((entry) => entry[0]).join("") + " typed: " + String(await app.evaluate("document.querySelector('.search-page .search-field input').value")) + "\n");
      // The margin left of a, and the gap between s and d: each goes to the nearest key.
      await app.evaluate("document.querySelector('.search-page .search-field input').value = ''");
      const spots = (await app.evaluate(`(() => { const k = (c) => [...document.querySelectorAll('#keyboard .key')].find((e) => e.textContent === c).getBoundingClientRect(); const a = k('a'), s = k('s'), d = k('d'); return JSON.stringify([[6, a.y + a.height / 2], [(s.right + d.left) / 2 - 0.5, s.y + s.height / 2]]); })()`)) as string;
      for (const [x, y] of JSON.parse(spots) as [number, number][]) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }, sessionId);
        await delay(80);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }, sessionId);
        await delay(60);
      }
      await delay(400);
      process.stdout.write("margin and gap typed: " + String(await app.evaluate("document.querySelector('.search-page .search-field input').value")) + "\n");
      // A finger held on a key: its preview above it.
      const held = (await app.evaluate(`JSON.stringify((() => { const r = [...document.querySelectorAll('#keyboard .key')].find((e) => e.textContent === 'g').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })())`)) as string;
      const [hx, hy] = JSON.parse(held) as [number, number];
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: hx, y: hy }] }, sessionId);
      await delay(150);
      await capture("2-keyboard-press.png");
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }, sessionId);
      await delay(200);
      await capture("2-keyboard.png");
      await app.evaluate("window.__shell.back()");
      await delay(300);
      await app.evaluate("window.__shell.open('messages')");
      await delay(800);
      await capture("5-messages.png");
      await app.evaluate("window.__shell.home()");
      await app.evaluate("window.__shell.open('tasks')");
      await waitFor(async () => ((await app.evaluate("document.querySelectorAll('.tasks-trow').length")) as number) > 0, 10000);
      await capture("6-tasks-today.png");
      await app.evaluate("(() => { const b = [...document.querySelectorAll('.tasks-pivot')].find((n) => n.textContent === 'projects'); if (b) b.click(); })()");
      await delay(400);
      await capture("6-tasks-projects.png");
      await app.evaluate("document.querySelector('.tasks-prow').click()");
      await delay(400);
      await capture("6-tasks-project.png");
      await app.evaluate("window.__shell.back()");
      await delay(300);
      await app.evaluate("(() => { const b = [...document.querySelectorAll('.tasks-pivot')].find((n) => n.textContent === 'duties'); if (b) b.click(); })()");
      await delay(400);
      await capture("6-tasks-duties.png");
      await app.evaluate("window.__shell.home()");
      // The Camera: the test pattern in the viewfinder; a press on the shutter names a photo
      // (nothing is written) and shows the last photo and the note.
      await app.evaluate("window.__shell.open('camera')");
      await delay(1800);
      await capture("6-camera.png");
      await app.evaluate("document.querySelector('.camera-app .shutter')?.click()");
      await delay(900);
      await capture("6-camera-shot.png");
      await app.evaluate("window.__shell.home()");
      // Photos: the grid by day, one photo in the viewer, and Delete asking first.
      await app.evaluate("window.__shell.open('photos')");
      await waitFor(async () => ((await app.evaluate("document.querySelectorAll('.photos-cell').length")) as number) > 0, 10000);
      await delay(900);
      await capture("7-photos.png");
      await app.evaluate("document.querySelector('.photos-cell')?.click()");
      await delay(900);
      await capture("7-photo-viewer.png");
      await app.evaluate("document.querySelector('.pv-cmd[data-act=\"delete\"]')?.click()");
      await waitFor(async () => (await app.evaluate("(() => { const sheet = document.querySelector('.pv-sheet'); return sheet !== null && sheet.hidden === false; })()")) === true, 5000);
      await delay(400);
      await capture("7-photo-delete.png");
      await app.evaluate("window.__shell.home()");
      // The Phone: recents, the keypad with a number typed, people, a person, then an incoming call
      // and the same call answered (the call screen covers whatever was behind it).
      await app.evaluate("window.__shell.open('phone')");
      await waitFor(async () => ((await app.evaluate("document.querySelectorAll('.phone-callrow').length")) as number) >= 5, 10000);
      await delay(500);
      await capture("8-phone-recents.png");
      await app.evaluate("(() => { const b = [...document.querySelectorAll('.phone-pivot')].find((node) => node.textContent === 'keypad'); if (b) b.click(); })()");
      await delay(300);
      await app.evaluate(`(() => { for (const digit of "2155500") { const key = document.querySelector('.phone-key[data-key="' + digit + '"]'); if (key) key.click(); } })()`);
      await delay(400);
      await capture("8-phone-keypad.png");
      await app.evaluate("(() => { const b = [...document.querySelectorAll('.phone-pivot')].find((node) => node.textContent === 'people'); if (b) b.click(); })()");
      await delay(400);
      await capture("8-phone-people.png");
      await app.evaluate("document.querySelector('.phone-person')?.click()");
      await delay(400);
      await capture("8-contact.png");
      await app.evaluate("window.__shell.home()");
      await delay(300);
      app.emit("call", { id: "call-in", number: "+55 21 5550-0142", name: "Ana Souza", direction: "in", state: "ringing", startedAt: Date.now(), answeredAt: 0 });
      await delay(600);
      await capture("8-incoming.png");
      const liveCall = { id: "call-in", number: "+55 21 5550-0142", name: "Ana Souza", direction: "in" as const, state: "active" as const, startedAt: Date.now() - 300000, answeredAt: Date.now() - 251000 };
      app.emit("call", liveCall);
      await delay(600);
      await capture("8-incall.png");
      app.emit("call", { ...liveCall, state: "ended" });
      await delay(1800);
      await app.evaluate("window.__shell.home()");
      await app.evaluate("window.__shell.open('files')");
      await waitFor(async () => ((await app.evaluate("document.querySelectorAll('.rows .row').length")) as number) >= 10, 10000);
      await capture("3-files.png");
      await app.evaluate("window.__shell.home()");
      await app.evaluate("window.__shell.open('settings')");
      await delay(500);
      await capture("4-settings.png");
      // Display: the phone's Screen off after and Lock rows, and the sheet one of them opens.
      await app.evaluate("window.__settings.show('display')");
      await waitFor(async () => (await app.evaluate("(() => [...document.querySelectorAll('.settings-row')].some((row) => (row.textContent || '').includes('Screen off after')))()")) === true, 10000);
      await delay(400);
      await capture("4-settings-display.png");
      await app.evaluate("(() => { const row = [...document.querySelectorAll('.settings-row')].find((node) => (node.textContent || '').includes('Screen off after')); if (row) row.click(); })()");
      await delay(400);
      await capture("4-settings-display-sheet.png");
      return;
    }

    await capture("1-desktop.png");

    app.emit("tick", uptime());
    await app.evaluate("window.__shell.minimize('browser')");
    await app.evaluate("window.__shell.toggleStart()");
    await delay(700);
    await capture("2-start.png");

    await app.evaluate("window.__shell.toggleStart()");
    await app.evaluate("window.__shell.open('files')");
    await waitFor(async () => ((await app.evaluate("document.querySelectorAll('.rows .row').length")) as number) >= 10, 10000);
    await capture("3-files.png");

    await app.evaluate("window.__shell.minimize('files')");
    await app.evaluate("window.__shell.open('tasks')");
    await waitFor(async () => ((await app.evaluate("document.querySelectorAll('.tasks-trow').length")) as number) > 0, 10000);
    await capture("6-tasks.png");

    await app.evaluate("window.__shell.minimize('browser')");
    await app.evaluate("window.__shell.minimize('tasks')");
    await app.evaluate("window.__shell.open('settings')");
    for (const page of ["network", "display", "privacy", "updates", "about"]) {
      await app.evaluate("window.__settings.show(" + JSON.stringify(page) + ")");
      await waitFor(async () => {
        const title = await app.evaluate("(() => { const h = document.querySelector('.settings-main h1'); return h ? h.textContent : ''; })()");
        return title === page;
      }, 5000);
      await delay(500);
      await capture("settings-" + page + ".png");
    }

    await app.evaluate("window.__shell.open('files')");
    await delay(200);
    await app.evaluate("window.__settings.show('about')");
    await delay(400);
    await capture("5-two-windows.png");
  } finally {
    app.quit();
    await delay(1200);
    if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
    server.close();
    rmSync(root, { recursive: true, force: true });
  }
};

main().catch((error: unknown) => {
  process.stderr.write("shot: " + (error instanceof Error ? error.stack ?? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
