import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { appUrl } from "@lightstart/app";
import app from "../app.js";
import appearance from "../controllers/appearance.js";
import onboarding from "../controllers/onboarding.js";
import look from "../controllers/look.js";
import pin from "../controllers/pin.js";
import system from "../controllers/system.js";
import language from "../controllers/language.js";
import { FONTS, backgroundFile } from "../lib/appearance.js";
import { LANGUAGE_CHOICES } from "../lib/settings.js";
import { localeOf } from "../lib/locale.js";
import { LAYOUTS } from "../lib/layouts.js";
import { THEMES } from "../lib/themes.js";

/** The presets in the order the first run offers them. @type {string[]} */
const THEME_ORDER = ["cobalt", "palette", "night", "day", "forest", "crimson", "graphite", "plum"];
import { animate } from "../attach/motion.js";
import { STEP_COUNT, firstNameOf, primaryLabel, wordsFor } from "../lib/onboarding.js";

const NAME = app.title ?? app.name;
const SWIPE_EDGE = 80;
const SWIPE_DISTANCE = 60;

class OnboardingView extends View {
  /** @type {number | null} */
  _lastStep = null;
  _wasShown = false;
  _closing = false;
  /** @type {{ x: number, y: number } | null} */
  _swipe = null;

  connected() {
    this.classList.add("onboarding");
    onboarding.preselectLanguage(navigator.language);
    this.setAttribute("role", "dialog");
    this.setAttribute("aria-modal", "true");
    this.setAttribute("aria-label", t("onboarding.aria", { name: NAME }));
    this.addEventListener("pointerdown", (/** @type {PointerEvent} */ event) => {
      this._swipe = { x: event.clientX, y: event.clientY };
    });
    this.addEventListener("pointerup", (/** @type {PointerEvent} */ event) => {
      const start = this._swipe;
      this._swipe = null;
      if (start === null) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (start.x < SWIPE_EDGE && dx > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) onboarding.backStep();
    });
  }

  updated() {
    const shown = onboarding.shown.value;
    this.hidden = !shown;
    if (shown) this.id = "onboarding";
    else this.removeAttribute("id");
    const opened = shown && !this._wasShown;
    this._wasShown = shown;
    const step = onboarding.step.value;
    if (shown && (opened || this._lastStep !== step)) {
      this._animateStep(this._lastStep === null ? 1 : step >= this._lastStep ? 1 : -1);
      this._lastStep = step;
    }
    if (!shown) this._lastStep = null;
    if (onboarding.closing.value && !this._closing) {
      this._closing = true;
      const fold = animate(this, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.96)" }], { duration: "page", easing: "ease-in", fill: "both" });
      void fold.finished.then(() => onboarding.complete(), () => undefined);
    }
    if (!onboarding.closing.value) {
      if (this._closing) for (const animation of this.getAnimations()) animation.cancel();
      this._closing = false;
    }
  }

  /** @param {number} direction */
  _animateStep(direction) {
    const step = this.querySelector(".onboarding-step");
    if (!(step instanceof HTMLElement)) return;
    animate(
      step,
      direction > 0
        ? [{ opacity: 0, transform: "translateX(24px)" }, { opacity: 1, transform: "none" }]
        : [{ opacity: 0, transform: "translateX(-24px)" }, { opacity: 1, transform: "none" }],
      { duration: "page", easing: "ease", fill: "backwards" },
    );
  }

  dots() {
    const step = onboarding.step.value;
    return html`<div class="onboarding-dots">${Array.from({ length: STEP_COUNT }, (_, index) => html`<span class=${"onboarding-dot" + (index === step ? " on" : "")}></span>`)}</div>`;
  }

  foot() {
    const step = onboarding.step.value;
    const primary = step === STEP_COUNT - 1
      ? () => void onboarding.finish()
      : step === 1
        ? () => {
            void onboarding.savePerson();
            onboarding.nextStep();
          }
        : () => onboarding.nextStep();
    return html`<div class="onboarding-foot">
      ${system.mode.value === "desktop" && step > 0 ? html`<button type="button" class="onboarding-back" @click=${() => onboarding.backStep()}>${t("onboarding.back")}</button>` : nothing}
      <button type="button" class="onboarding-primary" @click=${primary}>${primaryLabel(step)}</button>
    </div>`;
  }

