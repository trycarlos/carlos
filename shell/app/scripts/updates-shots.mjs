/**
 * @file Settings › Updates screenshots: opens the app on the demo backend at a phone's size, feeds
 * the page each update state through the worker (as test/settings-updates.browser.test.js does),
 * and writes one PNG per state to /tmp/updates-shots.
 *
 * Run from shell/app: node scripts/updates-shots.mjs
 */
import { mkdir, rm } from "node:fs/promises";
import { chromium } from "playwright";
import { serve } from "@lightstart/light/test/serve.js";

const out = "/tmp/updates-shots";
const root = process.cwd();

const driver = String.raw`
import { openPage } from "@lightstart/app/web/test";
import { worker } from "@lightstart/app/web/worker";
import manifest from "/.light/app.js";
import { demoStores } from "/test/fixtures/demo-worker.js";
import updates from "/src/controllers/updates.js";
import preferences from "/src/controllers/preferences.js";
import language from "/src/controllers/language.js";
import settings from "/src/controllers/settings.js";
import windows from "/src/controllers/windows.js";

const base = {
  current: "0.3.1",
  available: "",
  state: "idle",
  message: "",
  checked: 0,
  server: "",
  channel: "stable",
  changes: [],
  previous: "0.3.0",
};
let state = { ...base };
let notes = "";
const original = worker.request.bind(worker);

worker.request = (name, payload) => {
  if (name === "updates") return Promise.resolve({ ...state });
  if (name === "updateNotes") return Promise.resolve(notes);
  if (name === "checkUpdates") {
    state = { ...state, state: "checking", message: "" };
    return Promise.resolve({ ...state });
  }
  if (name === "installUpdate") {
    state = { ...state, state: "installing", message: "" };
    return Promise.resolve({ ...state });
  }
  if (name === "setUpdateChannel") {
    state = { ...state, channel: payload === "testing" ? "testing" : "stable" };
    return Promise.resolve({ ...state });
  }
  if (name === "restart") {
    state = { ...state, current: state.available.length > 0 ? state.available : state.current, available: "", state: "idle" };
    return Promise.resolve(true);
  }
  return original(name, payload);
};

const page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
await preferences.save({ onboarded: true });
windows.open("settings");
await page.find("carlos-app-settings");
settings.setPage("updates");
await page.find("carlos-settings-updates");

window.__shots = {
  async set(shot) {
    state = { ...base, ...shot.state };
    notes = shot.notes === undefined ? "" : shot.notes;
    await language.set(shot.lang === undefined ? "en" : shot.lang);
    await updates.info.refresh();
    if (state.available.length > 0) {
      updates.notesFor = "";
      await updates.ensureNotes(state.available);
    }
    await page.settle();
  },
};
window.shotsReady = true;
`;

const render = (options) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Updates screenshots</title>
  <script type="importmap">${JSON.stringify({ imports: options.importmap })}</script>
  <link rel="stylesheet" href="/src/styles.css" />
  <style>html, body { margin: 0; background: var(--canvas-background, #14161c); }</style>
</head>
<body>
  <script type="module">${driver}</script>
</body>
</html>`;

const systems = [
  "musl",
  "linux-postmarketos-qcom-sdm845",
  "glibc",
  "busybox",
  "openrc",
  "chromium",
  "mesa",
  "pipewire",
  "networkmanager",
  "bluez",
  "font-noto",
  "carlOS-flashlight",
];
const packages = [
  { name: "carlos", from: "0.3.1-r0", to: "0.3.2-r0" },
  { name: "carlos-ui", from: "0.3.1-r2", to: "0.3.2-r0" },
  ...systems.map((name) => ({ name, from: "1.0-r0", to: "1.0-r1" })),
];
const carlosOnly = packages.slice(0, 2);
const now = Date.now();

const notesEn = "# carlOS 0.3.2\n\n## Faster\n\nA faster shell and a calmer home.\n\n- The lock screen shows the weather sooner.\n- Updates install in the background.\n- The keyboard keeps up.\n";
const notesPt = "# carlOS 0.3.2\n\n## Mais rápido\n\nUm shell mais rápido e um início mais calmo.\n\n- A tela de bloqueio mostra o clima mais cedo.\n- As atualizações instalam em segundo plano.\n- O teclado acompanha.\n";

/** @type {{ name: string, state: object, notes?: string, lang?: string, expect: string, noteText?: string }[]} */
const shots = [
  { name: "up-to-date", state: { checked: now - 5 * 60 * 1000 }, expect: "Up to date · checked 5 minutes ago" },
  { name: "available", state: { available: "0.3.2-r0", changes: packages, checked: now }, notes: notesEn, expect: "carlOS 0.3.2 is available", noteText: "A faster shell" },
  { name: "available-carlos-only", state: { available: "0.3.2-r0", changes: carlosOnly, checked: now }, notes: notesEn, expect: "carlOS 0.3.2 is available", noteText: "A faster shell" },
  { name: "installing", state: { available: "0.3.2-r0", state: "installing", changes: packages, checked: now }, notes: notesEn, expect: "Installing carlOS 0.3.2" },
  { name: "installed", state: { available: "0.3.2-r0", state: "installed", changes: packages, checked: now }, notes: notesEn, expect: "carlOS 0.3.2 is ready" },
  { name: "error", state: { state: "error", message: "The update server could not be reached.", checked: now }, expect: "Couldn't check for updates" },
  { name: "pt-available", state: { available: "0.3.2-r0", changes: packages, checked: now }, notes: notesPt, lang: "pt", expect: "carlOS 0.3.2 disponível", noteText: "Um shell mais rápido" },
];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const { server, url } = await serve(root, 0, render);
const browser = await chromium.launch({ headless: true, args: ["--force-color-profile=srgb", "--font-render-hinting=none"] });
try {
  const context = await browser.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on("pageerror", (error) => process.stderr.write("page error: " + error.message + "\n"));
  await page.goto(url + "/__light/runner", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.shotsReady === true, null, { timeout: 30000 });
  await page.waitForFunction(() => {
    const boot = document.querySelector("#boot");
    return boot === null || getComputedStyle(boot).display === "none";
  }, null, { timeout: 15000 });
  await page.evaluate(() => window.__shell.unlock());
  await page.waitForTimeout(500);
  for (const shot of shots) {
    await page.evaluate((given) => window.__shots.set(given), shot);
    try {
      await page.waitForFunction((text) => document.querySelector("carlos-settings-updates")?.textContent?.includes(text) === true, shot.expect, { timeout: 10000 });
    } catch (error) {
      process.stderr.write(shot.name + " never showed " + shot.expect + "\n" + (await page.evaluate(() => document.querySelector("carlos-settings-updates")?.textContent ?? "")) + "\n");
      throw error;
    }
    if (shot.noteText !== undefined)
      await page.waitForFunction((text) => document.body.textContent?.includes(text) === true, shot.noteText, { timeout: 10000 });
    await page.evaluate(() => window.__shell.clearNotifications());
    await page.waitForTimeout(500);
    const path = out + "/" + shot.name + ".png";
    await page.screenshot({ path, animations: "disabled", caret: "hide" });
    process.stdout.write("wrote " + path + "\n");
  }
  await context.close();
} finally {
  await browser.close();
  server.close();
}
