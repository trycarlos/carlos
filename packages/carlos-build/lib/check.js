/**
 * @file One app folder checked against carlOS's app rules, one OK or problem line each, writing
 * nothing; an app's record, api level, uses, needs, bundle and locales, with the optional sleep and
 * size checks.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { appOf, CatalogueError, layoutsOf, relativeOf, textOf, validateLight } from "./catalogue.js";

const JS_BUDGET = 600 * 1024;
/** The most a companion page's script may weigh: it is parsed at every start, but never by the window. */
const PAGE_BUDGET = 1024 * 1024;
const BUNDLE_KINDS = new Set(["light", "lockscreen", "home", "keyboard"]);

const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const isPlainObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const isDirectory = (path) => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};
const isFile = (path) => {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
};

const pyStr = (value) => {
  if (value === null || value === undefined) return "None";
  if (value === true) return "True";
  if (value === false) return "False";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return "[" + value.map(pyRepr).join(", ") + "]";
  if (typeof value === "object") {
    return "{" + Object.entries(value).map(([key, item]) => `${pyRepr(key)}: ${pyRepr(item)}`).join(", ") + "}";
  }
  return String(value);
};

const pyRepr = (value) => {
  if (typeof value === "string") {
    const quote = value.includes("'") && !value.includes('"') ? '"' : "'";
    const escaped = value
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/\r/g, "\\r")
      .replace(/\t/g, "\\t");
    const body = quote === "'" ? escaped.replace(/'/g, "\\'") : escaped;
    return quote + body + quote;
  }
  return pyStr(value);
};

const captured = (run) => {
  try {
    return run();
  } catch (error) {
    if (error instanceof CatalogueError) return error.message.trim() || "invalid";
    throw error;
  }
};

const scriptPath = (name, folder, scriptsDir) => {
  const candidates = [];
  if (scriptsDir !== undefined) candidates.push(join(scriptsDir, name));
  candidates.push(join(folder, "..", name));
  candidates.push(join(process.cwd(), "apps", name));
  return candidates.find((candidate) => existsSync(candidate)) ?? candidates[0];
};