  stepHello() {
    return html`<div class="onboarding-step" data-step="hello">
      <h1 class="onboarding-title">${NAME}</h1>
      <p class="onboarding-lead">${t(wordsFor(system.mode.value, "onboarding.hello.lead"))}</p>
      <div class="onboarding-section">
        <div class="onboarding-eyebrow">${t("onboarding.language")}</div>
        <div class="onboarding-themes">${LANGUAGE_CHOICES.map(([id, name]) => {
          const chosen = String(id) === language.current.value;
          return html`
          <button type="button" class=${"onboarding-theme" + (chosen ? " on" : "")} data-id=${String(id)}
            aria-pressed=${chosen ? "true" : "false"} @click=${() => void language.set(String(id))}>${name}</button>`;
        })}</div>
      </div>
    </div>`;
  }

  personPreview() {
    const picture = onboarding.picture.value;
    const url = picture !== null ? picture : appUrl("/assets/wallpapers/" + backgroundFile(appearance.background.value));
    const name = onboarding.name.value.trim().length > 0 ? onboarding.name.value.trim() : t("onboarding.you.fallbackName");
    return html`<div class="onboarding-person" style=${"--carlos-person-picture:url(\"" + url + "\")"}>
      <span class="onboarding-person-greet">${t("home.greet.afternoon")}</span>
      <span class="onboarding-person-name">${name}</span>
      <span class="onboarding-person-day">${new Intl.DateTimeFormat(localeOf(), { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</span>
    </div>`;
  }

  stepYou() {
    const picture = onboarding.picture.value;
    return html`<div class="onboarding-step" data-step="you">
      <h2 class="onboarding-heading">${t("onboarding.you.title")}</h2>
      <lc-input type="text" class="onboarding-field" placeholder=${t("onboarding.you.namePlaceholder")} aria-label=${t("onboarding.you.namePlaceholder")} .value=${onboarding.name.value}
        @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => { onboarding.name.value = event.detail.value; }}></lc-input>
      ${this.personPreview()}
      <div class="onboarding-pictures">
        <button type="button" class=${"onboarding-picture" + (picture === null ? " on" : "")} aria-pressed=${picture === null ? "true" : "false"}
          @click=${() => onboarding.choosePicture(null)}>${t("onboarding.you.useBackground")}</button>
        <button type="button" class=${"onboarding-picture" + (picture !== null ? " on" : "")} aria-pressed=${picture !== null ? "true" : "false"}
          @click=${() => void onboarding.openPhotos()}>${t("onboarding.you.choosePhoto")}</button>
      </div>
    </div>`;
  }

  /** @param {number} width */
  preview(width) {
    return html`<carlos-preview .width=${width} .name=${onboarding.name.value} .picture=${onboarding.picture.value ?? ""}></carlos-preview>`;
  }

