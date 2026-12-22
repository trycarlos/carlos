/**
 * @file A component's package in the frame the shell keeps for it (ARCHITECTURE.md, "Components": the lock's,
 * the home's, the keyboard's): a controlled frame at the package's own origin on carlOS, which
 * reaches nothing beyond that origin (confineToOrigin), an iframe from the copy of its bundle in the
 * page's own build in a tab, with the host session its requests go through. It runs the health
 * check: a package that has not said its first frame is drawn within its component's time, counted
 * only while the screen is on (with the screen off Chromium draws no frames, and a package waiting
 * for one to say so cannot), asks its parent for the fallback. The parent chooses the package and
 * owns what the fallback is; this view only draws and wires it.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { effect } from "@lightstart/light/signals";
import apps from "../controllers/apps.js";
import host from "../controllers/host-api.js";
import journal from "../controllers/journal.js";
import power from "../controllers/power.js";
import { attachFrame, confineToOrigin, frameCapabilities } from "../attach/frame.js";
import { COMPONENTS, folderOf, installedOf, sourceOf } from "../lib/components.js";
import { partitionFor } from "../lib/frame-kinds.js";

/** @import { App } from "../../../backend/contract.ts" */
/** @import { CarlosFrame } from "./carlos-frame.js" */

/**
 * What the frame tells its parent: where the package is served from (its origin, or its folder in
 * a tab), or that it failed (no origin to serve it from, or no first frame in time).
 * @typedef {{ type: "placed", base: string } | { type: "failed", reason: string }} ComponentFrameEvent
 */

const FrameProps = View.props({
  component: T.string({ defaultValue: "" }),
  record: /** @type {import("@lightstart/light/types").TypeDefinition<App | null>} */ (T.object({ attribute: false, defaultValue: null })),
  shown: T.boolean({ attribute: false, defaultValue: false }),
  ground: T.string({ defaultValue: "" }),
});

class ComponentFrame extends FrameProps {
  /** @type {"deciding" | "controlled" | "iframe" | "failed"} */
  _phase = "deciding";
  _id = "";
  _origin = "";
  _src = "";
  _deciding = false;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _timer = null;
  /** @type {WeakSet<Element>} */
  _attached = new WeakSet();
  /** @type {WeakSet<Document>} */
  _tabs = new WeakSet();
  /** The frames already kept to their origin. @type {WeakSet<Element>} */
  _confined = new WeakSet();

  connected() {
    const follow = effect(() => {
      const on = power.screenOn.value;
      this._health(on);
    });
    this.$own(() => follow.dispose());
    this.$own(() => this._teardown());
    return null;
  }

  updated() {
    const definition = this._definition();
    if (definition === null) return;
    this.classList.add(definition.name + "-frame");
    if (this.ground.length > 0) this.style.background = this.ground;
    const record = this.record;
    if (record === null) {
      this._teardown();
      return;
    }
    if (record.id !== this._id) {
      this._teardown();
      this._id = record.id;
    }
    if (this._phase === "deciding" && !this._deciding) void this._decide(record);
    this._health(power.screenOn.peek());
    this._bind(record);
  }

  /** @returns {import("../lib/components.js").Component | null} */
  _definition() {
    return Object.values(COMPONENTS).find((one) => one.name === this.component) ?? null;
  }

  /** @param {string} level @param {string} text */
  _log(level, text) {
    journal.write(level, this.component + " " + this._id + ": " + text);
  }

  _teardown() {
    this._stopTimer();
    if (this._id.length > 0) host.forget(this._id);
    this._id = "";
    this._origin = "";
    this._src = "";
    this._phase = "deciding";
    this._deciding = false;
  }

  /** @param {string} reason */
  _fail(reason) {
    this._stopTimer();
    this._phase = "failed";
    this._log("warn", reason);
    this.$emit("carlos-component-frame", /** @type {ComponentFrameEvent} */ ({ type: "failed", reason }));
  }

