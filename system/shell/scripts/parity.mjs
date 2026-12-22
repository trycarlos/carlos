/**
 * @file Screenshot-parity checks for the shell page: capture the same surfaces from two runs and
 * compare them pixel by pixel. Plain Node, with Playwright as its only dependency.
 *
 * `node scripts/parity.mjs capture <outDir> [--only <name-substring>] [--url <page-url>]`
 * `node scripts/parity.mjs compare <baselineDir> <currentDir> [--threshold 0.001]`
 */
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { PAGES } from "../src/lib/settings.js";

const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const SIZES = [
  { name: "phone", width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: "desktop", width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
];

const THEMES = ["cobalt", "day"];

const START_TIME = new Date("2026-12-04T10:30:00");
const CAPTURE_TIME = new Date("2026-12-04T10:30:30");
const SETTLE_MS = 600;
const RUN_FOR_MS = 150;
const SURFACE_TIMEOUT_MS = 15000;
const CHANNEL_TOLERANCE = 8;
const STABLE_TRIES = 8;

const WEATHER = { temp: 21, icon: "sun", place: "Rio de Janeiro", code: 0 };

/**
 * @typedef {{ name: string, width: number, height: number, deviceScaleFactor: number, isMobile: boolean, hasTouch: boolean }} Size
 * @typedef {{ name: string, file: string, size: string, theme: string }} Captured
 * @typedef {{ name: string, reason: string }} Skipped
 * @typedef {{ generated: string, url: string, surfaces: Captured[], skipped: Skipped[] }} ParityIndex
 * @typedef {{ name: string, differing: number, total: number, fraction: number, status: string }} Comparison
 */

/**
 * @param {string[]} argv
 * @returns {{ positionals: string[], flags: Map<string, string> }}
 */
const parseArgs = (argv) => {
  const positionals = [];
  const flags = new Map();
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg.startsWith("--")) {
      const name = arg.slice(2);
      const next = argv[index + 1];
      if (next !== undefined && !next.startsWith("--")) {
        flags.set(name, next);
        index += 1;
      } else flags.set(name, "true");
    } else positionals.push(arg);
  }
  return { positionals, flags };
};

/** @param {number} ms @returns {Promise<void>} */
const delay = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * @template T
 * @param {Promise<T>} promise
 * @param {number} ms
 * @param {string} label
 * @returns {Promise<T>}
 */
const withTimeout = (promise, ms, label) => {
  /** @type {ReturnType<typeof setTimeout> | null} */
  let timer = null;
  const timeout = new Promise((_, fail) => {
    timer = setTimeout(() => fail(new Error(label + " timed out after " + String(ms) + " ms")), ms);
  });
  return /** @type {Promise<T>} */ (Promise.race([promise, timeout])).finally(() => {
    if (timer !== null) clearTimeout(timer);
  });
};

/** @returns {Promise<number>} */
const freePort = () => new Promise((done, fail) => {
  const server = createServer();
  server.once("error", fail);
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    const port = typeof address === "object" && address !== null ? address.port : 0;
    server.close(() => done(port));
  });
});

/**
 * @param {string} url
 * @returns {Promise<boolean>}
 */
const answered = async (url) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return response.ok;
  } catch {
    return false;
  }
};

/**
 * Starts `npx light serve` on a free port and waits until the page answers.
 * @returns {Promise<{ url: string, stop: () => Promise<void> }>}
 */
const startServer = async () => {
  const port = await freePort();
  const child = spawn("npx", ["light", "serve", "--port", String(port), "--ephemeral", "--no-check"], {
    cwd: APP_ROOT,
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
  });
  /** @type {string[]} */
  const output = [];
  child.stdout?.on("data", (chunk) => output.push(String(chunk)));
  child.stderr?.on("data", (chunk) => output.push(String(chunk)));
  const url = "http://127.0.0.1:" + String(port) + "/?backend=demo&setup=skip&boot=fast";
  const stop = async () => {
    try {
      if (child.pid !== undefined && process.platform !== "win32") process.kill(-child.pid, "SIGTERM");
      else child.kill("SIGTERM");
    } catch {}
    await Promise.race([
      new Promise((done) => child.once("exit", done)),
      delay(3000).then(() => {
        try {
          if (child.pid !== undefined && process.platform !== "win32") process.kill(-child.pid, "SIGKILL");
          else child.kill("SIGKILL");
        } catch {}
      }),
    ]);
  };
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    if (await answered(url)) return { url, stop };
    if (child.exitCode !== null) break;
    await delay(250);
  }
  await stop();
  throw new Error("light serve did not answer at " + url + "\n" + output.join(""));
};

