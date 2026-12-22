/**
 * @file The phone's text selection: a long press in an app's frame selects a word there and the
 * frame reports it on its console; this controller holds the selection and the frame in front,
 * clears the selection with Back, Home, a window or tab change, the keyboard opening or the screen
 * locking, and carries out Copy, Cut, Paste, Select all, Share and Search. Paste is left out of
 * the bar while the shell's own page may not read the clipboard (the backend denies clipboard-read
 * to the shell origin; frames ask for it through the access shim).
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, effect, signal } from "@lightstart/light/signals";
import navigation, { LAYER } from "./navigation.js";
import system from "./system.js";
import windows from "./windows.js";
import browser from "./browser.js";
import keyboard from "./keyboard.js";
import lock from "./lock.js";
import apps from "./apps.js";
import search from "./search.js";
import { compose } from "./people-sheets.js";
import { appById } from "../lib/apps.js";
import { barActions, frameText } from "../lib/selection.js";
import {
  CLEAR_SELECTION_CODE,
  CUT_CODE,
  SELECTION_TEXT_CODE,
  SELECT_ALL_CODE,
  pasteCode,
} from "../lib/selection-script.js";

/** @import { FrameElement } from "../lib/frame.js" */
/** @import { SelectionInfo, SelectionAction } from "../lib/selection.js" */

/** @typedef {{ selection: SelectionInfo | null, moving: boolean }} SelectionReport */
/** @typedef {(frame: FrameElement, code: string) => Promise<unknown>} SelectionRunner */

class Selection extends Controller {
  /** The selection in the frame in front, or null. @type {import("@lightstart/light/signals").Signal<SelectionInfo | null>} */
  selection = signal(/** @type {SelectionInfo | null} */ (null));
  /** The frame the selection belongs to. @type {import("@lightstart/light/signals").Signal<FrameElement | null>} */
  frame = signal(/** @type {FrameElement | null} */ (null));
  /** Whether the frame is scrolling or dragging a handle: the bar hides until the next still report. */
  moving = signal(false);
  /** Whether the bar shows now: a still selection on a phone. @type {import("@lightstart/light/signals").Computed<boolean>} */
  shown = computed(() => this.selection.value !== null && !this.moving.value && system.size.value === "compact");
  /** The actions the bar offers. Paste is left out: the shell page cannot read the clipboard. @type {import("@lightstart/light/signals").Computed<SelectionAction[]>} */
  actions = computed(() => {
    const current = this.selection.value;
    if (current === null) return [];
    return /** @type {SelectionAction[]} */ (barActions(current).filter((action) => action !== "paste"));
  });
  /** @type {SelectionRunner | null} */
  _runner = null;
  /** @type {(() => void) | null} */
  _layer = null;

  constructor() {
    super("selection");
  }

  connected() {
    let front = windows.front.peek();
    let active = browser.activeId.peek();
    let keyboardShown = keyboard.shown.peek();
    let locked = lock.locked.peek();
    let compact = system.size.peek() === "compact";
    const bindings = [
      effect(() => {
        const nextFront = windows.front.value;
        const nextActive = browser.activeId.value;
        if (nextFront === front && nextActive === active) return;
        front = nextFront;
        active = nextActive;
        if (this.selection.peek() !== null) this._clear();
      }),
      effect(() => {
        const nextShown = keyboard.shown.value;
        const rose = nextShown && !keyboardShown;
        keyboardShown = nextShown;
        if (rose && this.selection.peek() !== null) this._clear();
      }),
      effect(() => {
        const nextLocked = lock.locked.value;
        const rose = nextLocked && !locked;
        locked = nextLocked;
        if (rose && this.selection.peek() !== null) this._clear();
      }),
      effect(() => {
        const nextCompact = system.size.value === "compact";
        const left = compact && !nextCompact;
        compact = nextCompact;
        if (left && this.selection.peek() !== null) this._clear();
      }),
    ];
    this.$own(() => {
      for (const binding of bindings) binding.dispose();
      this._layer?.();
      this._layer = null;
    });
    return null;
  }

  /** The view hands in the way code reaches a frame's frames (`runInFrames`), or null. @param {SelectionRunner | null} runner */
  useRunner(runner) {
    this._runner = runner;
  }

