import View from "@lightstart/light";
import { element, html, nothing } from "@lightstart/light/html";
import apps from "../controllers/apps.js";
import browser from "../controllers/browser.js";
import host from "../controllers/host-api.js";
import windows from "../controllers/windows.js";
import journal from "../controllers/journal.js";
import keyboard from "../controllers/keyboard.js";
import { opensInFrame } from "../lib/browser.js";
import { FRAME_READY, accessScripts, adapterScripts, fieldEdit, fieldScripts, newWindowRequest, originOfUrl, resetZoom } from "../lib/frame.js";
import { attachFrameAccess } from "../attach/frame-access.js";
import { attachFrame, frameTarget, hasControlledFrame, noMenuScripts } from "../attach/frame.js";
import { attachFrameBlocking } from "../attach/frame-blocking.js";
import { FRAMEABLE_HOSTS } from "../lib/frameable.js";
import { idOfWindow, textOn } from "../lib/installed.js";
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
    this.$own(() => host.forget(appId));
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

  /** @returns {boolean} */
  back() {
    const frame = /** @type {FrameElement | null} */ (this.querySelector("controlledframe, iframe"));
    if (frame === null) return false;
    const can = typeof frame.canGoBack === "function" ? frame.canGoBack() : false;
    if (can !== true) return false;
    if (typeof frame.back === "function") frame.back();
    else if (typeof frame.goBack === "function") frame.goBack();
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
    attachFrameBlocking(frame, (host) => browser.isBlocked(host), (host) => this._log("info", "blocked " + host));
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
    if (frame.isConnected && !frame.hasAttribute("src")) frame.setAttribute("src", record.entry);
  }

  /** A Light app: its token and content script before it navigates, then its origin. @param {FrameElement} frame @param {Installed} record @param {string} origin @returns {Promise<void>} */
  async _mountLight(frame, record, origin) {
    let patterns = ["http://*/*", "https://*/*"];
    try {
      patterns = [new URL(origin).origin + "/*"];
    } catch {}
    const fields = [...fieldScripts(this._fieldToken(frame), patterns), ...accessScripts(this._fieldToken(frame), patterns)];
    this._access(frame, record, origin);
    await attachFrame(frame, record, { origin, attached: this._mounted, log: (level, text) => this._log(level, text), extra: fields });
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
      const editing = fieldEdit(this._fieldTokens.get(frame) ?? "", message);
      if (editing !== null) {
        keyboard.frameField(editing.edit, frameTarget(/** @type {FrameElement & HTMLElement} */ (frame)), editing.field);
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

  /** @param {Installed} record */
  onCarlos(record) {
    return html`
      <div class="view outside">
        <div class="outside-card">
          <carlos-app-mark class="outside-mark" .app=${record}></carlos-app-mark>
          <h2>${record.name} runs on carlOS</h2>
          <p>On a carlOS phone it opens right here, in its own window. A browser tab cannot run an installed app.</p>
        </div>
      </div>
    `;
  }

  /** @param {Installed} record */
  outside(record) {
    const host = (() => {
      try {
        return new URL(record.entry).hostname.replace(/^www\./, "");
      } catch {
        return record.name;
      }
    })();
    return html`
      <div class="view outside">
        <div class="outside-card">
          <carlos-app-mark class="outside-mark" .app=${record}></carlos-app-mark>
          <h2>${record.name} opens in a new tab</h2>
          <p>On a carlOS phone it opens right here. In a browser tab, ${host} doesn't allow being shown inside another page.</p>
          <button type="button" class="outside-open" @click=${() => window.open(record.entry, "_blank", "noopener")}>Open ${host}</button>
        </div>
      </div>
    `;
  }

  render() {
    const record = this.record();
    if (record === null) return nothing;
    this.style.setProperty("--carlos-app-color", record.color.length > 0 ? record.color : "var(--color-surface)");
    this.style.setProperty("--carlos-app-fg", textOn(record.color));
    if (record.kind === "light") {
      if (!hasControlledFrame()) return html`<div class="views">${this.onCarlos(record)}</div>`;
      if (this._origin === null) return html`<div class="view"></div>`;
      if (this._origin.length === 0) return html`<div class="views">${this.onCarlos(record)}</div>`;
      const origin = this._origin;
      return element("controlledframe", {
        class: "view",
        partition: "persist:app-" + record.id,
        style: "display:block;",
        "@loadstart": () => this._log("info", "loading " + origin),
        "@loadstop": () => this._log("info", "loaded " + origin),
        "@loadabort": (/** @type {Event} */ event) => this._log("info", "load aborted " + String(event)),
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
        "@newwindow": (/** @type {Event} */ event) => this._newWindow(event),
      }, nothing);
    if (opensInFrame(record.entry, FRAMEABLE_HOSTS))
      return element("iframe", {
        class: "view",
        src: record.entry,
        "@load": () => this._log("info", "loaded " + record.entry),
      }, nothing);
    return html`<div class="views">${this.outside(record)}</div>`;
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