  stepYours() {
    const layout = look.layout.value.id;
    const theme = look.theme.value.id;
    const font = appearance.font.value;
    return html`<div class="onboarding-step" data-step="yours">
      <h2 class="onboarding-heading">${t("onboarding.yours.title")}</h2>
      <div class="onboarding-section">
        <div class="onboarding-eyebrow">${t("onboarding.yours.layout")}</div>
        <div class="onboarding-themes">${LAYOUTS.filter((entry) => !entry.soon).map((entry) => html`
          <button type="button" class=${"onboarding-theme" + (entry.id === layout ? " on" : "")} data-id=${entry.id}
            aria-pressed=${entry.id === layout ? "true" : "false"} @click=${() => void look.setLayout(entry.id)}>${entry.name}</button>`)}</div>
      </div>
      <div class="onboarding-section">
        <div class="onboarding-eyebrow">${t("onboarding.yours.theme")}</div>
        <div class="onboarding-themes">${THEME_ORDER.map((id) => html`
          <button type="button" class=${"onboarding-theme" + (id === theme ? " on" : "")} data-id=${id}
            style=${"background:" + THEMES[id].ground + ";color:" + THEMES[id].ink}
            aria-pressed=${id === theme ? "true" : "false"} @click=${() => void look.setTheme(id)}>${THEMES[id].name}</button>`)}</div>
      </div>
      <div class="onboarding-section">
        <div class="onboarding-eyebrow">${t("onboarding.yours.type")}</div>
        <div class="onboarding-fonts">${FONTS.map((entry) => html`
          <button type="button" class=${"onboarding-font" + (entry.id === font ? " on" : "")} data-id=${entry.id}
            aria-label=${entry.name} aria-pressed=${entry.id === font ? "true" : "false"} style=${"font-family:\"" + entry.family + "\", sans-serif"}
            @click=${() => void appearance.setFont(entry.id)}>
            <span class="onboarding-font-aa">Aa</span><span class="onboarding-font-name">${entry.name}</span>
          </button>`)}</div>
      </div>
    </div>`;
  }

  stepPin() {
    return html`<div class="onboarding-step" data-step="pin">
      <h2 class="onboarding-heading">${t(wordsFor(system.mode.value, "onboarding.pin.title"))}</h2>
      <p class="onboarding-lead">${t(wordsFor(system.mode.value, "onboarding.pin.lead"))}</p>
      <div class="onboarding-pictures">
        <button type="button" class="onboarding-picture on" @click=${() => pin.open("set")}>${t("onboarding.pin.set")}</button>
        <button type="button" class="onboarding-picture" @click=${() => onboarding.nextStep()}>${t("onboarding.pin.later")}</button>
      </div>
    </div>`;
  }

  stepReady() {
    const first = firstNameOf(onboarding.name.value);
    return html`<div class="onboarding-step" data-step="ready">
      <h1 class="onboarding-title">${first.length > 0 ? t("onboarding.ready.titleName", { name: first }) : t("onboarding.ready.title")}</h1>
      <p class="onboarding-lead">${t(wordsFor(system.mode.value, "onboarding.ready.lead"))}</p>
      <div class="onboarding-preview onboarding-ready-preview">${this.preview(220)}</div>
    </div>`;
  }

  photoSheet() {
    const photos = onboarding.photos.value;
    return html`<carlos-sheet ?open=${true} @close=${() => onboarding.closePhotos()}>
      <div class="onboarding-sheet-head">
        <h3 class="onboarding-sheet-title">${t("onboarding.photo.title")}</h3>
        <button type="button" class="onboarding-sheet-cancel" @click=${() => onboarding.closePhotos()}>${t("onboarding.photo.cancel")}</button>
      </div>
      <div class="onboarding-sheet-grid">
        ${onboarding.photoLoading.value
          ? nothing
          : photos.length === 0
            ? html`<p class="onboarding-note">${t("onboarding.photo.none")}</p>`
            : photos.map((thumb) => key(thumb.name, html`
              <button type="button" class="onboarding-sheet-photo" aria-label=${t("onboarding.photo.label", { name: thumb.name })} @click=${() => onboarding.pickPhoto(thumb.data)}>
                <img src=${thumb.data} alt="">
              </button>`))}
      </div>
    </carlos-sheet>`;
  }

  render() {
    const shown = onboarding.shown.value;
    const closing = onboarding.closing.value;
    if (!shown && !closing) return nothing;
    const step = onboarding.step.value;
    return html`
      ${shown ? html`<div class="onboarding-panel">
        ${this.dots()}
        <div class="onboarding-body">
          ${step === 0 ? this.stepHello() : step === 1 ? this.stepYou() : step === 2 ? this.stepYours() : step === 3 ? this.stepPin() : this.stepReady()}
        </div>
        ${this.foot()}
      </div>` : nothing}
      ${shown && onboarding.photoShown.value ? this.photoSheet() : nothing}
      <carlos-settings-pin></carlos-settings-pin>
    `;
  }
}

View.register("carlos-onboarding", OnboardingView);