/**
 * The shell's app ids, read from the extensions that fill the apps slot (the same records
 * lib/apps.js exposes), so a new app is picked up without editing this tool.
 * @returns {Promise<string[]>}
 */
const appIds = async () => {
  const folder = join(APP_ROOT, "src", "extensions");
  const files = (await readdir(folder)).filter((file) => file.endsWith(".js")).sort();
  /** @type {string[]} */
  const ids = [];
  for (const file of files) {
    const source = await readFile(join(folder, file), "utf8");
    const match = /apps\.entry\(\{[\s\S]*?\bid:\s*"([^"]+)"/.exec(source);
    if (match !== null) ids.push(match[1]);
  }
  return ids;
};

/**
 * @param {import("playwright").Page} page
 * @param {string} theme
 * @param {string} [layout]
 * @returns {Promise<void>}
 */
const openPage = async (page, baseUrl, theme, layout) => {
  await page.clock.install({ time: START_TIME });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, (route) => route.abort());
  const variant = layout === undefined ? "" : "&layout=" + layout;
  await page.goto(baseUrl.split("?")[0] + "?backend=demo&setup=skip&boot=fast&theme=" + theme + variant, { waitUntil: "load" });
  await page.waitForFunction(() => typeof window.__shell === "object" && typeof window.__settings === "object", undefined, { timeout: 30000 });
  await page.waitForFunction(() => {
    const boot = document.querySelector("#boot");
    return boot === null || boot.hidden === true || getComputedStyle(boot).display === "none";
  }, undefined, { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.addStyleTag({
    content: [
      "* { caret-color: transparent !important; }",
      "*, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition-duration: 0s !important; transition-delay: 0s !important; }",
      "html { scroll-behavior: auto !important; }",
    ].join("\n"),
  });
  await page.waitForTimeout(SETTLE_MS);
  await page.evaluate((weather) => window.__shell.setWeather(weather), WEATHER);
  await stayAwake(page);
  await page.clock.pauseAt(CAPTURE_TIME);
  await page.clock.runFor(RUN_FOR_MS);
  await page.waitForTimeout(100);
};

/**
 * Home, and time for it to finish: on a phone the front window shrinks into its tile before the
 * windows are put away, on timers the paused clock has to run, or the next surface would be put
 * away with them.
 * @param {import("playwright").Page} page
 * @returns {Promise<void>}
 */
const goHome = async (page) => {
  await page.evaluate(() => window.__shell.home());
  await stayAwake(page);
  await page.clock.runFor(1500);
  await page.waitForTimeout(100);
};

/**
 * Runs the paused clock `ms` in steps of 100 ms with a moment of real time after each: the page's
 * models live in the demo's worker, whose answers come in real time on another thread, so they land
 * between the page's timers as they would on a running clock instead of after the whole run.
 * @param {import("playwright").Page} page
 * @param {number} ms
 * @returns {Promise<void>}
 */
const advance = async (page, ms) => {
  for (let ran = 0; ran < ms; ran += 100) {
    await page.clock.runFor(Math.min(100, ms - ran));
    await page.waitForTimeout(20);
  }
};

/**
 * Counts as the person's activity (a wheel on the document, which nothing scrolls by), so the
 * phone's idle timer (60 s on the demo) never dims the screen under a capture.
 * @param {import("playwright").Page} page
 * @returns {Promise<void>}
 */
const stayAwake = (page) => page.evaluate(() => {
  document.dispatchEvent(new WheelEvent("wheel", { bubbles: true }));
});

/**
 * Lets a surface finish: real time for async work, then a fixed amount of fake time for its timers,
 * so both runs advance the same clock the same way.
 * @param {import("playwright").Page} page
 * @returns {Promise<void>}
 */
const settle = async (page) => {
  await page.waitForTimeout(SETTLE_MS);
  await stayAwake(page);
  await advance(page, RUN_FOR_MS);
  await page.waitForTimeout(50);
};

/**
 * A screenshot taken once two in a row agree, so a surface still painting (a frame loading, a
 * picture decoding) is not caught half drawn; after `STABLE_TRIES` the last one is kept.
 * @param {import("playwright").Page} page
 * @returns {Promise<Buffer>}
 */
const stableShot = async (page) => {
  let last = await page.screenshot({ animations: "disabled", caret: "hide" });
  for (let i = 0; i < STABLE_TRIES; i++) {
    await page.waitForTimeout(250);
    const next = await page.screenshot({ animations: "disabled", caret: "hide" });
    if (next.equals(last)) return next;
    last = next;
  }
  return last;
};

/**
 * @param {import("playwright").Page} page
 * @param {string} outDir
 * @param {Size} size
 * @param {string} theme
 * @param {string} surface
 * @param {() => Promise<void>} action
 * @param {(name: string) => boolean} wanted
 * @param {Captured[]} captured
 * @param {Skipped[]} skipped
 * @returns {Promise<void>}
 */
const surface = async (page, outDir, size, theme, surface, action, wanted, captured, skipped) => {
  const name = size.name + "-" + theme + "-" + surface;
  if (!wanted(surface)) {
    skipped.push({ name, reason: "filtered out by --only" });
    return;
  }
  try {
    await withTimeout((async () => {
      await action();
      await settle(page);
      await writeFile(join(outDir, name + ".png"), await stableShot(page));
    })(), SURFACE_TIMEOUT_MS, name);
    captured.push({ name: surface, file: name + ".png", size: size.name, theme });
    console.log("captured", name);
  } catch (error) {
    console.error("skipped ", name, error instanceof Error ? error.message : String(error));
    skipped.push({ name, reason: error instanceof Error ? error.message : String(error) });
  }
};

/**
 * @param {import("playwright").Browser} browser
 * @param {string} url
 * @param {string} outDir
 * @param {Size} size
 * @param {string} theme
 * @param {string[]} apps
 * @param {(name: string) => boolean} wanted
 * @param {Captured[]} captured
 * @param {Skipped[]} skipped
 * @returns {Promise<void>}
 */
const captureVariant = async (browser, url, outDir, size, theme, apps, wanted, captured, skipped) => {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.deviceScaleFactor,
    isMobile: size.isMobile,
    hasTouch: size.hasTouch,
  });
  const page = await context.newPage();
  await openPage(page, url, theme);

  await surface(page, outDir, size, theme, "home", async () => {
    await page.evaluate(() => window.__shell.unlock());
    await goHome(page);
  }, wanted, captured, skipped);
  await page.evaluate(() => window.__shell.unlock());

  if (size.name === "desktop") {
    await surface(page, outDir, size, theme, "start", async () => {
      await page.evaluate(() => window.__shell.toggleStart());
    }, wanted, captured, skipped);
    await page.evaluate(() => window.__shell.toggleStart());
  }

  for (const id of apps)
    await surface(page, outDir, size, theme, "app-" + id, async () => {
      await goHome(page);
      await page.evaluate((app) => window.__shell.open(app), id);
    }, wanted, captured, skipped);

  await surface(page, outDir, size, theme, "search", async () => {
    await goHome(page);
    await page.evaluate(() => window.__shell.search());
  }, wanted, captured, skipped);
  await goHome(page);

  for (const entry of PAGES)
    await surface(page, outDir, size, theme, "settings-" + entry.id, async () => {
      await goHome(page);
      await page.evaluate((name) => window.__settings.show(name), entry.id);
    }, wanted, captured, skipped);

  if (size.name !== "phone")
    for (const name of ["quick", "switcher", "notification"]) skipped.push({ name: size.name + "-" + theme + "-" + name, reason: "compact-only surface" });
   else {
    await surface(page, outDir, size, theme, "quick", async () => {
      await goHome(page);
      await page.evaluate(() => window.__shell.quick());
    }, wanted, captured, skipped);
    await page.evaluate(() => window.__shell.quick());

    await surface(page, outDir, size, theme, "switcher", async () => {
      await goHome(page);
      await page.evaluate(() => window.__shell.open("browser"));
      await page.evaluate(() => window.__shell.switcher());
    }, wanted, captured, skipped);
    await goHome(page);

    await surface(page, outDir, size, theme, "keyboard", async () => {
      await goHome(page);
      await page.evaluate(() => window.__shell.keyboard());
    }, wanted, captured, skipped);
    await page.evaluate(() => window.__shell.keyboard());

    await surface(page, outDir, size, theme, "notification", async () => {
      await page.evaluate(() => window.__shell.clearNotifications());
      await page.evaluate(() => window.__shell.notify({
        app: "files",
        appName: "Files",
        title: "Parity check",
        text: "A fixed notice, so the banner has something to show.",
      }));
    }, wanted, captured, skipped);
    await page.evaluate(() => window.__shell.clearNotifications());
  }

  skipped.push({
    name: size.name + "-" + theme + "-power",
    reason: "__shell.power presses the power key; no hook opens the power sheet",
  });

  await context.close();
};