  _stopTimer() {
    if (this._timer === null) return;
    clearTimeout(this._timer);
    this._timer = null;
  }

  /**
   * The health check: the package's time runs while the screen is on and it has not said it is
   * shown, and starts again whole when the screen comes back on.
   * @param {boolean} screenOn
   */
  _health(screenOn) {
    const definition = this._definition();
    const placed = this._phase === "controlled" || this._phase === "iframe";
    if (definition === null || !placed || this.shown || !screenOn) {
      this._stopTimer();
      return;
    }
    if (this._timer !== null) return;
    const within = definition.shownWithin;
    this._timer = setTimeout(() => {
      this._timer = null;
      if (!this.isConnected || this.shown || !power.screenOn.peek()) return;
      this._fail("did not draw within " + String(within) + " ms of the screen being on; the fallback stands in");
    }, within);
  }

  /** @param {App} record */
  async _decide(record) {
    const definition = this._definition();
    if (definition === null) return;
    this._deciding = true;
    if (frameCapabilities().scripts) {
      let origin = "";
      try {
        origin = await apps.originOf(record.id);
      } catch {
        origin = "";
      }
      if (!this.isConnected || this._id !== record.id) return;
      this._deciding = false;
      if (typeof origin !== "string" || origin.length === 0) {
        this._fail("has no origin to be served from");
        return;
      }
      this._origin = origin;
      this._phase = "controlled";
    } else {
      this._deciding = false;
      this._src = sourceOf(definition, record);
      this._phase = "iframe";
    }
    this.$emit("carlos-component-frame", /** @type {ComponentFrameEvent} */ ({ type: "placed", base: this._origin.length > 0 ? this._origin : folderOf(this._src) }));
    this._health(power.screenOn.peek());
    void this.$requestUpdate();
  }

  /** @param {App} record */
  _bind(record) {
    if (this._phase !== "controlled") return;
    const host = /** @type {CarlosFrame | null} */ (this.querySelector("carlos-frame"));
    const frame = host === null ? null : host.frame;
    if (frame === null) return;
    if (!this._confined.has(frame)) {
      this._confined.add(frame);
      if (!confineToOrigin(frame, this._origin, (host) => this._log("warn", "refused a request to " + host + ": a component reaches only its own origin")))
        this._log("warn", "could not keep its frame to its origin");
    }
    void attachFrame(frame, installedOf(record), { kind: "component", origin: this._origin, attached: this._attached, log: (level, text) => this._log(level, text) });
  }

  /** @param {Event} event */
  _console(event) {
    const ev = /** @type {{ message?: unknown, consoleMessage?: { message?: unknown } }} */ (event);
    const message = typeof ev.message === "string" ? ev.message : ev.consoleMessage?.message;
    if (typeof message !== "string" || this._id.length === 0) return;
    host.accept(this._id, message);
  }

  _tabLoad() {
    const record = this.record;
    const host = /** @type {CarlosFrame | null} */ (this.querySelector("carlos-frame"));
    const frame = host === null ? null : host.frame;
    if (record === null || frame === null) return;
    void attachFrame(frame, installedOf(record), { kind: "component", attached: this._attached, tabs: this._tabs, log: (level, text) => this._log(level, text) });
  }

  render() {
    const definition = this._definition();
    const record = this.record;
    if (definition === null || record === null) return nothing;
    const view = definition.name + "-frame-view";
    if (this._phase === "controlled")
      return html`<carlos-frame
        class=${view + " carlos-frame"}
        partition=${partitionFor("component", { component: definition.name, id: record.id })}
        style="display:block;"
        @console=${(/** @type {Event} */ event) => this._console(/** @type {CustomEvent<{ event: Event }>} */ (event).detail.event)}
      ></carlos-frame>`;
    if (this._phase === "iframe")
      return html`<carlos-frame class=${view} src=${this._src} title=${record.name} @load=${() => this._tabLoad()}></carlos-frame>`;
    return nothing;
  }
}

View.register("carlos-component-frame", ComponentFrame);
