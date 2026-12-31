/** @file One tab's frame: its controlled frame or iframe, or the page of a site that refuses to be framed. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import browser from "../controllers/browser.js";
import windows from "../controllers/windows.js";
import { frameCapabilities, noMenuOn, selectionAccent } from "../attach/frame.js";
import { attachFrameAccess } from "../attach/frame-access.js";
import { addLayers } from "../attach/frame-layers.js";
import { layersFor, partitionFor } from "../lib/frame-kinds.js";
import { hostOf } from "../lib/browser.js";
import { applyFrameIdentity } from "../attach/identity.js";
import { frameHandle } from "../attach/frame-handle.js";

export { shortcutScript } from "../lib/layers/shortcuts.js";

/** @import { BrowserTab } from "../controllers/browser.js" */
/** @import { Installed } from "../../../backend/contract.ts" */
/** @import { FrameElement } from "../lib/frame.js" */
/** @import { CarlosFrame } from "./carlos-frame.js" */

/**
 * A frame event the host performs.
 * @typedef {{
 *   type: "start" | "load" | "abort" | "error" | "console" | "newWindow" | "permission" | "blocked" | "log",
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
    const win = frameHandle(/** @type {FrameElement} */ (/** @type {unknown} */ (target))).window();
    const location = win?.location?.href;
    if (typeof location === "string" && location !== "about:blank") href = location;
  } catch {}
  return href;
};

class BrowserFrame extends View.props({
  tab: /** @type {import("@lightstart/light/types").TypeDefinition<BrowserTab | null>} */ (T.object({ attribute: false, defaultValue: null })),
  active: T.boolean({ defaultValue: false }),
  outside: T.boolean({ defaultValue: false }),
  sites: /** @type {import("@lightstart/light/types").TypeDefinition<Installed[]>} */ (T.array({ defaultValue: [] })),
  isBlocked: /** @type {import("@lightstart/light/types").TypeDefinition<(host: string, url?: string, type?: string, pageHost?: string) => boolean>} */ (T.function({ defaultValue: () => false })),
}) {
  /** @type {FrameElement | null} */
  _installed = null;
  /** @type {WeakSet<Element>} */
  _accessed = new WeakSet();
  /** The tab URL last given to the frame's src, so a load's own URL update does not navigate again. */
  _lastNav = "";
  _syncSeq = 0;

  updated() {
    const tab = this.tab;
    if (tab === null) return;
    const host = /** @type {CarlosFrame | null} */ (this.$("carlos-frame"));
    if (host === null || !host.capabilities.scripts) return;
    const frame = host.frame;
    if (frame === null) return;
    this._install(tab, frame);
    void this._sync(tab, frame);
  }

  /**
   * Give the frame its site's identity before navigating it to the tab's URL.
   * @param {BrowserTab} tab
   * @param {FrameElement} frame
   */
  async _sync(tab, frame) {
    if (tab.attached || tab.url.length === 0) return;
    const seq = ++this._syncSeq;
    const url = tab.url;
    await applyFrameIdentity(frame, hostOf(url));
    if (seq !== this._syncSeq || !this.isConnected) return;
    const current = this.tab;
    if (current === null || current.id !== tab.id || current.attached || current.url.length === 0) return;
    const src = frame.getAttribute("src") ?? "";
    if (src === current.url) return;
    if (src.length > 0 && src !== "about:blank" && !(current.loading && this._lastNav !== current.url)) return;
    this._lastNav = current.url;
    frame.setAttribute("src", current.url);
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
    const handle = frameHandle(frame);
    try {
      handle.intercept({ urlPatterns: ["http://*/*", "https://*/*"], blocking: true }, (event) => {
        const ev = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (event));
        const value = ev.request;
        if (typeof value !== "object" || value === null) return;
        const request = /** @type {Record<string, unknown>} */ (value);
        if (request.type === "main-frame") return;
        const url = typeof request.url === "string" ? request.url : "";
        const type = typeof request.type === "string" ? request.type : "";
        const host = hostOf(url);
        if (host.length === 0 || !this.isBlocked(host, url, type, hostOf((this.tab ?? tab).url))) return;
        if (typeof ev.preventDefault === "function") /** @type {() => void} */ (ev.preventDefault)();
        this.$emit("carlos-browser-frame", { type: "blocked", id: tab.id, host });
      });
    } catch (error) {
      this.$emit("carlos-browser-frame", { type: "log", id: tab.id, level: "warn", text: "could not install the request interceptor: " + String(error) });
    }
  }

  /** @param {BrowserTab} tab @param {FrameElement} frame */
  _contentScripts(tab, frame) {
    const handle = frameHandle(frame);
    if (!handle.canAddScripts()) return;
    try {
      const context = { token: tab.token, filters: browser.frameFilters(), noMenu: noMenuOn(), selectionToken: tab.token, accent: selectionAccent() };
      const kind = tab.private === true ? "private" : "tab";
      const added = addLayers(handle, layersFor(kind, context), context);
      Promise.resolve(added).catch((error) => this.$emit("carlos-browser-frame", { type: "log", id: tab.id, level: "warn", text: "could not install the shortcut listener: " + String(error) }));
    } catch (error) {
      this.$emit("carlos-browser-frame", { type: "log", id: tab.id, level: "warn", text: "could not install the shortcut listener: " + String(error) });
    }
  }

  render() {
    const tab = this.tab;
    if (tab === null || (tab.url.length === 0 && !tab.attachable)) return nothing;
    const style = "display:" + (this.active ? "block" : "none") + ";";
    if (this.outside) return html`<carlos-browser-outside .tab=${tab} .sites=${this.sites} .style=${this.active ? "" : "display:none;"}></carlos-browser-outside>`;
    const capabilities = frameCapabilities();
    const src = !capabilities.scripts && !tab.attached && tab.url.length > 0 ? tab.url : nothing;
    /** @param {Event} event @returns {Event} */
    const original = (event) => /** @type {CustomEvent<{ event: Event }>} */ (event).detail.event;
    /** @param {FrameEvent["type"]} type @returns {(event: Event) => void} */
    const emit = (type) => (event) => this.$emit("carlos-browser-frame", { type, id: (this.tab ?? tab).id, event: original(event) });
    return html`<carlos-frame
      class=${"view" + (capabilities.scripts ? " carlos-frame" : "")}
      tab=${tab.id}
      partition=${capabilities.scripts ? partitionFor(tab.private === true ? "private" : "tab", tab) : nothing}
      src=${src}
      style=${style}
      @start=${emit("start")}
      @load=${emit("load")}
      @abort=${emit("abort")}
      @error=${emit("error")}
      @new-window=${emit("newWindow")}
    ></carlos-frame>`;
  }
}

View.register("carlos-browser-frame", BrowserFrame);
