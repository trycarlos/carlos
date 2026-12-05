// Prerenders a canvas's boards that carry live tags: opens each `*.dc.html`, registers the tags
// (ui-entry.js, bundled below), applies the carlOS theme Light's components read, waits for the
// render, then writes the page back with no script, its styles and icons inline. A board with no
// `@carlos/ui` or `lc-*` tag is left byte for byte unchanged.

import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { lightThemeOf, themeOf } from "../../packages/carlos-ui/theme/theme.js";
import { generateThemeVariables } from "../../../light/packages/light/theme/tokens.ts";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const uiEntry = join(here, "ui-entry.js");
const defaultIconsDir = join(root, "shell/app/icons");

const tags = Object.keys(JSON.parse(readFileSync(join(root, "packages/carlos-ui/tags.json"), "utf8")));
const tagPattern = new RegExp(`<\\s*(?:${tags.join("|")}|lc-[a-z0-9-]+)(?=[\\s/>])`, "i");

const INLINE_ICON_CSS = `
lc-icon[data-inline-icon] { -webkit-mask-image: none; mask-image: none; background: none; }
lc-icon[data-inline-icon] > svg { display: block; width: 100%; height: 100%; }
`;

/** The custom properties `applyTheme` writes for a theme, through the same functions it uses. */
export const themeCssFor = (theme = "night") => {
  const variables = generateThemeVariables(lightThemeOf(themeOf(theme)));
  return `:root {\n${Object.entries(variables).map(([name, value]) => `  ${name}: ${value};`).join("\n")}\n}`;
};

/** Every SVG in the shell's icon folder, by the name an `lc-icon` uses. */
export const loadIcons = (dir = defaultIconsDir) => {
  const icons = new Map();
  if (!existsSync(dir)) return icons;
  for (const file of readdirSync(dir)) {
    if (file.endsWith(".svg")) icons.set(file.slice(0, -4), readFileSync(join(dir, file), "utf8"));
  }
  return icons;
};

const normalizeEsbuild = (module) => (typeof module.build === "function" ? module : module.default);

const loadEsbuild = async () => {
  try {
    return normalizeEsbuild(await import("esbuild"));
  } catch {
    const fallback = resolve(root, "../light/packages/build/node_modules/esbuild/lib/main.js");
    return normalizeEsbuild(await import(pathToFileURL(fallback).href));
  }
};

const loadPlaywright = async () => {
  const candidates = [
    new URL("../../../light/node_modules/playwright/index.mjs", import.meta.url).href,
    new URL("./node_modules/playwright/index.mjs", import.meta.url).href,
  ];
  for (const candidate of candidates) {
    try {
      return await import(candidate);
    } catch {
      // The next checkout.
    }
  }
  throw new Error("prerender: Playwright not found beside this repository");
};

let bundleCache = null;

/** The @carlos/ui tag table, as imports of each tag's module and stylesheet from tags.json. */
const carlosTagsPlugin = () => ({
  name: "carlos-tags",
  setup(build) {
    build.onResolve({ filter: /^carlos-tag-table$/ }, () => ({ path: "carlos-tag-table", namespace: "carlos-tags" }));
    build.onLoad({ filter: /.*/, namespace: "carlos-tags" }, () => {
      const table = JSON.parse(readFileSync(join(root, "packages/carlos-ui/tags.json"), "utf8"));
      const lines = [];
      const entries = [];
      Object.entries(table).forEach(([tag, entry], index) => {
        const at = `../../packages/carlos-ui/${entry.module}`;
        lines.push(`import tag${index} from ${JSON.stringify(at)};`);
        if (entry.style) lines.push(`import ${JSON.stringify(`../../packages/carlos-ui/${entry.style}`)};`);
        entries.push(`[${JSON.stringify(tag)}, tag${index}]`);
      });
      lines.push(`export const carlosTags = [${entries.join(", ")}];`);
      return { contents: lines.join("\n"), loader: "js", resolveDir: here };
    });
  },
});

/** Bundle ui-entry.js into one script and one stylesheet, in a temporary folder. */
export const loadBundle = async ({ force = false } = {}) => {
  if (bundleCache !== null && !force) return bundleCache;
  const esbuild = await loadEsbuild();
  const outdir = mkdtempSync(join(tmpdir(), "carlos-prerender-"));
  const result = await esbuild.build({
    absWorkingDir: root,
    entryPoints: [uiEntry],
    outdir,
    bundle: true,
    format: "iife",
    platform: "browser",
    target: "es2022",
    write: false,
    logLevel: "silent",
    nodePaths: [join(root, "shell/app/node_modules"), join(root, "../light/node_modules"), join(root, "node_modules")],
    plugins: [carlosTagsPlugin()],
  });
  let js = "";
  let css = "";
  for (const file of result.outputFiles ?? []) {
    if (file.path.endsWith(".css")) css += file.text;
    else if (file.path.endsWith(".js")) js += file.text;
  }
  // The shell's generated icon masks (from shell/app/icons) dress the names lc-icon draws as a
  // mask rather than the SVG the prerender inlines.
  const masks = join(root, "shell/app/.light/icons.css");
  if (existsSync(masks)) css += "\n" + readFileSync(masks, "utf8");
  bundleCache = { js, css };
  return bundleCache;
};

