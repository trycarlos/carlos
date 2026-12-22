/**
 * @file The Browser's frames host: the frame of each tab, the scripts each gets, its page's title
 * and icon, its zoom and the requests it blocks. Every frame is the carlos-browser-frame child.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key } from "@lightstart/light/html";
import { FRAME_READY, schemeLine } from "../lib/frame.js";
import { frameCapabilities, frameGo, markFrame, runInFrames } from "../attach/frame.js";
import { typeCode } from "../attach/type.js";
import { fillCode, filledInFrame } from "../attach/fill.js";
import tools from "../controllers/tools.js";
import { tagOf } from "../lib/frame-tag.js";
import { FRAMEABLE_HOSTS } from "../lib/frameable.js";
import { hostOf, opensInFrame } from "../lib/browser.js";
import { applyFrameIdentity } from "../attach/identity.js";
import { frameHandle } from "../attach/frame-handle.js";
import { META_CODE, hrefOf } from "./carlos-browser-frame.js";
import { selectionMessage } from "../lib/selection-script.js";
import selection from "../controllers/selection.js";

/** @import { BrowserTab } from "../controllers/browser.js" */
/** @import { Installed } from "../../../backend/contract.ts" */
/** @import { FrameEvent } from "./carlos-browser-frame.js" */
/** @import { FrameElement } from "../lib/frame.js" */

/**
 * What the frames host tells the Browser: a frame's load, its page's words, a window it asked
 * for, a request it blocked, and the address it reports.
 * @typedef {{
 *   type: "start" | "load" | "failed" | "console" | "new-window" | "permission" | "blocked" | "meta" | "log" | "outside" | "identity" | "scheme",
 *   id?: string,
 *   href?: string,
 *   event?: Event,
 *   message?: string,
 *   host?: string,
 *   title?: string,
 *   icon?: string,
 *   level?: string,
 *   text?: string,
 *   run?: (code: string) => unknown,
 * }} FramesEvent
 */

