/**
 * @file The shell's root: every layer of the page, and what the controllers' state says about the
 * document as a whole, bound here so no controller touches the page (CONVENTIONS.md): the size class
 * and the zoom, the theme's properties and scheme, the appearance (tiles, wallpaper, typeface,
 * navigation buttons, the developer menu), the body's classes (`locked`, `unlocking`, `covered`,
 * `home`). It also holds back a phone's long-press menu outside fields (Chromium's Back, Reload and
 * Inspect, which a phone's shell never shows; the developer menu lets it through), hands the
 * website's messages to the look, locks a phone once at the start, and takes the focus off whatever
 * had it when the phone locks. The person's activity, the power key and the page's visibility go to
 * the power and weather controllers; the bars' heights to the host API, for homes; the person's reduced-motion choice to the system's; the
 * keys to the browser's shortcuts; the system's player's audio element (attach/audio.js); the fields' focus, typing and caret to the keyboard, which it lets go of the focus when asked.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { effect } from "@lightstart/light/signals";
import { applyTheme } from "@lightstart/light/theme";
import { applyScheme } from "@lightstart/light/theme/color-scheme.js";
import { env } from "@lightstart/light/env";
import appearance from "../controllers/appearance.js";
import browser from "../controllers/browser.js";
import call from "../controllers/call.js";
import pageScreen from "../controllers/page-screen.js";
import hostApi from "../controllers/host-api.js";
import keyboard from "../controllers/keyboard.js";
import lock from "../controllers/lock.js";
import look from "../controllers/look.js";
import power, { ACTIVITY } from "../controllers/power.js";
import system from "../controllers/system.js";
import tools from "../controllers/tools.js";
import language from "../controllers/language.js";
import weather from "../controllers/weather.js";
import windows from "../controllers/windows.js";
import { EDITABLE, describeField, wordBefore } from "../lib/keyboard.js";
import { htmlLangOf } from "../lib/locale.js";
import { fieldAttrs, readWhole, typeInto } from "../attach/type.js";
import { readFieldText } from "../attach/field-text.js";
import { watchPresses } from "../attach/press.js";
import { attachAudio } from "../attach/audio.js";
import { attachToolsEdge } from "../attach/tools-edge.js";
import { attachPageScreen } from "../attach/page-screen.js";
import { frameCapabilities } from "../attach/frame.js";
import player from "../controllers/player.js";
import preferences from "../controllers/preferences.js";
import siteNotifications from "../controllers/site-notifications.js";

/**
 * What the keyboard knows of one of the shell's own fields: the word before the caret, whether it
 * is empty, what it asks for (its kind, its Enter, how it capitalises), and the text around its caret.
 * @param {Element} field
 * @returns {import("../controllers/keyboard.js").Field}
 */
const fieldOf = (field) => {
  const info = describeField(fieldAttrs(field));
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
    let caret = null;
    try {
      caret = field.selectionStart;
    } catch {}
    return { word: typeof caret === "number" ? wordBefore(field.value, caret) : null, empty: field.value === "", info, text: readFieldText(field) };
  }
  return { word: null, empty: (field.textContent || "") === "", info, text: readFieldText(field) };
};