/**
 * Load the board, inject the bundle and theme, wait for every tag to define and render, then
 * inline the icons the shell has. `page` has already been navigated to the board.
 */
export const preparePage = async (page, { theme = "night", bundle, icons } = {}) => {
  const built = bundle ?? (await loadBundle());
  const iconMap = icons ?? loadIcons();
  await page.addStyleTag({ content: `${built.css}\n${themeCssFor(theme)}\n${INLINE_ICON_CSS}` });
  await page.addScriptTag({ content: built.js });
  // A prop that is an object or an array cannot be written as an attribute. A board gives it as
  // JSON in `data-props`; set the property on the (now defined) element, then drop the attribute.
  await page.evaluate(() => {
    for (const el of document.querySelectorAll("[data-props]")) {
      let value;
      try {
        value = JSON.parse(el.getAttribute("data-props") ?? "null");
      } catch {
        continue;
      }
      if (value === null || typeof value !== "object") continue;
      for (const [name, prop] of Object.entries(value)) {
        try {
          el[name] = prop;
        } catch {
          // The element has no such property: leave it alone.
        }
      }
      el.removeAttribute("data-props");
    }
  });
  await page.evaluate(async () => {
    const present = [...new Set([...document.querySelectorAll("*")].map((el) => el.localName).filter((name) => name.includes("-")))];
    // A tag the bundle does not register must not hold the build forever; the bundle registers
    // synchronously, so a defined tag's promise is already resolved here.
    const settled = (name) => Promise.race([
      customElements.whenDefined(name).catch(() => undefined),
      new Promise((done) => setTimeout(done, 1000)),
    ]);
    await Promise.all(present.map(settled));
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  await page.evaluate((entries) => {
    for (const el of document.querySelectorAll("lc-icon[name]")) {
      const svg = entries[el.getAttribute("name") ?? ""];
      if (!svg) continue;
      el.innerHTML = svg;
      el.setAttribute("data-inline-icon", "");
    }
  }, Object.fromEntries(iconMap));
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
};

/** Serialize the rendered page: no script, adopted and linked styles kept as one style. */
export const serializePage = async (page) =>
  page.evaluate(() => {
    for (const script of document.querySelectorAll("script")) script.remove();
    // A property the component set (a switch's checked, a slider's value) is not an attribute;
    // the static page has no script to set it again, so write it down.
    for (const input of document.querySelectorAll("input")) {
      if (input.type === "checkbox" || input.type === "radio") input.toggleAttribute("checked", input.checked);
      else if (input.type !== "file") input.setAttribute("value", input.value);
    }
    for (const option of document.querySelectorAll("option")) option.toggleAttribute("selected", option.selected);
    for (const textarea of document.querySelectorAll("textarea")) textarea.textContent = textarea.value;
    const styles = [];
    for (const sheet of document.adoptedStyleSheets ?? []) {
      try {
        styles.push([...sheet.cssRules].map((rule) => rule.cssText).join("\n"));
      } catch {
        // A sheet from elsewhere: not ours to inline.
      }
    }
    for (const link of [...document.querySelectorAll('link[rel~="stylesheet"]')]) {
      try {
        const sheet = link.sheet;
        if (sheet === null) continue;
        styles.push([...sheet.cssRules].map((rule) => rule.cssText).join("\n"));
        link.remove();
      } catch {
        // A cross-origin sheet: leave it.
      }
    }
    if (styles.length > 0) {
      const style = document.createElement("style");
      style.setAttribute("data-prerendered", "");
      style.textContent = styles.join("\n");
      document.head.appendChild(style);
    }
    return "<!doctype html>\n" + document.documentElement.outerHTML;
  });

/** Navigate to one board file, render it, and return its static HTML. */
export const prerenderBoard = async (page, file, options = {}) => {
  await page.goto(pathToFileURL(file).href, { waitUntil: "load" });
  const size = await page.evaluate(() => ({ w: Number(document.body?.dataset.w), h: Number(document.body?.dataset.h) }));
  if (size.w && size.h) await page.setViewportSize({ width: size.w, height: size.h });
  await preparePage(page, options);
  return serializePage(page);
};

/**
 * Prerender every tagged `*.dc.html` in `dir` in place. `theme` is an id or `(file) => id`.
 * Returns the files it wrote; none when no board carries a tag.
 */
export const prerenderBoards = async (dir, { theme = "night", icons, iconsDir, bundle } = {}) => {
  const files = readdirSync(dir).filter((file) => file.endsWith(".dc.html"));
  const tagged = files.filter((file) => tagPattern.test(readFileSync(join(dir, file), "utf8")));
  if (tagged.length === 0) return [];
  const { chromium } = await loadPlaywright();
  const built = bundle ?? (await loadBundle());
  const iconMap = icons ?? loadIcons(iconsDir);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1200 }, deviceScaleFactor: 1 });
  try {
    for (const file of tagged) {
      const id = typeof theme === "function" ? theme(file) : theme;
      const html = await prerenderBoard(page, join(dir, file), { theme: id, bundle: built, icons: iconMap });
      writeFileSync(join(dir, file), html);
    }
    return tagged;
  } finally {
    await browser.close();
  }
};