class BrowserFrames extends View.props({
  tabs: /** @type {import("@lightstart/light/types").TypeDefinition<BrowserTab[]>} */ (T.array({ defaultValue: [] })),
  activeId: T.string({ defaultValue: "" }),
  reloadTick: T.number({ defaultValue: 0 }),
  sites: /** @type {import("@lightstart/light/types").TypeDefinition<Installed[]>} */ (T.array({ defaultValue: [] })),
  isBlocked: /** @type {import("@lightstart/light/types").TypeDefinition<(host: string, url?: string, type?: string, pageHost?: string) => boolean>} */ (T.function({ defaultValue: () => false })),
}) {
  _reloadTick = 0;
  /** @type {Map<string, number>} */
  _appliedZoom = new Map();
  /** @type {Set<string>} */
  _registered = new Set();

  connected() {
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible" || document.body.classList.contains("locked")) return;
      const tab = this.tabs.find((entry) => entry.id === this.activeId);
      if (tab !== undefined && tab.url.length > 0) this._readMeta(tab.id);
    }, 2000);
    this.$own(() => clearInterval(timer));
    return null;
  }

  /** @param {BrowserTab} tab @returns {boolean} */
  _outside(tab) {
    return !frameCapabilities().anySite && tab.url.length > 0 && !opensInFrame(tab.url, FRAMEABLE_HOSTS);
  }

  /** @param {string} id @returns {FrameElement | null} */
  frameFor(id) {
    const el = this.$('[data-tab="' + id + '"]');
    if (el === null) return null;
    return /** @type {FrameElement} */ (/** @type {unknown} */ (el));
  }

  /**
   * Types a key in each frame of a tab's page (the keyboard's), answering what they returned.
   * @param {string} id
   * @param {import("../lib/keyboard.js").KeyOp} op
   * @returns {Promise<unknown>}
   */
  async typeIn(id, op) {
    const frame = this.$('[data-tab="' + id + '"]');
    return frame === null ? false : runInFrames(/** @type {FrameElement} */ (/** @type {unknown} */ (frame)), typeCode(op));
  }

  /**
   * Fills a login in each frame of a tab's page, answering what the frame whose origin it is filled.
   * @param {string} id
   * @param {{ origin: string, username: string, password: string }} login
   * @param {{ mode: "login" | "strong", fromUsername?: boolean }} options
   * @returns {Promise<{ filled: boolean, username: string } | null>}
   */
  async fillIn(id, login, options) {
    const frame = this.$('[data-tab="' + id + '"]');
    if (frame === null) return null;
    return filledInFrame(await runInFrames(/** @type {FrameElement} */ (/** @type {unknown} */ (frame)), fillCode(login, options)));
  }

  /**
   * One step back or forward in a tab's own history; answers whether its frame went.
   * @param {string} id
   * @param {"back" | "forward"} direction
   * @returns {Promise<boolean>}
   */
  async goIn(id, direction) {
    const frame = this.$('[data-tab="' + id + '"]');
    return frame === null ? false : frameGo(/** @type {FrameElement} */ (/** @type {unknown} */ (frame)), direction);
  }

  /** @param {string} id */
  focusFrame(id) {
    const frame = this.$('[data-tab="' + id + '"]');
    if (!(frame instanceof HTMLElement)) return;
    if (document.activeElement === frame) frame.blur();
    frame.focus();
  }

  /** @param {FrameEvent} detail */
  _onFrame(detail) {
    const id = detail.id;
    if (detail.type === "start") this.$emit("carlos-browser-frames", { type: "start", id });
    else if (detail.type === "load") {
      this.$emit("carlos-browser-frames", { type: "load", id, href: hrefOf(/** @type {Event} */ (detail.event).target) });
      this._afterLoad(id);
    } else if (detail.type === "abort" || detail.type === "error")
      this.$emit("carlos-browser-frames", { type: "failed", id, event: detail.event });
    else if (detail.type === "console") this._onConsole(detail);
    else if (detail.type === "newWindow") this.$emit("carlos-browser-frames", { type: "new-window", event: detail.event });
    else if (detail.type === "permission") this.$emit("carlos-browser-frames", { type: "permission", event: detail.event });
    else if (detail.type === "blocked") this.$emit("carlos-browser-frames", { type: "blocked", id, host: detail.host });
    else if (detail.type === "log") this.$emit("carlos-browser-frames", { type: "log", level: detail.level, text: detail.text });
  }

  /** @param {FrameEvent} detail */
  _onConsole(detail) {
    const ev = /** @type {{ message?: unknown, consoleMessage?: { message?: unknown } }} */ (detail.event);
    const message = typeof ev.message === "string" ? ev.message : ev.consoleMessage?.message;
    const tab = this.tabs.find((entry) => entry.id === detail.id);
    if (tab !== undefined) {
      const report = selectionMessage(tab.token, message);
      if (report !== null) {
        const frame = this.frameFor(detail.id ?? tab.id);
        if (frame !== null) selection.report(frame, report);
        return;
      }
    }
    if (message === FRAME_READY) {
      this.$emit("carlos-browser-frames", { type: "start", id: detail.id });
      return;
    }
    const scheme = tab === undefined ? null : schemeLine(tab.token, message);
    if (scheme !== null) {
      this.$emit("carlos-browser-frames", { type: "scheme", id: detail.id, href: scheme.link });
      return;
    }
    if (typeof message === "string") this.$emit("carlos-browser-frames", { type: "console", id: detail.id, message });
  }
  /** @param {string} id */
  _afterLoad(id) {
    const frame = this.frameFor(id);
    if (frame !== null) markFrame(frame);
    if (frame !== null) {
      const handle = frameHandle(frame);
      if (handle.canRun()) this.$emit("carlos-browser-frames", { type: "identity", run: (/** @type {string} */ code) => handle.run(code) });
    }
    this._readMeta(id);
    this._applyZoom(id, true);
  }

  /** @param {string} id */
  _readMeta(id) {
    const tab = this.tabs.find((entry) => entry.id === id);
    const frame = this.frameFor(id);
    if (tab === undefined || frame === null || tab.url.length === 0) return;
    const handle = frameHandle(frame);
    if (handle.canRun()) {
      let out;
      try {
        out = handle.run(META_CODE);
      } catch {
        return;
      }
      Promise.resolve(out).then((raw) => this._applyMeta(id, raw), () => undefined);
      return;
    }
    try {
      const doc = handle.document();
      if (doc === null) return;
      const link = doc.querySelector('link[rel~="icon"]');
      this.$emit("carlos-browser-frames", { type: "meta", id, title: doc.title, icon: link?.getAttribute("href") ?? "" });
    } catch {}
  }

  /** @param {string} id @param {unknown} raw */
  _applyMeta(id, raw) {
    const first = Array.isArray(raw) ? raw[0] : raw;
    const value = typeof first === "object" && first !== null && "result" in first ? /** @type {Record<string, unknown>} */ (first).result : first;
    if (typeof value !== "object" || value === null) return;
    const data = /** @type {Record<string, unknown>} */ (value);
    this.$emit("carlos-browser-frames", { type: "meta", id, title: typeof data.title === "string" ? data.title : "", icon: typeof data.icon === "string" ? data.icon : "" });
  }

  /** @param {string} id @param {boolean} [force] */
  _applyZoom(id, force = false) {
    const tab = this.tabs.find((entry) => entry.id === id);
    const frame = this.frameFor(id);
    if (tab === undefined || frame === null) return;
    const handle = frameHandle(frame);
    if (!handle.canZoom()) return;
    if (!force && this._appliedZoom.get(id) === tab.zoom) return;
    this._appliedZoom.set(id, tab.zoom);
    try {
      const applied = handle.zoom(tab.zoom);
      Promise.resolve(applied).catch(() => undefined);
    } catch (error) {
      this.$emit("carlos-browser-frames", { type: "log", level: "warn", text: "zoom failed: " + String(error) });
    }
  }

  updated() {
    const tick = this.reloadTick;
    if (tick !== this._reloadTick) {
      this._reloadTick = tick;
      const tab = this.tabs.find((entry) => entry.id === this.activeId);
      const frame = tab === undefined ? null : this.frameFor(tab.id);
      if (tab !== undefined && frame !== null) {
        const handle = frameHandle(frame);
        const go = () => {
          try {
            if (!handle.reload()) frame.setAttribute("src", tab.url);
          } catch {}
        };
        if (tab.url.length > 0) void applyFrameIdentity(frame, hostOf(tab.url)).then(go);
        else go();
      }
    }
    const live = new Set();
    for (const tab of this.tabs) {
      if (this._outside(tab)) this.$emit("carlos-browser-frames", { type: "outside", id: tab.id });
      const frame = this.frameFor(tab.id);
      if (frame === null) continue;
      live.add(tab.id);
      this._registered.add(tab.id);
      tools.register("tab", tab.id, tagOf(frame), tab.private === true);
      this._applyZoom(tab.id);
    }
    for (const id of [...this._registered]) {
      if (live.has(id)) continue;
      this._registered.delete(id);
      tools.unregister("tab", id);
    }
  }

  disconnected() {
    for (const id of this._registered) tools.unregister("tab", id);
    this._registered.clear();
    return null;
  }

  render() {
    return html`${this.tabs.map((tab) => key(tab.id, html`<carlos-browser-frame
      .tab=${tab}
      .active=${tab.id === this.activeId}
      .outside=${this._outside(tab)}
      .sites=${this.sites}
      .isBlocked=${this.isBlocked}
      @carlos-browser-frame=${(/** @type {CustomEvent<FrameEvent>} */ event) => this._onFrame(event.detail)}></carlos-browser-frame>`))}`;
  }
}

View.register("carlos-browser-frames", BrowserFrames);