/**
 * @param {import("playwright").Browser} browser
 * @param {string} url
 * @param {string} outDir
 * @param {Size} size
 * @param {string} theme
 * @param {(name: string) => boolean} wanted
 * @param {Captured[]} captured
 * @param {Skipped[]} skipped
 * @returns {Promise<void>}
 */
const captureMetro = async (browser, url, outDir, size, theme, wanted, captured, skipped) => {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.deviceScaleFactor,
    isMobile: size.isMobile,
    hasTouch: size.hasTouch,
  });
  const page = await context.newPage();
  await openPage(page, url, theme, "metro");
  await surface(page, outDir, size, theme, "metro", async () => {
    await page.evaluate(() => window.__shell.unlock());
    await goHome(page);
  }, wanted, captured, skipped);
  await context.close();
};

/**
 * @param {string} outDir
 * @param {Map<string, string>} flags
 * @returns {Promise<void>}
 */
const capture = async (outDir, flags) => {
  const only = flags.get("only") ?? "";
  const wanted = (/** @type {string} */ name) => only.length === 0 || name.includes(only);
  const started = Date.now();
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const apps = await appIds();
  if (apps.length === 0) throw new Error("no apps found in src/extensions");
  console.log("apps:", apps.join(", "));

  const givenUrl = flags.get("url");
  const server = givenUrl === undefined ? await startServer() : null;
  const url = givenUrl ?? server?.url ?? "";
  const browser = await chromium.launch({
    headless: true,
    args: ["--force-color-profile=srgb", "--font-render-hinting=none"],
  });
  /** @type {Captured[]} */
  const captured = [];
  /** @type {Skipped[]} */
  const skipped = [];
  try {
    for (const size of SIZES)
      for (const theme of THEMES) {
        await captureVariant(browser, url, outDir, size, theme, apps, wanted, captured, skipped);
        if (size.name === "phone") {
          skipped.push({ name: size.name + "-" + theme + "-desktop-metro", reason: "metro is a phone-only layout" });
          await captureMetro(browser, url, outDir, size, theme, wanted, captured, skipped);
        }
      }

  } finally {
    await browser.close();
    await server?.stop();
  }

  /** @type {ParityIndex} */
  const index = {
    generated: new Date().toISOString(),
    url,
    surfaces: captured,
    skipped,
  };
  await writeFile(join(outDir, "index.json"), JSON.stringify(index, null, 2) + "\n");
  for (const entry of skipped) console.log("skipped ", entry.name, "-", entry.reason);
  console.log("captured", String(captured.length), "surface(s) in", String(((Date.now() - started) / 1000).toFixed(1)) + "s");
};

