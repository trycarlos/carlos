/**
 * @file Settings' Lock screen page: the typeface lock screens and homes draw with, and what the lock
 * may show. Which lock screen, and its colours, are Settings › Look's (the layout and the theme).
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import lockLook from "../controllers/lock-look.js";
import pin from "../controllers/pin.js";
import { FONTS, fontOf } from "../lib/appearance.js";
import { pinShort, pinWords } from "../lib/pin.js";
import { button, endBox, group, item, toggle } from "./carlos-settings-parts.js";

/** @import { Template } from "./carlos-settings-parts.js" */

class SettingsLock extends View {
  connected() {
    void pin.refresh();
    return null;
  }

  /**
   * The lock secret's row: set a PIN when the lock is a swipe, else change the secret to a new PIN or
   * remove it; no action until identity has said which is set.
   * @returns {Template}
   */
  pinRow() {
    const said = pin.secret.value;
    if (said === null) return item(t("settings.lock.pin"), "", undefined, pin.secretError.value);
    const secret = said.owner;
    if (secret.kind === "none") return item(t("settings.lock.pin"), t("settings.lock.pinCaptionNone"), endBox(button(t("settings.lock.setPin"), () => void pin.open("set"))));
    /** @param {string} key */
    const words = (key) => t(pinWords(key, secret.kind));
    return item(words("settings.lock.pin"), words("settings.lock.pinCaptionSet"), endBox(html`${button(words("settings.lock.changePin"), () => void pin.open("change"))} ${button(words("settings.lock.removePin"), () => void pin.open("remove"))}`));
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
    const said = pin.secret.value;
    const privacy = lockLook.privacy.value;
    const rows = [
      item(t("settings.lock.messages"), t("settings.lock.messagesCaption"), endBox(this.choice(t("settings.lock.messages"), privacy.messages,
        [["names", t("settings.lock.names")], ["count", t("settings.lock.howMany")]], (value) => void lockLook.setPrivacy({ messages: value === "names" ? "names" : "count" })))),
      item(t("settings.lock.nextTask"), t("settings.lock.nextTaskCaption"), endBox(this.choice(t("settings.lock.nextTask"), privacy.task,
        [["title", t("settings.lock.title")], ["count", t("settings.lock.howMany")]], (value) => void lockLook.setPrivacy({ task: value === "count" ? "count" : "title" })))),
      item(t("settings.lock.weather"), t("settings.lock.weatherCaption"), endBox(toggle(privacy.weather, t("settings.lock.weather"), false, () => void lockLook.setPrivacy({ weather: !privacy.weather })))),
      item(t("settings.lock.playing"), t("settings.lock.playingCaption"), endBox(toggle(privacy.music, t("settings.lock.playing"), false, () => void lockLook.setPrivacy({ music: !privacy.music })))),
      item(t("settings.lock.live"), t("settings.lock.liveCaption"), endBox(toggle(privacy.live, t("settings.lock.live"), false, () => void lockLook.setPrivacy({ live: !privacy.live })))),
    ];
    return html`
      ${group(t("settings.lock.securityGroup"), [this.pinRow()])}
      ${said !== null && pinShort(said.owner, said.rules)
        ? html`<p class="settings-note">${t("settings.lock.shortPin", { min: said.rules.pin[0], max: said.rules.pin[1] })}</p>`
        : nothing}
      ${this.section(t("settings.lock.typefaceGroup"), [
        html`
          <div class="lock-fonts">
            ${FONTS.map((font) => key(font.id, this.fontButton(font, currentFont)))}
          </div>
        `,
      ])}
      ${group(t("settings.lock.onLockGroup"), rows)}
      <carlos-settings-pin></carlos-settings-pin>
    `;
  }
}

View.register("carlos-settings-lock", SettingsLock);
