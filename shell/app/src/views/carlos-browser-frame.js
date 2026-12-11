/** @file One tab's frame: its controlled frame or iframe, or the page of a site that refuses to be framed. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { element, html, nothing } from "@lightstart/light/html";
import browser from "../controllers/browser.js";
import windows from "../controllers/windows.js";
import { hasControlledFrame, noMenuScripts } from "../attach/frame.js";
import { attachFrameAccess } from "../attach/frame-access.js";
import { accessScripts, fieldScripts, linkScript } from "../lib/frame.js";
import { pullScripts } from "../lib/pull-script.js";
import { hostOf } from "../lib/browser.js";

/** @import { BrowserTab } from "../controllers/browser.js" */
/** @import { Installed } from "../../../contract.ts" */

/**
 * A frame element as the browser's APIs see it.
 * @typedef {Element & {
 *   setZoom?: (zoom: number) => unknown,
 *   reload?: () => void,
 *   addContentScripts?: (scripts: unknown[]) => unknown,
 *   executeScript?: (details: { code: string, allFrames?: boolean }) => unknown,
 *   request?: { createWebRequestInterceptor?: (options: unknown) => { addEventListener: (name: string, fn: (event: unknown) => void) => void } },
 * }} FrameElement
 */

/**
 * A frame event the host performs.
 * @typedef {{
 *   type: "loadstart" | "load" | "loadabort" | "error" | "console" | "newwindow" | "permission" | "blocked" | "log",
 *   id: string,
 *   event?: Event,
 *   host?: string,
 *   level?: string,
 *   text?: string,
 * }} FrameEvent
 */

/**
 * A page's origin, or "" when its address does not parse.
 * @param {string} url
 * @returns {string}
 */
const originOf = (url) => {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
};

/** Reads a page's title and icon. @type {string} */
export const META_CODE = `(() => {
  const links = document.querySelectorAll('link[rel~="icon"]');
  let icon = "";
  for (const link of links) {
    const href = link.getAttribute("href");
    if (href) { icon = href; break; }
  }
  return { title: document.title || "", icon };
})()`;

/**
 * The frame's isolated world watches the page's keys the shell cannot see and logs them with the
 * tab's token; the shell performs the shortcut.
 * @param {string} token
 * @returns {string}
 */
export const shortcutScript = (token) => `(() => {
  const token = ${JSON.stringify(token)};
  const isShortcut = (event) => {
    if (event.ctrlKey && !event.altKey && !event.metaKey) {
      const key = event.key.toLowerCase();
      if (key === "l" || key === "t" || key === "w" || key === "r" || key === "tab") return true;
      if (key === "+" || key === "=" || key === "-" || key === "0") return true;
      if (/^[1-9]$/.test(key)) return true;
    }
    if (event.altKey && !event.ctrlKey && !event.metaKey) {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") return true;
    }
    return event.key === "F5" || event.key === "Power";
  };
  addEventListener("keydown", (event) => {
    if (!isShortcut(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    console.log(token + JSON.stringify({ key: event.key, code: event.code, ctrlKey: event.ctrlKey, shiftKey: event.shiftKey, altKey: event.altKey, metaKey: event.metaKey }));
  }, true);
})();`;

/**
 * Where a tab's frame is: its document's address when the page may be read, else its `src`.
 * @param {EventTarget | null} target
 * @returns {string}
 */
export const hrefOf = (target) => {
  if (!(target instanceof HTMLElement)) return "";
  let href = "";
  const src = Reflect.get(target, "src");
  if (typeof src === "string") href = src;
  try {
    const location = target instanceof HTMLIFrameElement ? target.contentWindow?.location?.href : undefined;
    if (typeof location === "string" && location !== "about:blank") href = location;
  } catch {}
  return href;
};