/**
 * @param {string} folder
 * @returns {Promise<string[]>}
 */
const pngNames = async (folder) => {
  if (!existsSync(folder)) return [];
  return (await readdir(folder)).filter((name) => name.endsWith(".png")).sort();
};

/**
 * Compares two PNGs inside the browser's canvas, and returns the diff as a PNG data URL.
 * @param {import("playwright").Page} page
 * @param {string} before a data URL
 * @param {string} after a data URL
 * @returns {Promise<{ differing: number, total: number, diff: string, error?: string }>}
 */
const compareImages = (page, before, after) => page.evaluate(async ({ before: beforeUrl, after: afterUrl, tolerance }) => {
  /** @param {string} src @returns {Promise<HTMLImageElement>} */
  const load = (src) => new Promise((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => fail(new Error("could not load an image"));
    image.src = src;
  });
  const [left, right] = await Promise.all([load(beforeUrl), load(afterUrl)]);
  if (left.width !== right.width || left.height !== right.height)
    return { differing: left.width * left.height, total: left.width * left.height, diff: "", error: "size mismatch" };

  const width = left.width;
  const height = left.height;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d", { willReadFrequently: true }));
  context.drawImage(left, 0, 0);
  const a = context.getImageData(0, 0, width, height).data;
  context.clearRect(0, 0, width, height);
  context.drawImage(right, 0, 0);
  const b = context.getImageData(0, 0, width, height).data;
  const out = context.createImageData(width, height);
  let differing = 0;
  for (let index = 0; index < a.length; index += 4) {
    const red = Math.abs(a[index] - b[index]);
    const green = Math.abs(a[index + 1] - b[index + 1]);
    const blue = Math.abs(a[index + 2] - b[index + 2]);
    const alpha = Math.abs(a[index + 3] - b[index + 3]);
    const changed = red > tolerance || green > tolerance || blue > tolerance || alpha > tolerance;
    if (changed) {
      differing += 1;
      out.data[index] = 255;
      out.data[index + 1] = 32;
      out.data[index + 2] = 32;
      out.data[index + 3] = 255;
    } else {
      out.data[index] = Math.round(a[index] * 0.35);
      out.data[index + 1] = Math.round(a[index + 1] * 0.35);
      out.data[index + 2] = Math.round(a[index + 2] * 0.35);
      out.data[index + 3] = 255;
    }
  }
  context.putImageData(out, 0, 0);
  return { differing, total: width * height, diff: canvas.toDataURL("image/png") };
}, { before, after, tolerance: CHANNEL_TOLERANCE });

