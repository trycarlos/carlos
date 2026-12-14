import View from "@lightstart/light";
import { element, html, nothing } from "@lightstart/light/html";
import { effect } from "@lightstart/light/signals";
import apps from "../controllers/apps.js";
import browser from "../controllers/browser.js";
import host from "../controllers/host-api.js";
import windows from "../controllers/windows.js";
import journal from "../controllers/journal.js";
import keyboard from "../controllers/keyboard.js";
import passwords from "../controllers/passwords.js";
import { opensInFrame } from "../lib/browser.js";
import { FRAME_READY, accessScripts, adapterScripts, fieldEdit, fieldScripts, newWindowRequest, originOfUrl, resetZoom, sentLogin } from "../lib/frame.js";
import { fillCode, filledInFrame } from "../attach/fill.js";
import { attachFrameAccess } from "../attach/frame-access.js";
import { attachFrame, frameGo, frameTarget, hasControlledFrame, noMenuScripts, runInFrames } from "../attach/frame.js";
import { commitRoute, followRoute, hasAddress, homeWindow, wakeAddress } from "../attach/app-route.js";
import { attachFrameBlocking } from "../attach/frame-blocking.js";
import { FRAMEABLE_HOSTS } from "../lib/frameable.js";
import { idOfWindow, textOn, windowId } from "../lib/installed.js";
/** @import { Installed } from "../../../contract.ts" */
/** @import { FrameElement } from "../lib/frame.js" */

class AppSite extends View {
  /** @type {string | null} */
  _appId = null;
  /** @type {string | null} */
  _origin = null;
  /** The frames mounted. @type {WeakSet<Element>} */
  _mounted = new WeakSet();
  _accessed = /** The frames wired to the broker. @type {WeakSet<Element>} */ (new WeakSet());
  /** The token each frame's field script signs its lines with. @type {WeakMap<Element, string>} */
  _fieldTokens = new WeakMap();

  connected() {
    const frame = this.closest(".fwin");
    const id = frame instanceof HTMLElement ? frame.dataset.app : undefined;
    if (id === undefined) return null;
    const appId = idOfWindow(id);
    if (appId === null) return null;
    this._appId = appId;
    this.$own(windows.onBack(id, () => this.back()));
    this.$own(windows.onHome(id, () => { const record = this.record(); if (record !== null) homeWindow(this, record, record.kind === "light" ? this._origin ?? "" : record.entry); }));
    this.$own(() => host.forget(appId));
    const route = effect(() => {
      const win = windows.list.value.find((entry) => entry.id === id);
      const frame = /** @type {FrameElement | null} */ (this.querySelector("controlledframe"));
      if (this._origin !== null && frame !== null && this._mounted.has(frame)) followRoute(this, frame, this._origin, win?.route ?? null);
    });
    this.$own(() => route.dispose());
    const record = this.record();
    if (record !== null && record.kind === "light") void this._loadOrigin(record);
    return null;
  }

  /** @returns {Installed | null} */
  record() {
    return this._appId === null ? null : apps.byId(this._appId);
  }

  /** @param {Installed} record */
  async _loadOrigin(record) {
    let origin = "";
    try {
      origin = await apps.originOf(record.id);
    } catch {
      origin = "";
    }
    if (!this.isConnected) return;
    this._origin = typeof origin === "string" ? origin : "";
    await this.$requestUpdate();
  }

  /**
   * @param {string} level
   * @param {string} text
   */
  _log(level, text) {
    journal.write(level, "app " + String(this._appId) + ": " + text);
  }

  /**
   * Back goes back in the page's own history; with nothing to go back to, the window goes home as
   * Back does anywhere else. The frame answers whether it can go back later, so the press is taken
   * at once and Home follows when it cannot.
   * @returns {boolean}
   */
  back() {
    const frame = /** @type {FrameElement | null} */ (this.querySelector("controlledframe, iframe"));
    if (frame === null) return false;
    void frameGo(frame, "back").then((went) => {
      if (!went) windows.home();
    });
    return true;
  }
  /** @param {Event} event */
  _newWindow(event) {
    const { url } = newWindowRequest(event);
    if (url.length > 0) browser.openUrl(url);
    else this._log("warn", "newwindow without a URL");
  }

  /** @param {FrameElement} frame @param {Installed} record @param {string} origin */
  _access(frame, record, origin) {
    if (this._accessed.has(frame)) return;
    this._accessed.add(frame);
    const teardown = attachFrameAccess(frame, {
      token: this._fieldToken(frame),
      subject: { app: record.id },
      appOrigin: originOfUrl(origin),
      who: record.name,
      log: (level, text) => this._log(level, text),
      onConsole: (event) => this._console(event),
    });
    this.$own(teardown);
  }

  /** @param {FrameElement} frame @param {Installed} record @returns {Promise<void>} */
  async _mount(frame, record) {
    if (this._mounted.has(frame)) return;
    this._mounted.add(frame);
    attachFrameBlocking(frame, (host) => browser.isBlocked(host), (host) => { this._log("info", "blocked " + host); browser.blockRequest("", host); });
    try {
      const adapter = await apps.adapterOf(record.id);
      this._access(frame, record, originOfUrl(record.entry));
      if (typeof frame.addContentScripts === "function") {
        const scripts = [...adapterScripts(record.entry, adapter), ...fieldScripts(this._fieldToken(frame)), ...accessScripts(this._fieldToken(frame)), ...noMenuScripts()];
        if (scripts.length > 0) await Promise.resolve(frame.addContentScripts(scripts)).catch((error) => this._log("warn", "could not install the adapter: " + String(error)));
      }
      resetZoom(/** @type {import("../lib/frame.js").FrameElement} */ (frame));
    } catch (error) {
      this._log("warn", "could not read the adapter: " + String(error));
    }
    if (frame.isConnected && !frame.hasAttribute("src")) frame.setAttribute("src", wakeAddress(record.entry, windows.list.peek().find((entry) => entry.id === windowId(record.id))?.route ?? null));
  }