class BrowserFrame extends View.props({
  tab: /** @type {import("@lightstart/light/types").TypeDefinition<BrowserTab | null>} */ (T.object({ attribute: false, defaultValue: null })),
  active: T.boolean({ defaultValue: false }),
  outside: T.boolean({ defaultValue: false }),
  sites: /** @type {import("@lightstart/light/types").TypeDefinition<Installed[]>} */ (T.array({ defaultValue: [] })),
  isBlocked: /** @type {import("@lightstart/light/types").TypeDefinition<(host: string) => boolean>} */ (T.function({ defaultValue: () => false })),
}) {
  /** @type {FrameElement | null} */
  _installed = null;
  /** @type {WeakSet<Element>} */
  _accessed = new WeakSet();

  updated() {
    const tab = this.tab;
    if (tab === null) return;
    const frame = /** @type {FrameElement | null} */ (this.$("controlledframe"));
    if (frame !== null) this._install(tab, frame);
  }

  /** @param {BrowserTab} tab @param {FrameElement} frame */
  _install(tab, frame) {
    if (this._installed === frame) return;
    this._installed = frame;
    this._intercept(tab, frame);
    this._contentScripts(tab, frame);
    this._access(tab, frame);
  }

  /** @param {BrowserTab} tab @param {FrameElement} frame */
  _access(tab, frame) {
    if (this._accessed.has(frame)) return;
    this._accessed.add(frame);
    const at = () => originOf((this.tab ?? tab).url);
    const teardown = attachFrameAccess(frame, {
      token: tab.token,
      subject: () => ({ site: at() }),
      appOrigin: at,
      who: () => hostOf((this.tab ?? tab).url),
      front: () => windows.front.value === "browser" && browser.activeId.value === (this.tab ?? tab).id,
      log: (level, text) => this.$emit("carlos-browser-frame", { type: "log", id: tab.id, level, text }),
      onConsole: (event) => this.$emit("carlos-browser-frame", { type: "console", id: tab.id, event }),
      forgetOnce: (origin) => browser.forgetSite(origin),
    });
    this.$own(teardown);
  }

  /** @param {BrowserTab} tab @param {FrameElement} frame */
  _intercept(tab, frame) {
    const request = frame.request;
    if (request === undefined || typeof request.createWebRequestInterceptor !== "function") return;
    try {
      const interceptor = request.createWebRequestInterceptor({ urlPatterns: ["http://*/*", "https://*/*"], blocking: true });
      interceptor.addEventListener("beforerequest", (event) => {
        const ev = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (event));
        const value = ev.request;
        if (typeof value !== "object" || value === null) return;
        const request = /** @type {Record<string, unknown>} */ (value);
        if (request.type === "main-frame") return;
        const host = hostOf(typeof request.url === "string" ? request.url : "");
        if (host.length === 0 || !this.isBlocked(host)) return;
        if (typeof ev.preventDefault === "function") /** @type {() => void} */ (ev.preventDefault)();
        this.$emit("carlos-browser-frame", { type: "blocked", id: tab.id, host });
      });
    } catch (error) {
      this.$emit("carlos-browser-frame", { type: "log", id: tab.id, level: "warn", text: "could not install the request interceptor: " + String(error) });
    }
  }

  /** @param {BrowserTab} tab @param {FrameElement} frame */
  _contentScripts(tab, frame) {
    if (typeof frame.addContentScripts !== "function") return;
    try {
      const added = frame.addContentScripts([{
        name: "carlos-shortcuts",
        js: { code: shortcutScript(tab.token) },
        urlPatterns: ["http://*/*", "https://*/*"],
        runAt: "document-start",
        allFrames: true,
        matchAboutBlank: true,
      }, {
        name: "carlos-links",
        js: { code: linkScript(tab.token) },
        urlPatterns: ["http://*/*", "https://*/*"],
        runAt: "document-start",
        allFrames: true,
        matchAboutBlank: true,
      }, ...fieldScripts(tab.token), ...accessScripts(tab.token), ...pullScripts(tab.token), ...noMenuScripts()]);
      Promise.resolve(added).catch((error) => this.$emit("carlos-browser-frame", { type: "log", id: tab.id, level: "warn", text: "could not install the shortcut listener: " + String(error) }));
    } catch (error) {
      this.$emit("carlos-browser-frame", { type: "log", id: tab.id, level: "warn", text: "could not install the shortcut listener: " + String(error) });
    }
  }

  render() {
    const tab = this.tab;
    if (tab === null || (tab.url.length === 0 && !tab.attachable)) return nothing;
    const style = "display:" + (this.active ? "block" : "none") + ";";
    if (this.outside) return html`<carlos-browser-outside .tab=${tab} .sites=${this.sites} .style=${style}></carlos-browser-outside>`;
    const src = !tab.attached && tab.url.length > 0 ? { src: tab.url } : {};
    if (hasControlledFrame())
      return element("controlledframe", {
        class: "view",
        "data-tab": tab.id,
        partition: "persist:web",
        style,
        ...src,
        "@loadstart": (/** @type {Event} */ event) => this.$emit("carlos-browser-frame", { type: "loadstart", id: tab.id, event }),
        "@loadstop": (/** @type {Event} */ event) => this.$emit("carlos-browser-frame", { type: "load", id: tab.id, event }),
        "@loadabort": (/** @type {Event} */ event) => this.$emit("carlos-browser-frame", { type: "loadabort", id: tab.id, event }),
        "@newwindow": (/** @type {Event} */ event) => this.$emit("carlos-browser-frame", { type: "newwindow", id: tab.id, event }),
      }, nothing);
    return element("iframe", {
      class: "view",
      "data-tab": tab.id,
      style,
      ...src,
      "@load": (/** @type {Event} */ event) => this.$emit("carlos-browser-frame", { type: "load", id: tab.id, event }),
      "@loadstart": (/** @type {Event} */ event) => this.$emit("carlos-browser-frame", { type: "loadstart", id: tab.id, event }),
      "@error": (/** @type {Event} */ event) => this.$emit("carlos-browser-frame", { type: "error", id: tab.id, event }),
    }, nothing);
  }
}

View.register("carlos-browser-frame", BrowserFrame);