/**
 * @param {string} baselineDir
 * @param {string} currentDir
 * @param {Map<string, string>} flags
 * @returns {Promise<void>}
 */
const compare = async (baselineDir, currentDir, flags) => {
  const threshold = Number(flags.get("threshold") ?? "0.001");
  if (!Number.isFinite(threshold) || threshold < 0) throw new Error("--threshold must be a non-negative number");
  const baseline = await pngNames(baselineDir);
  const current = await pngNames(currentDir);
  if (baseline.length === 0) throw new Error("no PNGs in " + baselineDir);
  const names = [...new Set([...baseline, ...current])].sort();
  const diffDir = join(currentDir, "diff");
  await mkdir(diffDir, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ["--force-color-profile=srgb"] });
  const page = await browser.newPage();
  /** @type {Comparison[]} */
  const rows = [];
  try {
    for (const file of names) {
      const beforePath = join(baselineDir, file);
      const afterPath = join(currentDir, file);
      if (!existsSync(beforePath)) {
        rows.push({ name: file, differing: 0, total: 0, fraction: 0, status: "new" });
        continue;
      }
      if (!existsSync(afterPath)) {
        rows.push({ name: file, differing: 0, total: 0, fraction: 1, status: "missing" });
        continue;
      }
      const before = "data:image/png;base64," + (await readFile(beforePath)).toString("base64");
      const after = "data:image/png;base64," + (await readFile(afterPath)).toString("base64");
      const result = await compareImages(page, before, after);
      const fraction = result.total === 0 ? 1 : result.differing / result.total;
      if (result.error !== undefined) {
        rows.push({ name: file, differing: result.differing, total: result.total, fraction: 1, status: "differs" });
        continue;
      }
      if (result.diff.length > 0) {
        const encoded = result.diff.slice(result.diff.indexOf(",") + 1);
        await writeFile(join(diffDir, file), Buffer.from(encoded, "base64"));
      }
      rows.push({ name: file, differing: result.differing, total: result.total, fraction, status: fraction > threshold ? "differs" : "same" });
    }
  } finally {
    await page.close();
    await browser.close();
  }

  const width = Math.max("name".length, ...rows.map((row) => row.name.length));
  console.log("name".padEnd(width), "differing %", "status");
  for (const row of rows) {
    const percent = row.status === "new" || row.status === "missing" ? "-" : (row.fraction * 100).toFixed(4);
    console.log(row.name.padEnd(width), percent.padStart(11), row.status);
  }
  const differing = rows.filter((row) => row.status === "differs").length;
  const missing = rows.filter((row) => row.status === "missing").length;
  const fresh = rows.filter((row) => row.status === "new").length;
  console.log(String(rows.length) + " surface(s):", String(differing) + " differs,", String(missing) + " missing,", String(fresh) + " new");
  if (differing > 0 || missing > 0) process.exitCode = 1;
};

const { positionals, flags } = parseArgs(process.argv.slice(2));
const [command, first, second] = positionals;
try {
  if (command === "capture") {
    if (first === undefined) throw new Error("usage: node scripts/parity.mjs capture <outDir> [--only <name>] [--url <url>]");
    await capture(first, flags);
  } else if (command === "compare") {
    if (first === undefined || second === undefined) throw new Error("usage: node scripts/parity.mjs compare <baselineDir> <currentDir> [--threshold 0.001]");
    await compare(first, second, flags);
  } else
    throw new Error("usage: node scripts/parity.mjs <capture|compare> ...");

} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
