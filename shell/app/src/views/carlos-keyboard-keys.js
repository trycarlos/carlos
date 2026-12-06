/**
 * @file The keyboard's layer: its rows of letters or symbols, the third row's shift and Backspace
 * and the bottom row's space and Enter; or the number pad, for a number or a phone number. It also reads the board's keys for the presses, which map a
 * finger's point to a key across every row.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { variantsFor } from "../lib/keyboard.js";
import { DEFAULT_LAYOUT } from "../lib/keyboard-layout.js";

/** @import { Preview } from "./carlos-keyboard-preview.js" */
/** @import { Popup } from "./carlos-keyboard-variants.js" */

/** @typedef {{ key: string, base: string, char: string | null, action: string | null, repeat: boolean, variants: string[] }} Entry */

/**
 * The key with an id, anywhere in the board.
 * @param {ParentNode} root
 * @param {string} key
 * @returns {Element | null}
 */
export const elementOfKey = (root, key) => {
  for (const element of root.querySelectorAll("button.key")) if (element.getAttribute("data-key") === key) return element;
  return null;
};

/**
 * The key nearest a point, measured from its edges.
 * @param {ParentNode} root
 * @param {number} x
 * @param {number} y
 * @returns {Element | null}
 */
export const nearestKey = (root, x, y) => {
  /** @type {Element | null} */
  let best = null;
  let bestDistance = Infinity;
  for (const element of root.querySelectorAll("button.key")) {
    const rect = element.getBoundingClientRect();
    const dx = x < rect.left ? rect.left - x : x > rect.right ? x - rect.right : 0;
    const dy = y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = element;
    }
  }
  return best;
};

/**
 * What a key's data says, with the accents or symbols the layer and shift offer it.
 * @param {Element} element
 * @param {import("../lib/keyboard.js").Layer} layer
 * @param {import("../lib/keyboard.js").Shift} shift
 * @param {Readonly<Record<string, string>>} [letters] the layout's long-press letters
 * @returns {Entry}
 */
export const entryOfKey = (element, layer, shift, letters = DEFAULT_LAYOUT.variants) => {
  const char = element.getAttribute("data-char");
  const base = element.getAttribute("data-base") ?? "";
  const action = element.getAttribute("data-action");
  const key = element.getAttribute("data-key") ?? base;
  return {
    key,
    base,
    char,
    action,
    repeat: element.getAttribute("data-repeat") === "true",
    variants: char === null ? [] : variantsFor(layer, base, shift, letters),
  };
};

/**
 * The tile above a key, a little wider than it, for the preview of the key under a finger.
 * @param {Element} element
 * @param {Element} host
 * @returns {Preview}
 */
export const previewOf = (element, host) => {
  const keyRect = element.getBoundingClientRect();
  const baseRect = host.getBoundingClientRect();
  return {
    text: element.textContent ?? "",
    left: keyRect.left - baseRect.left - 7,
    width: keyRect.width + 14,
    bottom: baseRect.bottom - keyRect.top + 6,
  };
};

/**
 * The row of alternates above a held key, centred on it and kept inside the board.
 * @param {Element} element
 * @param {Element} host
 * @param {string[]} chars
 * @returns {Popup}
 */
export const popupOf = (element, host, chars) => {
  const keyRect = element.getBoundingClientRect();
  const baseRect = host.getBoundingClientRect();
  const width = chars.length * 40 + Math.max(0, chars.length - 1) * 4 + 8;
  const half = width / 2;
  const center = keyRect.left - baseRect.left + keyRect.width / 2;
  return {
    bottom: baseRect.bottom - keyRect.top + 6,
    left: Math.max(half + 4, Math.min(center, baseRect.width - half - 4)),
    chars,
    over: null,
  };
};

/**
 * The alternate under a point in a press's row, or null.
 * @param {ParentNode} root
 * @param {number} id
 * @param {number} x
 * @param {number} y
 * @returns {string | null}
 */
export const pickVariant = (root, id, x, y) => {
  const popup = root.querySelector('[data-press="' + String(id) + '"]');
  if (!(popup instanceof Element)) return null;
  for (const variant of popup.querySelectorAll(".variant")) {
    const rect = variant.getBoundingClientRect();
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return variant.getAttribute("data-char");
  }
  return null;
};

class KeyboardKeys extends View.props({
  layer: T.string({ defaultValue: "letters" }),
  shift: T.string({ defaultValue: "off" }),
  enter: T.string({ defaultValue: "enter" }),
  extra: T.string({ defaultValue: "." }),
  side: T.string({ defaultValue: "," }),
  layout: /** @type {import("@lightstart/light/types").TypeDefinition<import("../lib/keyboard-layout.js").Layout>} */ (T.object({ attribute: false, defaultValue: DEFAULT_LAYOUT })),
  down: /** @type {import("@lightstart/light/types").TypeDefinition<string[]>} */ (T.array({ defaultValue: [] })),
}) {
  render() {
    const layer = this.layer;
    if (layer === "pad") return html`<carlos-keyboard-pad .extra=${this.extra} .enter=${this.enter} .down=${this.down}></carlos-keyboard-pad>`;
    if (layer === "emoji") return html`<carlos-keyboard-emoji .enter=${this.enter} .down=${this.down}></carlos-keyboard-emoji>`;
    const chars = layer === "letters" ? this.layout.letters : this.layout.symbols;
    const upper = layer === "letters" && this.shift !== "off";
    return html`
      <carlos-keyboard-row .chars=${chars[0]} .upper=${upper} .down=${this.down}></carlos-keyboard-row>
      <carlos-keyboard-row .chars=${chars[1]} .upper=${upper} .down=${this.down} .inset=${chars[1].length < 10}></carlos-keyboard-row>
      <carlos-keyboard-third .chars=${chars[2]} .layer=${layer} .shift=${this.shift} .upper=${upper} .down=${this.down}></carlos-keyboard-third>
      <carlos-keyboard-bottom .layer=${layer} .upper=${upper} .enter=${this.enter} .side=${layer === "letters" ? this.side : ","} .down=${this.down}></carlos-keyboard-bottom>
    `;
  }
}

View.register("carlos-keyboard-keys", KeyboardKeys);
