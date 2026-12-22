import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { effect } from "@lightstart/light/signals";
import apps from "../controllers/apps.js";
import browser from "../controllers/browser.js";
import host from "../controllers/host-api.js";
import windows from "../controllers/windows.js";
import journal from "../controllers/journal.js";
import keyboard from "../controllers/keyboard.js";
import passwords from "../controllers/passwords.js";
import { hostOf, opensInFrame } from "../lib/browser.js";
import { FRAME_READY, fieldEdit, newWindowRequest, originOfUrl, sentLogin, unnavigated } from "../lib/frame.js";
import { fillCode, filledInFrame } from "../attach/fill.js";
import { attachFrameAccess } from "../attach/frame-access.js";
import { addLayers } from "../attach/frame-layers.js";
import { attachFrame, frameCapabilities, frameGo, frameTarget, markFrame, noMenuOn, runInFrames, selectionAccent } from "../attach/frame.js";
import { layersFor, partitionFor } from "../lib/frame-kinds.js";
import { selectionMessage } from "../lib/selection-script.js";
import selection from "../controllers/selection.js";
import { commitRoute, followRoute, hasAddress, homeWindow, wakeAddress } from "../attach/app-route.js";
import { attachFrameBlocking } from "../attach/frame-blocking.js";
import { applyFrameIdentity } from "../attach/identity.js";
import { frameHandle } from "../attach/frame-handle.js";
import tools from "../controllers/tools.js";
import { tagOf } from "../lib/frame-tag.js";
import { FRAMEABLE_HOSTS } from "../lib/frameable.js";
import { idOfWindow, textOn, windowId } from "../lib/installed.js";
/** @import { Installed } from "../../../backend/contract.ts" */
/** @import { FrameElement } from "../lib/frame.js" */
/** @import { CarlosFrame } from "./carlos-frame.js" */

/** @param {Event} event @returns {Event} */
const original = (event) => /** @type {CustomEvent<{ event: Event }>} */ (event).detail.event;

class AppSite extends View {
  /** @type {string | null} */
  _appId = null;
  /** @type {string | null} */
  _origin = null;
  /** @type {string | null} */
  _window = null;
  /** The frames mounted. @type {WeakSet<Element>} */
  _mounted = new WeakSet();
  _accessed = /** The frames wired to the broker. @type {WeakSet<Element>} */ (new WeakSet());
  /** The token each frame's field script signs its lines with. @type {WeakMap<Element, string>} */
  _fieldTokens = new WeakMap();
  /** How many times the window was opened at a route, as of the last look. */
  _routed = 0;

  connected() {
    const frame = this.closest(".fwin");
    const id = frame instanceof HTMLElement ? frame.dataset.app : undefined;
    if (id === undefined) return null;
    const appId = idOfWindow(id);
    if (appId === null) return null;
    this._appId = appId;
    this._window = id;
    this.$own(windows.onBack(id, () => this.back()));
    this.$own(windows.onHome(id, () => { const record = this.record(); if (record !== null) homeWindow(this, record, record.kind === "light" ? this._origin ?? "" : record.entry); }));
    this.$own(() => host.forget(appId));
    const route = effect(() => {
      const win = windows.list.value.find((entry) => entry.id === id);
      const host = this._host();
      const frame = host !== null && host.capabilities.history ? host.frame : null;
      const routed = win?.routed ?? 0;
      const again = routed !== this._routed;
      this._routed = routed;
      if (this._origin !== null && frame !== null && this._mounted.has(frame)) followRoute(this, frame, this._origin, win?.route ?? null, again);
    });
    this.$own(() => route.dispose());
    const record = this.record();
    if (record !== null && record.kind === "light") void this._loadOrigin(record);
    return null;
  }