class Root extends View {
  connected() {
    // Made on first reach: installed sites' notifications are caught from the start.
    void siteNotifications.$ready;
    keyboard.usePage({ focus: () => undefined, type: async (op) => typeInto(op, this._lastField), read: async (max) => readWhole(max, this._lastField), leave: async () => this._lastField instanceof HTMLElement && this._lastField.blur() });
    this.$own(() => keyboard.usePage(null));
    const page = document.documentElement;
    const body = document.body;
    const bound = [
      effect(() => {
        page.dataset.size = system.size.value;
        const zoom = system.zoom.value;
        page.style.zoom = zoom === 1 ? "" : String(zoom);
        const style = getComputedStyle(page);
        const read = (/** @type {string} */ name, /** @type {number} */ fallback) => {
          const value = parseFloat(style.getPropertyValue(name));
          return Number.isFinite(value) && value > 0 ? value : fallback;
        };
        hostApi.insets.value = { top: read("--carlos-status", 44), bottom: read("--layout-navbar-clear", 62) };
      }),
      effect(() => {
        applyTheme(look.lightTheme.value);
        applyScheme(look.theme.value.scheme);
        page.dataset.scheme = look.theme.value.scheme;
        page.dataset.colors = look.theme.value.id;
      }),
      effect(() => {
        page.dataset.tiles = appearance.tiles.value;
        page.style.setProperty("--carlos-wallpaper", 'url("' + appearance.wallpaperUrl.value + '")');
        page.style.setProperty("--font-family-base", appearance.fontFamily.value);
        page.style.setProperty("--font-mono", appearance.monoFontFamily.value);
        page.dataset.navbuttons = appearance.navButtons.value;
        if (appearance.devMenu.value) page.dataset.devmenu = "on";
        else delete page.dataset.devmenu;
      }),
      effect(() => {
        body.classList.toggle("covered", windows.covered.value);
        body.classList.toggle("home", windows.front.value === null);
        body.classList.toggle("fullscreen", windows.fullscreen.value !== null);
      }),
      effect(() => {
        const locked = lock.locked.value;
        body.classList.toggle("locked", locked);
        body.classList.toggle("unlocking", lock.leaving.value);
        if (locked && document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }),
      effect(() => lock.lockAtStart()),
      effect(() => body.classList.toggle("in-call", call.call.value !== null)),
      effect(() => body.classList.toggle("keyboard-open", keyboard.shown.value)),
      effect(() => {
        page.lang = htmlLangOf(language.current.value);
      }),
    ];
    this.$own(() => {
      for (const binding of bound) binding.dispose();
    });
    document.addEventListener("contextmenu", this._holdMenu, true);
    this.$own(() => document.removeEventListener("contextmenu", this._holdMenu, true));
    window.addEventListener("message", this._message);
    this.$own(() => window.removeEventListener("message", this._message));
    for (const name of ACTIVITY) document.addEventListener(name, this._activity, true);
    this.$own(() => {
      for (const name of ACTIVITY) document.removeEventListener(name, this._activity, true);
    });
    document.addEventListener("keydown", this._powerKey, true);
    this.$own(() => document.removeEventListener("keydown", this._powerKey, true));
    this.$own(attachToolsEdge(document));
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const followMotion = () => {
      system.reducedMotion.value = motion.matches;
    };
    followMotion();
    motion.addEventListener("change", followMotion);
    this.$own(() => motion.removeEventListener("change", followMotion));
    system.controlledFrames.value = frameCapabilities().anySite;
    const finePointer = matchMedia("(any-pointer: fine), (any-hover: hover)");
    const followPointer = () => system.setTabInput({ touch: env.isTouch, fine: finePointer.matches });
    followPointer();
    finePointer.addEventListener("change", followPointer);
    this.$own(() => finePointer.removeEventListener("change", followPointer));
    this.$own(attachPageScreen(pageScreen));
    this.$own(attachAudio(player));
    keyboard.useStorage(localStorage);
    preferences.carryFrom(localStorage, indexedDB);
    document.addEventListener("focusin", this._focusIn);
    document.addEventListener("input", this._fieldChanged, true);
    document.addEventListener("selectionchange", this._fieldChanged);
    document.addEventListener("focusout", this._focusOut);
    this._presses = watchPresses(document);
    this.$own(() => {
      this._presses?.detach();
      this._presses = null;
      document.removeEventListener("focusin", this._focusIn);
      document.removeEventListener("input", this._fieldChanged, true);
      document.removeEventListener("selectionchange", this._fieldChanged);
      document.removeEventListener("focusout", this._focusOut);
    });
    document.addEventListener("visibilitychange", this._visibility);
    this.$own(() => document.removeEventListener("visibilitychange", this._visibility));
  }

  /** @param {Event} event */
  _activity = (event) => power.activity(event.type);

  /** @param {KeyboardEvent} event */
  _powerKey = (event) => {
    if (event.key === "Power") {
      event.preventDefault();
      power.powerKey();
      return;
    }
    if (system.size.value === "expanded" && event.ctrlKey && event.altKey && !event.shiftKey && !event.metaKey && event.key.toLowerCase() === "t") {
      event.preventDefault();
      event.stopPropagation();
      if (tools.paneOpen.value) tools.closePane();
      else tools.openPane();
      return;
    }
    if (browser.shortcut({ key: event.key, ctrlKey: event.ctrlKey, shiftKey: event.shiftKey, altKey: event.altKey, metaKey: event.metaKey })) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  /** The shell's field focused last, which keys still reach while a keyboard package's frame has the focus. @type {Element | null} */
  _lastField = null;

  /** @param {FocusEvent} event */
  _focusIn = (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.matches(EDITABLE)) {
      this._lastField = target;
      keyboard.fieldFocused(fieldOf(target));
    } else if (target.tagName === "CONTROLLEDFRAME" && target.closest("carlos-keyboard") !== null) keyboard.pressStarted();
  };

  _fieldChanged = () => {
    const focused = document.activeElement;
    if (focused instanceof Element && focused.matches(EDITABLE)) keyboard.fieldChanged(fieldOf(focused));
  };

  /** Presses on the page, so a field that loses the focus to a tap closes the keyboard after it. @type {ReturnType<typeof watchPresses> | null} */
  _presses = null;

  /** @param {FocusEvent} event */
  _focusOut = (event) => {
    if (!(event.target instanceof Element) || !event.target.matches(EDITABLE)) return;
    const next = event.relatedTarget;
    if (next instanceof Element && (next.matches(EDITABLE) || next.tagName === "CONTROLLEDFRAME")) return;
    const leave = () => {
      const focused = document.activeElement;
      if (focused instanceof Element && (focused.matches(EDITABLE) || focused.tagName === "CONTROLLEDFRAME")) return;
      keyboard.fieldLeft();
    };
    if (this._presses === null) leave();
    else this._presses.later(leave);
  };

  _visibility = () => weather.visible(document.visibilityState !== "hidden");

  /** @param {Event} event */
  _holdMenu = (event) => {
    if (system.size.value !== "compact" || appearance.devMenu.value) return;
    const target = event.target;
    if (target instanceof Element && target.closest("input, textarea, [contenteditable]") !== null) return;
    event.preventDefault();
  };

  /** @param {MessageEvent} event */
  _message = (event) => look.heard(event.origin, event.data);

  render() {
    return html`
      <carlos-boot id="boot" aria-hidden="true"></carlos-boot>
      <div id="wallpaper" aria-hidden="true"></div>
      <carlos-desktop-icons id="desktop-icons" class="desk"></carlos-desktop-icons>
      <carlos-windows id="windows"></carlos-windows>
      <carlos-companions inert aria-hidden="true"></carlos-companions>
      <carlos-selection-bar></carlos-selection-bar>
      <carlos-start id="start-menu"></carlos-start>
      <carlos-desktop-start id="desktop-start"></carlos-desktop-start>
      <carlos-taskbar-view id="taskbar"></carlos-taskbar-view>
      <carlos-tray></carlos-tray>
      <carlos-toasts></carlos-toasts>
      <carlos-statusbar id="statusbar" class="statusbar"></carlos-statusbar>
      <carlos-search hidden></carlos-search>
      <carlos-notification></carlos-notification>
      <carlos-quick-catcher></carlos-quick-catcher>
      <carlos-quick hidden></carlos-quick>
      <carlos-call></carlos-call>
      <carlos-card></carlos-card>
      <carlos-carry aria-hidden="true"></carlos-carry>
      <carlos-tools-pane></carlos-tools-pane>
      <carlos-tools-handle></carlos-tools-handle>
      <carlos-switcher></carlos-switcher>
      <carlos-desktop-switcher></carlos-desktop-switcher>
      <carlos-prompts></carlos-prompts>
      <carlos-lock id="lock"></carlos-lock>
      <carlos-powersheet></carlos-powersheet>
      <carlos-home-add></carlos-home-add>
      <carlos-volume-hud></carlos-volume-hud>
      <carlos-screen-flash></carlos-screen-flash>
      <carlos-screen-dim></carlos-screen-dim>
      <carlos-keyboard id="keyboard" hidden></carlos-keyboard>
      <carlos-onboarding></carlos-onboarding>
      <carlos-navbar id="navbar" class="navbar"></carlos-navbar>
      <carlos-alert></carlos-alert>
    `;
  }
}

View.register("carlos-root", Root);