  /** A Light app: its token and content script before it navigates, then its origin. @param {FrameElement} frame @param {Installed} record @param {string} origin @returns {Promise<void>} */
  async _mountLight(frame, record, origin) {
    const address = wakeAddress(origin, windows.list.peek().find((entry) => entry.id === windowId(record.id))?.route ?? null);
    let patterns = ["http://*/*", "https://*/*"];
    try {
      patterns = [new URL(origin).origin + "/*"];
    } catch {}
    const fields = [...fieldScripts(this._fieldToken(frame), patterns), ...accessScripts(this._fieldToken(frame), patterns)];
    this._access(frame, record, origin);
    await attachFrame(frame, record, { origin: address, attached: this._mounted, log: (level, text) => this._log(level, text), extra: fields, resumed: hasAddress(this) });
  }

  /** A Light app in a browser tab: its bundle from the page's build in an iframe, with its host session. @param {Installed} record @returns {Promise<void>} */
  async _mountTab(record) {
    const frame = /** @type {FrameElement | null} */ (this.querySelector("iframe"));
    if (frame === null) return;
    await attachFrame(frame, record, { attached: this._mounted, log: (level, text) => this._log(level, text) });
  }

  /** @param {Element} frame @returns {string} */
  _fieldToken(frame) {
    let token = this._fieldTokens.get(frame);
    if (token === undefined) {
      token = crypto.randomUUID();
      this._fieldTokens.set(frame, token);
    }
    return token;
  }

  /** @param {Event} event */
  _console(event) {
    const ev = /** @type {{ message?: unknown, consoleMessage?: { message?: unknown } }} */ (event);
    const message = typeof ev.message === "string" ? ev.message : ev.consoleMessage?.message;
    if (typeof message !== "string") return;
    const frame = event.currentTarget;
    if (frame instanceof HTMLElement) {
      const token = this._fieldTokens.get(frame) ?? "";
      const editing = fieldEdit(token, message);
      if (editing !== null) {
        const target = /** @type {FrameElement & HTMLElement} */ (frame);
        keyboard.frameField(editing.edit, frameTarget(target), editing.field);
        void passwords.field(editing.edit, editing.origin, editing.role, { fill: async (login, options) => filledInFrame(await runInFrames(target, fillCode(login, options))) });
        return;
      }
      const sent = sentLogin(token, message);
      if (sent !== null) {
        void passwords.sentLogin(sent.origin, sent.login);
        return;
      }
    }
    const record = this.record();
    if (record !== null && record.kind === "light") {
      host.accept(record.id, message);
      return;
    }
    if (message === FRAME_READY) this._log("info", "ready");
  }

  render() {
    const record = this.record();
    if (record === null) return nothing;
    if (windows.list.value.find((entry) => entry.id === windowId(record.id))?.asleep === true) return html`<div class="view"></div>`;
    this.style.setProperty("--carlos-app-color", record.color.length > 0 ? record.color : "var(--color-surface)");
    this.style.setProperty("--carlos-app-fg", textOn(record.color));
    if (record.kind === "light") {
      if (this._origin === null) return html`<div class="view"></div>`;
      if (this._origin.length === 0) return html`<div class="views"><carlos-app-site-fallback .record=${record} .mode=${"carlos"}></carlos-app-site-fallback></div>`;
      const origin = this._origin;
      if (!hasControlledFrame())
        return html`<div class="views"><iframe class="view" src=${wakeAddress(origin, windows.list.value.find((entry) => entry.id === windowId(record.id))?.route ?? null)} title=${record.name} @load=${() => this._mountTab(record)}></iframe></div>`;
      return element("controlledframe", {
        class: "view",
        partition: "persist:app-" + record.id,
        style: "display:block;",
        "@loadstart": () => this._log("info", "loading " + origin),
        "@loadstop": () => this._log("info", "loaded " + origin),
        "@loadabort": (/** @type {Event} */ event) => this._log("info", "load aborted " + String(event)),
        "@loadcommit": (/** @type {Event} */ event) => commitRoute(this, event, record, this._origin),
        "@newwindow": (/** @type {Event} */ event) => this._newWindow(event),
      }, nothing);
    }
    if (hasControlledFrame())
      return element("controlledframe", {
        class: "view",
        partition: "persist:app-" + record.id,
        style: "display:block;",
        "@loadstart": () => this._log("info", "loading " + record.entry),
        "@loadstop": () => this._log("info", "loaded " + record.entry),
        "@loadabort": (/** @type {Event} */ event) => this._log("info", "load aborted " + String(event)),
        "@loadcommit": (/** @type {Event} */ event) => commitRoute(this, event, record, null),
        "@newwindow": (/** @type {Event} */ event) => this._newWindow(event),
      }, nothing);
    if (opensInFrame(record.entry, FRAMEABLE_HOSTS))
      return element("iframe", {
        class: "view",
        src: record.entry,
        "@load": () => this._log("info", "loaded " + record.entry),
      }, nothing);
    return html`<div class="views"><carlos-app-site-fallback .record=${record} .mode=${"outside"}></carlos-app-site-fallback></div>`;
  }

  updated() {
    const record = this.record();
    if (record === null) return;
    const frame = /** @type {FrameElement | null} */ (this.querySelector("controlledframe"));
    if (frame === null) return;
    if (record.kind === "light") {
      const origin = this._origin;
      if (origin !== null && origin.length > 0) void this._mountLight(frame, record, origin);
      return;
    }
    void this._mount(frame, record);
  }
}
View.register("carlos-app-site", AppSite);