  disconnected() {
    if (this._window !== null) tools.unregister("window", this._window);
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

  /** @returns {CarlosFrame | null} */
  _host() {
    return /** @type {CarlosFrame | null} */ (this.querySelector("carlos-frame"));
  }

  /** @returns {FrameElement | null} */
  _frame() {
    const host = this._host();
    return host === null ? null : host.frame;
  }

  /** @param {Installed} record @returns {string} */
  _label(record) {
    const current = this.record() ?? record;
    return current.kind === "light" ? this._origin ?? "" : current.entry;
  }

  /** @param {string} text */
  _loaded(text) {
    this._log("info", text);
    const frame = this._frame();
    if (frame !== null) markFrame(frame);
  }

  /**
   * Back goes back in the page's own history; with nothing to go back to, the window goes home as
   * Back does anywhere else. The frame answers whether it can go back later, so the press is taken
   * at once and Home follows when it cannot.
   * @returns {boolean}
   */
  back() {
    const frame = this._frame();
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
    else this._log("warn", "new window without a URL");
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
    attachFrameBlocking(frame, (host, url, type) => browser.isBlocked(host, url, type, hostOf(record.entry)), (host) => { this._log("info", "blocked " + host); browser.blockRequest("", host); });
    const handle = frameHandle(frame);
    try {
      const adapter = await apps.adapterOf(record.id);
      this._access(frame, record, originOfUrl(record.entry));
      if (handle.canAddScripts()) {
        const context = { token: this._fieldToken(frame), filters: browser.frameFilters(), entry: record.entry, adapter, noMenu: noMenuOn(), selectionToken: this._fieldToken(frame), accent: selectionAccent() };
        await Promise.resolve(addLayers(handle, layersFor("site", context), context)).catch((error) => this._log("warn", "could not install the adapter: " + String(error)));
      }
      handle.resetZoom();
    } catch (error) {
      this._log("warn", "could not read the adapter: " + String(error));
    }
    await applyFrameIdentity(frame, hostOf(record.entry));
    if (frame.isConnected && unnavigated(frame)) frame.setAttribute("src", wakeAddress(record.entry, windows.list.peek().find((entry) => entry.id === windowId(record.id))?.route ?? null));
  }

  /** A Light app: its token and content script before it navigates, then its origin. @param {FrameElement} frame @param {Installed} record @param {string} origin @returns {Promise<void>} */
  async _mountLight(frame, record, origin) {
    const address = wakeAddress(origin, windows.list.peek().find((entry) => entry.id === windowId(record.id))?.route ?? null);
    let patterns = ["http://*/*", "https://*/*"];
    try {
      patterns = [new URL(origin).origin + "/*"];
    } catch {}
    const token = this._fieldToken(frame);
    this._access(frame, record, origin);
    await attachFrame(frame, record, { kind: "app", origin: address, fieldToken: token, urlPatterns: patterns, attached: this._mounted, log: (level, text) => this._log(level, text), resumed: hasAddress(this) });
  }

  /** A Light app in a browser tab: its bundle from the page's build in an iframe, with its host session. @param {Installed} record @returns {Promise<void>} */
  async _mountTab(record) {
    const frame = this._frame();
    if (frame === null) return;
    await attachFrame(frame, record, { kind: "app", attached: this._mounted, log: (level, text) => this._log(level, text) });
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
      const report = selectionMessage(token, message);
      if (report !== null) {
        selection.report(/** @type {FrameElement} */ (/** @type {unknown} */ (frame)), report);
        return;
      }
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

  /**
   * @param {Installed} record
   * @param {{ src?: string, title?: string, partition?: string, style?: string }} options
   */
  _frameTemplate(record, options) {
    const capabilities = frameCapabilities();
    const current = () => this.record() ?? record;
    const light = () => current().kind === "light";
    const onLoad = capabilities.scripts
      ? () => this._loaded("loaded " + this._label(record))
      : record.kind === "light"
        ? () => { void this._mountTab(this.record() ?? record); }
        : () => this._log("info", "loaded " + (this.record() ?? record).entry);
    return html`<carlos-frame
      class=${"view" + (capabilities.scripts ? " carlos-frame" : "")}
      src=${options.src ?? nothing}
      title=${options.title ?? nothing}
      partition=${options.partition ?? nothing}
      style=${options.style ?? nothing}
      @start=${() => this._log("info", "loading " + this._label(record))}
      @load=${onLoad}
      @abort=${(event) => this._log("info", "load aborted " + String(original(event)))}
      @commit=${(event) => commitRoute(this, original(event), current(), light() ? this._origin : null)}
      @new-window=${(event) => this._newWindow(original(event))}
    ></carlos-frame>`;
  }

  render() {
    const record = this.record();
    if (record === null) return nothing;
    if (windows.list.value.find((entry) => entry.id === windowId(record.id))?.asleep === true) return html`<div class="view"></div>`;
    this.style.setProperty("--carlos-app-color", record.color.length > 0 ? record.color : "var(--color-surface)");
    this.style.setProperty("--carlos-app-fg", textOn(record.color));
    const capabilities = frameCapabilities();
    if (record.kind === "light") {
      if (this._origin === null) return html`<div class="view"></div>`;
      if (this._origin.length === 0) return html`<div class="views"><carlos-app-site-fallback .record=${record} .mode=${"carlos"}></carlos-app-site-fallback></div>`;
      const origin = this._origin;
      if (!capabilities.scripts)
        return html`<div class="views">${this._frameTemplate(record, { src: wakeAddress(origin, windows.list.value.find((entry) => entry.id === windowId(record.id))?.route ?? null), title: record.name })}</div>`;
      return this._frameTemplate(record, { partition: partitionFor("app", { id: record.id }), style: "display:block;" });
    }
    if (capabilities.scripts)
      return this._frameTemplate(record, { partition: partitionFor("app", { id: record.id }), style: "display:block;" });
    if (opensInFrame(record.entry, FRAMEABLE_HOSTS))
      return this._frameTemplate(record, { src: record.entry });
    return html`<div class="views"><carlos-app-site-fallback .record=${record} .mode=${"outside"}></carlos-app-site-fallback></div>`;
  }

  updated() {
    const record = this.record();
    if (record === null) return;
    const host = this._host();
    if (host === null) {
      if (this._window !== null) tools.unregister("window", this._window);
      return;
    }
    if (!host.capabilities.scripts) {
      if (this._window !== null) tools.unregister("window", this._window);
      return;
    }
    const frame = host.frame;
    if (frame === null) return;
    if (this._window !== null) tools.register("window", this._window, tagOf(frame));
    if (record.kind === "light") {
      const origin = this._origin;
      if (origin !== null && origin.length > 0) void this._mountLight(frame, record, origin);
      return;
    }
    void this._mount(frame, record);
  }
}
View.register("carlos-app-site", AppSite);