const linesOf = (text) =>
  String(text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

/**
 * Check one app folder and return its exit code (1 when any check failed, else 0).
 * @param {string} folderArg
 * @param {{ wantsSleep?: boolean, wantsSizes?: boolean, scriptsDir?: string, data: ReturnType<import("./api-data.js").loadApiData>, stdout?: { write(text: string): unknown }, stderr?: { write(text: string): unknown } }} options
 * @returns {number}
 */
export const checkApp = (folderArg, options) => {
  const data = options.data;
  const out = options.stdout ?? process.stdout;
  let failures = 0;
  const line = (text) => out.write(text + "\n");
  const report = (ok, text) => {
    if (!ok) failures += 1;
    line((ok ? "OK  " : "FAIL") + " " + text);
  };

  const folder = resolve(folderArg);
  const manifest = join(folder, "app.json");
  let raw;
  try {
    raw = JSON.parse(readFileSync(manifest, "utf8"));
  } catch {
    line("FAIL record: app.json");
    return 1;
  }
  const item = isPlainObject(raw) ? raw : {};

  let record = captured(() => appOf(raw, manifest, false, data));
  if (record === null || typeof record === "string") {
    report(false, "record: " + String(record));
    record = null;
  } else {
    report(true, "record");
  }

  const kind = textOf(item.kind);
  const appId = textOf(item.id);
  const api = hasOwn(item, "api") ? item.api : 1;
  if (BUNDLE_KINDS.has(kind)) {
    const ok =
      typeof api === "number" &&
      Number.isInteger(api) &&
      data.API_FLOOR <= api &&
      api <= data.API_LEVEL;
    report(ok, ok ? `api ${String(api)}` : `api ${pyRepr(api)} must be ${data.API_FLOOR} to ${data.API_LEVEL}`);
  } else {
    report(true, "api none (" + kind + ")");
  }

  const system = item.system === true && data.systemApps.has(appId);
  const uses = Array.isArray(item.uses) ? item.uses : [];
  const useProblems = [];
  for (const use of uses) {
    if (typeof use !== "string" || !data.knownUses.has(use)) {
      useProblems.push(`uses ${pyStr(use)}`);
    } else if (data.privileged.has(use) && !system) {
      useProblems.push(`uses ${use} (only a system app may)`);
    }
  }
  report(
    useProblems.length === 0,
    "uses (" + (useProblems.length > 0 ? useProblems.join(", ") : uses.length > 0 ? uses.join(", ") : "none") + ")",
  );

  const needs = hasOwn(item, "needs") ? item.needs : null;
  if (needs === null || needs === undefined) {
    report(true, "needs (none)");
  } else {
    const listed = Array.isArray(needs) ? needs : [needs];
    const needProblems = [];
    for (const need of listed) {
      if (typeof need !== "string" || !data.needs.has(need)) needProblems.push(`needs ${pyStr(need)}`);
    }
    const shown = listed.filter((need) => typeof need === "string");
    report(
      needProblems.length === 0,
      "needs (" +
        (needProblems.length > 0 ? needProblems.join(", ") : shown.length > 0 ? shown.join(", ") : "none") +
        ")",
    );
  }

  const entry = relativeOf(item.entry);
  if (BUNDLE_KINDS.has(kind)) {
    const version = Array.from(textOf(item.version)).slice(0, 40).join("");
    const minimal = { id: appId, version, entry };
    const checked = captured(() => validateLight(minimal, manifest, false));
    if (checked === null || typeof checked === "string") {
      report(false, "bundle: " + String(checked));
    } else {
      const listed = checked.listed;
      // A companion page's script never loads in the app's own window, so it has a budget of its own.
      const page = typeof item.page === "object" && item.page !== null ? textOf(item.page.script) : "";
      const size = listed
        .filter((file) => file.path !== page && (file.path.endsWith(".js") || file.path.endsWith(".mjs")))
        .reduce((sum, file) => sum + file.size, 0);
      report(
        size <= JS_BUDGET,
        `bundle: ${Math.floor(size / 1024)} KB JS (budget ${Math.floor(JS_BUDGET / 1024)} KB), files.json matches`,
      );
      if (page.length > 0) {
        const script = listed.filter((file) => file.path === page).reduce((sum, file) => sum + file.size, 0);
        report(
          script > 0 && script <= PAGE_BUDGET,
          `page: ${page}, ${Math.floor(script / 1024)} KB JS (budget ${Math.floor(PAGE_BUDGET / 1024)} KB)`,
        );
      }
    }
  }

  if (kind === "light") {
    const locales = join(folder, "src", "locales");
    if (!isDirectory(locales)) {
      report(true, "locales (none)");
    } else {
      const missing = ["en", "pt"].filter(
        (lang) =>
          !(
            isDirectory(join(locales, lang)) ||
            isFile(join(locales, lang + ".js")) ||
            isFile(join(locales, lang + ".ts"))
          ),
      );
      if (missing.length > 0) line("WARN locales missing " + missing.join(", "));
      else line("OK  locales en, pt");
    }
  }

  if (options.wantsSleep && BUNDLE_KINDS.has(kind)) {
    const bundle = join(folder, entry || "bundle/");
    if (!isDirectory(bundle)) {
      report(false, "sleep: no bundle at " + relative(folder, bundle).split("\\").join("/"));
    } else {
      const script = scriptPath("check-sleep.mjs", folder, options.scriptsDir);
      const args = [script, bundle];
      const steps = join(folder, "check", "sleep.json");
      if (isFile(steps)) args.push("--steps", steps);
      const result = spawnSync("node", args, { encoding: "utf8", timeout: 180000, maxBuffer: 16 * 1024 * 1024 });
      if (result.error !== undefined) {
        report(false, "sleep: " + result.error.message);
      } else if (result.status === 0) {
        report(true, "sleep: comes back as it was");
      } else {
        let lines = linesOf(result.stdout);
        if (lines.length === 0) lines = linesOf(result.stderr);
        const summary = lines.length > 0 ? lines.slice(0, 3).join("; ") : "check-sleep exited " + String(result.status ?? 1);
        report(false, "sleep: " + summary);
      }
    }
  }

  if (options.wantsSizes && BUNDLE_KINDS.has(kind)) {
    const bundle = join(folder, entry || "bundle/");
    if (!isDirectory(bundle)) {
      report(false, "sizes: no bundle at " + relative(folder, bundle).split("\\").join("/"));
    } else {
      const script = scriptPath("check-sizes.mjs", folder, options.scriptsDir);
      const args = [script, bundle];
      const phoneOnly = !layoutsOf(item.layouts).includes("desktop");
      if (phoneOnly) args.push("--phone-only");
      const result = spawnSync("node", args, { encoding: "utf8", timeout: 180000, maxBuffer: 16 * 1024 * 1024 });
      if (result.error !== undefined) {
        report(false, "sizes: " + result.error.message);
      } else {
        let lines = linesOf(result.stdout);
        for (const childLine of lines) line(childLine);
        if (result.status === 0) {
          report(true, "sizes: fits every window");
        } else {
          if (lines.length === 0) lines = linesOf(result.stderr);
          const summary = lines.length > 0 ? lines.slice(0, 3).join("; ") : "check-sizes exited " + String(result.status ?? 1);
          report(false, "sizes: " + summary);
        }
      }
    }
  }

  return failures > 0 ? 1 : 0;
};
