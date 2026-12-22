/**
 * @file The frame element the views draw: a `<controlledframe>` where the page has one, else an
 * `<iframe>`, made once with its partition set before its address and kept through renders and src
 * changes; it re-dispatches the inner frame's events in carlOS's names with the original event in
 * `detail.event`, and says what the inner element can do.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { nothing } from "@lightstart/light/html";
import { frameHandle } from "../attach/frame-handle.js";
import { hasControlledFrame } from "../attach/frame.js";
import { capabilitiesFor } from "../lib/frame-capabilities.js";

/** @import { FrameElement, FrameEventName } from "../attach/frame-handle.js" */
/** @import { FrameCapabilities } from "../lib/frame-capabilities.js" */

/** @type {Array<[FrameEventName, string]>} */
const EVENTS = [
  ["start", "start"],
  ["load", "load"],
  ["error", "error"],
  ["abort", "abort"],
  ["commit", "commit"],
  ["newWindow", "new-window"],
  ["permission", "permission"],
  ["console", "console"],
  ["gone", "gone"],
];

export class CarlosFrame extends View.props({
  src: T.string({ defaultValue: "" }),
  partition: T.string({ defaultValue: "" }),
  title: T.string({ defaultValue: "" }),
  /** The inner frame's `data-tab`: only the inner element carries it, so a lookup finds the frame. */
  tab: T.string({ defaultValue: "" }),
  /** The inner frame's `tabindex`, or "" for none: the element itself is never a focus stop. */
  tabstop: T.string({ defaultValue: "" }),
}) {
  /** @type {FrameElement | null} */
  _inner = null;
  /** @type {boolean | null} */
  _controlled = null;
  _appliedSrc = "";
  _appliedPartition = "";
  _appliedTitle = "";
  _appliedTab = "";
  _appliedTabstop = "";

  /** @returns {boolean} */
  _isControlled() {
    if (this._controlled === null) this._controlled = hasControlledFrame();
    return this._controlled;
  }

  /** @returns {FrameCapabilities} */
  get capabilities() {
    return capabilitiesFor(this._isControlled());
  }

  /** @returns {FrameElement | null} */
  get frame() {
    return this._inner;
  }

  connected() {
    if (this._inner === null) this._create();
    return null;
  }

  updated() {
    this._sync();
  }

  _create() {
    const tag = this._isControlled() ? "controlledframe" : "iframe";
    const inner = /** @type {FrameElement} */ (/** @type {unknown} */ (document.createElement(tag)));
    if (this.partition.length > 0) inner.setAttribute("partition", this.partition);
    this._appliedPartition = this.partition;
    if (this.src.length > 0) inner.setAttribute("src", this.src);
    this._appliedSrc = this.src;
    if (this.title.length > 0) inner.setAttribute("title", this.title);
    this._appliedTitle = this.title;
    if (this.tab.length > 0) inner.setAttribute("data-tab", this.tab);
    this._appliedTab = this.tab;
    if (this.tabstop.length > 0) inner.setAttribute("tabindex", this.tabstop);
    this._appliedTabstop = this.tabstop;
    inner.setAttribute("style", "display:block;width:100%;height:100%;border:0;");
    this._inner = inner;
    this._wire(inner);
    this.appendChild(inner);
  }

  /** @param {FrameElement} inner */
  _wire(inner) {
    const handle = frameHandle(inner);
    /** @type {WeakSet<Event>} */
    const relayed = new WeakSet();
    /** @param {string} name @returns {(event: Event) => void} */
    const relay = (name) => (event) => {
      if (relayed.has(event)) return;
      relayed.add(event);
      this.$emit(name, { event });
    };
    for (const [source, name] of EVENTS) handle.on(source, relay(name));
  }

  _sync() {
    const inner = this._inner;
    if (inner === null) return;
    if (this.partition !== this._appliedPartition) {
      if (this.partition.length > 0) inner.setAttribute("partition", this.partition);
      else inner.removeAttribute("partition");
      this._appliedPartition = this.partition;
    }
    if (this.src !== this._appliedSrc) {
      if (this.src.length > 0) inner.setAttribute("src", this.src);
      else inner.removeAttribute("src");
      this._appliedSrc = this.src;
    }
    if (this.title !== this._appliedTitle) {
      if (this.title.length > 0) inner.setAttribute("title", this.title);
      else inner.removeAttribute("title");
      this._appliedTitle = this.title;
    }
    if (this.tab !== this._appliedTab) {
      if (this.tab.length > 0) inner.setAttribute("data-tab", this.tab);
      else inner.removeAttribute("data-tab");
      this._appliedTab = this.tab;
    }
    if (this.tabstop !== this._appliedTabstop) {
      if (this.tabstop.length > 0) inner.setAttribute("tabindex", this.tabstop);
      else inner.removeAttribute("tabindex");
      this._appliedTabstop = this.tabstop;
    }
  }

  render() {
    return nothing;
  }
}

View.register("carlos-frame", CarlosFrame);