  /**
   * A frame's parsed selection report (lib/selection-script.js `selectionMessage`).
   * @param {FrameElement} frame
   * @param {SelectionReport | null} parsed
   */
  report(frame, parsed) {
    if (parsed === null) return;
    if (system.size.peek() !== "compact") {
      if (this.selection.peek() !== null) this.hide();
      return;
    }
    if (parsed.selection === null) {
      const current = this.frame.peek();
      if (current === null || current === frame) this.hide();
      return;
    }
    const previous = this.frame.peek();
    if (previous !== null && previous !== frame) void this._run(previous, CLEAR_SELECTION_CODE).catch(() => undefined);
    this.frame.value = frame;
    this.selection.value = parsed.selection;
    this.moving.value = parsed.moving === true;
    this._syncLayer();
  }

  /** Drops the bar and what it held; the frame's own selection is left alone. */
  hide() {
    this.selection.value = null;
    this.frame.value = null;
    this.moving.value = false;
    this._layer?.();
    this._layer = null;
  }

  _syncLayer() {
    if (this._layer !== null || this.selection.peek() === null) return;
    this._layer = navigation.layer({
      priority: LAYER.selection,
      back: () => {
        if (this.selection.peek() === null) return false;
        this._clear();
        return true;
      },
      home: () => {
        if (this.selection.peek() !== null) this._clear();
      },
    });
  }

  _clear() {
    const frame = this.frame.peek();
    this.hide();
    if (frame !== null) void this._run(frame, CLEAR_SELECTION_CODE).catch(() => undefined);
  }

  /**
   * @param {FrameElement} frame
   * @param {string} code
   * @returns {Promise<unknown>}
   */
  async _run(frame, code) {
    try {
      // The selection bar, which carlos-root always draws, hands in how code reaches a frame.
      return this._runner !== null ? await this._runner(frame, code) : false;
    } catch {
      return false;
    }
  }

  /** @returns {Promise<string>} */
  async _text() {
    const frame = this.frame.peek();
    if (frame === null) return "";
    return frameText(await this._run(frame, SELECTION_TEXT_CODE));
  }

  /** @param {string} text */
  async _writeClipboard(text) {
    try {
      const clipboard = globalThis.navigator?.clipboard;
      if (clipboard !== undefined && typeof clipboard.writeText === "function") await clipboard.writeText(text);
    } catch {}
  }

  async copy() {
    const frame = this.frame.peek();
    if (frame === null) return;
    const text = frameText(await this._run(frame, SELECTION_TEXT_CODE));
    if (text.length > 0) await this._writeClipboard(text);
    if (this.frame.peek() !== frame) return;
    this.hide();
    void this._run(frame, CLEAR_SELECTION_CODE).catch(() => undefined);
  }

  async cut() {
    const frame = this.frame.peek();
    if (frame === null) return;
    const text = frameText(await this._run(frame, CUT_CODE));
    if (text.length > 0) await this._writeClipboard(text);
    if (this.frame.peek() === frame) this.hide();
  }

  async paste() {
    const frame = this.frame.peek();
    if (frame === null) return;
    let text = "";
    try {
      const clipboard = globalThis.navigator?.clipboard;
      if (clipboard !== undefined && typeof clipboard.readText === "function") text = await clipboard.readText();
    } catch {
      return;
    }
    if (text.length === 0) return;
    await this._run(frame, pasteCode(text));
    if (this.frame.peek() === frame) this.hide();
  }

  async selectAll() {
    const frame = this.frame.peek();
    if (frame === null) return;
    await this._run(frame, SELECT_ALL_CODE);
  }

  async share() {
    const frame = this.frame.peek();
    if (frame === null) return;
    const text = await this._text();
    const app = this._sourceName();
    this._clear();
    void compose({ app, to: "", text });
  }

  async search() {
    const frame = this.frame.peek();
    if (frame === null) return;
    const text = await this._text();
    this._clear();
    search.open();
    search.query.value = text.trim();
  }

  /** The name of the app the selection is in, for the compose sheet. @returns {string} */
  _sourceName() {
    const front = windows.front.peek();
    if (front === null) return "";
    if (front === "browser") return "Browser";
    if (front.startsWith("app:")) {
      const record = apps.byId(front.slice(4));
      return record?.name ?? "";
    }
    return appById(front)?.name ?? "";
  }
}

export default new Selection();
