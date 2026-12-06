/**
 * @file Settings' Lock screen page: the typeface lock screens and homes draw with, and what the lock
 * may show. Which lock screen, and its colours, are Settings › Look's (the layout and the theme).
 */
import View from "@lightstart/light";
import { html, key } from "@lightstart/light/html";
import lockLook from "../controllers/lock-look.js";
import pin from "../controllers/pin.js";
import { FONTS, fontOf } from "../lib/appearance.js";
import { button, endBox, group, item, toggle } from "./carlos-settings-parts.js";

/** @import { Template } from "./carlos-settings-parts.js" */

class SettingsLock extends View {
  connected() {
    void pin.refresh();
    return null;
  }

  /** The PIN row: set one when the lock is a swipe, else change or remove it. @returns {Template} */
  pinRow() {
    const required = pin.required.value;
    return item("PIN", required
      ? "Your PIN unlocks the phone and is the password for your account."
      : "No PIN: the lock is a swipe. A PIN also becomes your account's password.",
    endBox(required
      ? html`${button("Change PIN", () => pin.open("change"))} ${button("Remove PIN", () => pin.open("remove"))}`
      : button("Set a PIN", () => pin.open("set"))));
  }

  /** @param {string} title @param {ReadonlyArray<unknown>} nodes @returns {Template} */
  section(title, nodes) {
    return html`
      <div class="look-section">
        <div class="settings-eyebrow">${title}</div>
        ${nodes}
      </div>
    `;
  }

  /** @param {{ id: string, name: string, family: string }} font @param {string} chosen @returns {Template} */
  fontButton(font, chosen) {
    const on = font.id === chosen;
    return html`
      <button type="button" class=${"lock-font" + (on ? " on" : "")} aria-label=${font.name} aria-pressed=${on ? "true" : "false"}
        style=${"font-family: \"" + font.family + "\", sans-serif"}
        @click=${() => void lockLook.setFont(font.id)}>
        <span class="lock-font-aa">Aa</span>
        <span class="lock-font-name">${font.name}</span>
      </button>
    `;
  }

  /**
   * @param {string} label
   * @param {string} choice
   * @param {ReadonlyArray<readonly [string, string]>} options
   * @param {(value: string) => void} pick
   * @returns {Template}
   */
  choice(label, choice, options, pick) {
    return html`
      <lc-segmented class="lock-seg" label=${label} .options=${options.map(([value, name]) => ({ value, label: name }))} value=${choice}
        @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => pick(String(event.detail.value))}></lc-segmented>
    `;
  }

  render() {
    const currentFont = fontOf(lockLook.font.value);
    const privacy = lockLook.privacy.value;
    const rows = [
      item("Messages", "Who wrote, or only how many", endBox(this.choice("Messages", privacy.messages,
        [["names", "Names"], ["count", "How many"]], (value) => void lockLook.setPrivacy({ messages: value === "names" ? "names" : "count" })))),
      item("Next task", "Its title, or only how many are left", endBox(this.choice("Next task", privacy.task,
        [["title", "Title"], ["count", "How many"]], (value) => void lockLook.setPrivacy({ task: value === "count" ? "count" : "title" })))),
      item("Weather", "Here and now", endBox(toggle(privacy.weather, "Weather", false, () => void lockLook.setPrivacy({ weather: !privacy.weather })))),
      item("What's playing", "The song and the artist", endBox(toggle(privacy.music, "What's playing", false, () => void lockLook.setPrivacy({ music: !privacy.music })))),
    ];
    return html`
      ${group("Security", [this.pinRow()])}
      ${this.section("Typeface", [
        html`
          <div class="lock-fonts">
            ${FONTS.map((font) => key(font.id, this.fontButton(font, currentFont)))}
          </div>
        `,
      ])}
      ${group("On the lock screen", rows)}
      <carlos-settings-pin></carlos-settings-pin>
    `;
  }
}

View.register("carlos-settings-lock", SettingsLock);
