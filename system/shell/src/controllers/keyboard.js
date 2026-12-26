import { Controller } from "@lightstart/light/controller/class";
import { computed, effect, signal } from "@lightstart/light/signals";
import navigation, { LAYER } from "./navigation.js";
import system from "./system.js";
import windows from "./windows.js";
import { backend } from "../lib/backend/index.js";
import {
  PLAIN_FIELD,
  SETTLE_MS,
  describeField,
  emptyText,
  isDoubleSpace,
  isWordChar,
  layerFor,
  modifierMask,
  padKeyFor,
  shiftAfterChar,
  shiftAfterSpace,
  shiftAfterTap,
  shiftFor,
  wordAtCaret,
  wordBefore,
} from "../lib/keyboard.js";
import { createSuggest } from "../lib/suggest.js";
import { offeredFor, stillAfter } from "../lib/keyboard-words.js";
import { heldAfter, heldLine } from "../lib/keyboard-hold.js";
import { barOf, toolsFor } from "../lib/keyboard-bar.js";
import { boardOf, extraRowOf } from "../lib/keyboard-board.js";
import { DEFAULT_LAYOUT } from "../lib/keyboard-layout.js";
import { textInFrame, typedInFrame } from "../lib/frame.js";

/** @import { EnterKey, FieldAttrs, FieldInfo, KeyMods, KeyName, KeyOp, Layer, Shift } from "../lib/keyboard.js" */
/** @import { Offers } from "../lib/suggest.js" */
/** @import { FieldText } from "../lib/field-text.js" */

/**
 * The focused field as carlos-root reads it: the word before its caret (null in a page's field,
 * where only the keyboard's count is known), whether it is empty, what it asks of the keyboard, and
 * the text around its caret, for the keyboard's line.
 * @typedef {{ word: string | null, empty: boolean, info: FieldInfo, text?: FieldText | null }} Field
 * Where the keys go: the shell's own page, or a page's frame (`focus` gives the frame element the
 * focus back). `type` types one key into the focused field there and answers whether a field took
 * it (true, or a frame's answers, one a frame).
 * @typedef {{ focus: () => void, type: (op: KeyOp) => Promise<unknown>, read?: (max: number) => Promise<unknown>, leave: () => Promise<unknown> }} KeyTarget
 */

/**
 * A text the keyboard holds in its own line in place of the field's: `label` is read each time the
 * line is drawn, `changed` hears each new text, `passed` that a key went on to the field (what was
 * held is done with), `ended` that the keyboard let go of it by itself.
 * @typedef {{ label: () => string, changed: (text: string) => void, passed: () => void, ended: () => void }} Hold
 */

class Keyboard extends Controller {
  shown = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<Layer>} */
  layer = signal(/** @type {Layer} */ ("letters"));
  /** @type {import("@lightstart/light/signals").Signal<Shift>} */
  shift = signal(/** @type {Shift} */ ("off"));
  /** @type {import("@lightstart/light/signals").Signal<Offers>} */
  offers = signal(/** @type {Offers} */ (["", "", ""]));
  /** Whether the bar offers a correction: its first word is the one typed, to keep, and its middle one the correction. @type {import("@lightstart/light/signals").Signal<boolean>} */
  fix = signal(false);
  /** The layout the keyboard draws: carlOS's, or a layout keyboard's (keyboard-look). @type {import("@lightstart/light/signals").Signal<import("../lib/keyboard-layout.js").Layout>} */
  layout = signal(DEFAULT_LAYOUT);
  /** What Enter does in the focused field, for its label. @type {import("@lightstart/light/signals").Signal<EnterKey>} */
  enterKey = signal(/** @type {EnterKey} */ ("enter"));
  /** The key beside 0 on the number pad: + for a phone number, else a decimal point. */
  padKey = signal(".");
  /** The key left of the space bar: @ for an email address, / for a web address, else a comma. */
  sideKey = signal(",");
  /** What a keyboard package is told of the focused field (keyboard.field): what it asks and whether it is empty; null while the keyboard is down. @type {import("@lightstart/light/signals").Signal<(FieldInfo & { empty: boolean }) | null>} */
  fieldState = signal(/** @type {(FieldInfo & { empty: boolean }) | null} */ (null));
  /** The focused field's own text around the caret; null while there is none. @type {import("@lightstart/light/signals").Signal<FieldText | null>} */
  _fieldLine = signal(/** @type {FieldText | null} */ (null));
  /** The text held in the keyboard's own line in place of the field's (translation's source); null while none is. @type {import("@lightstart/light/signals").Signal<string | null>} */
  held = signal(/** @type {string | null} */ (null));
  /** @type {Hold | null} */
  _hold = null;
  /** What the keyboard's line shows: the held text when one is, else the focused field's text around the caret; null while there is none. @type {import("@lightstart/light/signals").Computed<FieldText | null>} */
  line = computed(() => {
    const held = this.held.value;
    return held === null ? this._fieldLine.value : heldLine(held, this._hold?.label() ?? "");
  });
  /** Ctrl's sticky state: off, held for the next key, or locked until tapped again. @type {import("@lightstart/light/signals").Signal<Shift>} */
  ctrl = signal(/** @type {Shift} */ ("off"));
  /** Alt's sticky state: off, held for the next key, or locked until tapped again. @type {import("@lightstart/light/signals").Signal<Shift>} */
  alt = signal(/** @type {Shift} */ ("off"));
  board = computed(() => boardOf({ layer: this.layer.value, shift: this.shift.value, layout: this.layout.value, enter: this.enterKey.value, padKey: this.padKey.value, sideKey: this.sideKey.value }));
  extraRow = computed(() => extraRowOf({ ctrl: this.ctrl.value, alt: this.alt.value }));
  /** Whether the focused field asks for the extra keys row (data-keyboard="terminal"). */
  terminal = signal(false);
  /** Whether the extra keys row replaces the suggestion strip. */
  extraKeys = signal(false);
  /** Whether the person asked for the tools while words are offered; the next key typed brings the words back. */
  picked = signal(false);
  /** Whether a model is there to rewrite and translate with; the assist controller says so. */
  assist = signal(false);
  /** The extra keys row's choice per app the focused field belongs to. @type {Map<string, boolean>} */
  _extraByApp = new Map();
  typed = "";
  word = "";
  lastSpaceAt = 0;
  /** Whether a "once" shift came from a tap on shift (a second tap locks it), not a sentence's start. */
  _shiftTapped = false;
  /** The accents the space just put back, which a Backspace right after takes away again. @type {{ typed: string, fixed: string } | null} */
  _undo = null;
  /** @type {{ typed: string, fixed: string } | null} */
  _pending = null;
  /** @type {(() => void) | null} */
  beforeKey = null;
  /** A page's frame whose field the keys go to. @type {KeyTarget | null} */
  _frame = null;
  /** The shell's own page, as carlos-root hands it in. @type {KeyTarget | null} */
  _page = null;
  /** Every key's edit in order, the frame's answers being asynchronous. @type {Promise<unknown>} */
  _queue = Promise.resolve();
  /** The page's field the keys go to, as its field script names it. */
  _frameKey = "";
  /** Whether a page's field said it is empty while a key was on its way to it: true only if it still is once the keys pause. */
  _emptyDue = false;
  /** How many edits are on their way to a field. */
  _sending = 0;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _settleTimer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _frameTimer = null;
  _lastFrameKeyAt = 0;
  _suggest = createSuggest();
  /** @type {Field} */
  _field = { word: null, empty: false, info: PLAIN_FIELD };
  /** @type {(() => void) | null} */
  _layer = null;
  /** Whether the focused field is a login field, where words are never offered or learned. */
  _loginField = false;
  /** What the strip offers in a login field instead of words: saved logins and a strong password. @type {import("@lightstart/light/signals").Signal<import("../lib/passwords.js").LoginOfferEntry[]>} */
  logins = signal(/** @type {import("../lib/passwords.js").LoginOfferEntry[]} */ ([]));
  bar = computed(() => barOf({ extra: this.extraKeys.value, picked: this.picked.value, logins: this.logins.value.length > 0, words: this.offers.value.some((text) => text !== "") }));
  tools = computed(() => toolsFor({ assist: this.assist.value && this.line.value?.secret !== true, translating: this.held.value !== null }));
  /** @type {((index: number) => void) | null} */
  _loginAccept = null;

  constructor() {
    super("keyboard");
  }

  connected() {
    this.$own(() => this._layer?.());
    this.$own(() => {
      if (this._frameTimer !== null) clearTimeout(this._frameTimer);
    });
    const follow = effect(() => {
      void windows.front.value;
      if (this.shown.value) this._syncExtra();
    });
    this.$own(() => follow.dispose());
    return null;
  }

  /**
   * Where the learned words are kept (carlos-root hands in the page's storage).
   * @param {import("../lib/suggest.js").SuggestOptions["storage"]} storage
   */
  useStorage(storage) {
    this._storage = storage;
    this._suggest = createSuggest({ storage });
  }

  /** The page's storage for the learned words, kept for a layout's own suggestions. @type {import("../lib/suggest.js").SuggestOptions["storage"]} */
  _storage = null;

  /**
   * The layout to draw and its word lists for the suggestions: a layout keyboard's, or carlOS's
   * own (DEFAULT_LAYOUT, and no lists for carlOS's Portuguese and English).
   * @param {import("../lib/keyboard-layout.js").Layout} layout
   * @param {string[]} [words]
   */
  useLayout(layout, words = []) {
    this.layout.value = layout;
    this._suggest = createSuggest({ storage: this._storage, lists: words });
    if (this.shown.value) void this._suggest.load();
  }

  /**
   * How keys reach the shell's own fields (carlos-root hands it in): typed in the page itself.
   * @param {KeyTarget | null} target
   */
  usePage(target) {
    this._page = target;
  }

  /** Whether the on-screen keyboard belongs on this machine: always on a phone, and on a desktop only when it can touch and has no keyboard of its own. @returns {boolean} */
  _wanted() {
    if (system.mode.value === "phone") return true;
    const input = system.input.value;
    return input.touch && !input.keyboard;
  }

  /** A field of the shell's own took the focus. @param {Field} field */
  fieldFocused(field) {
    this._endHold();
    this._pending = null;
    this._field = field;
    this._fieldLine.value = field.text ?? null;
    this._dropFrame();
    if (!this._wanted()) return;
    this._follow();
  }

  /** The keyboard opens for the focused field, or takes to it if it is open already. */
  _follow() {
    if (this.shown.value) this._applyField();
    else this.open();
    this._showOffers(true);
  }

  /** What the focused field asks: its layer, its starting shift, Enter's label, no suggestions where it has none. */
  _applyField() {
    const info = this._field.info;
    this.layer.value = layerFor(info);
    this.shift.value = shiftFor(info, this._field.empty);
    this._shiftTapped = false;
    this.ctrl.value = "off";
    this.alt.value = "off";
    this.enterKey.value = info.enter;
    this.padKey.value = padKeyFor(info);
    this.sideKey.value = info.kind === "email" ? "@" : info.kind === "url" ? "/" : ",";
    this.terminal.value = info.keyboard === "terminal";
    this._syncExtra();
    this.word = "";
    if (!info.suggest || this.terminal.value) this.offers.value = ["", "", ""];
    this._publishField();
  }

  /** The app the focused field belongs to: the window in front, "" when none. @returns {string} */
  _appKey() {
    return windows.front.peek() ?? "";
  }

  /** Whether the extra keys row shows now: always in a terminal field, else the app's remembered choice. */
  _syncExtra() {
    const app = this._appKey();
    this.extraKeys.value = this.terminal.peek() || (this._extraByApp.get(app) ?? false);
  }

  /** Swap the suggestion strip and the extra keys row for the focused field's app. */
  toggleExtra() {
    if (this.terminal.peek()) return;
    const app = this._appKey();
    const next = !this.extraKeys.peek();
    this._extraByApp.set(app, next);
    this.extraKeys.value = next;
  }

  /** Show the tools in the bar until the next key is typed. */
  pickTools() {
    this.picked.value = true;
  }

  /** @param {string} id */
  useTool(id) {
    this.picked.value = false;
    if (id === "emoji") this.act("emoji");
    else if (id === "paste") void this.paste();
    else if (id === "keys") this.toggleExtra();
  }

  /**
   * What was copied, pasted at the caret of the focused field after the keys before it: by the
   * engine, as a paste of the page's own. A held text ends, as with any key that is not its own.
   * @returns {Promise<unknown>}
   */
  paste() {
    const hold = this._hold;
    if (hold !== null) {
      this.held.value = "";
      hold.passed();
    }
    this._resetTyping();
    this._showOffers();
    const paste = () => {
      this._beforeKey();
      return backend().call.paste();
    };
    this._queue = this._queue.then(paste).catch((error) => {
      void backend().log("warn", "keyboard: " + String(error));
    });
    return this._queue;
  }

  /** The focused field as a keyboard package hears it. */
  _publishField() {
    this.fieldState.value = this.shown.value ? { ...this._field.info, empty: this._field.empty } : null;
  }

  /**
   * Text a keyboard package typed (keyboard.type): at the caret of the focused field, after the
   * keys before it.
   * @param {string} text
   * @returns {Promise<unknown>}
   */
  typeText(text) {
    this._beforeKey();
    return this._insert(text);
  }

  /**
   * A key a keyboard package pressed (keyboard.key).
   * @param {KeyName} key
   * @returns {Promise<unknown>}
   */
  pressNamed(key) {
    this._beforeKey();
    return this._press(key);
  }

  /**
   * A field in a page's frame (a Browser tab, a site's or a Light app's window) took or lost the
   * focus: on a phone the keyboard follows, a moment late on losing it so moving from one field to
   * the next does not drop and raise it, and not at all while keys are being pressed (a press on
   * the keyboard takes the focus from the frame, which the frame hears as its field losing it). The
   * keys go to that frame's field (`target.run`), whatever has the focus. The field that has the
   * focus back after a key (a touch on the keyboard takes it) is the one being typed in: its shift,
   * its layer and its word are kept.
   * @param {boolean} editing
   * @param {KeyTarget} target
   * @param {FieldAttrs | null} [attrs] the field's attributes, as the frame's field script read them
   * @param {FieldText | null} [text] the field's text, as the frame's field script read it
   */
  frameField(editing, target, attrs = null, text = null) {
    if (!this._wanted()) return;
    this._clearFrameTimer();
    if (editing) {
      const key = attrs?.key ?? "";
      const same = key !== "" && key === this._frameKey && this._frame !== null && this.shown.peek();
      this._frameKey = key;
      this._frame = target;
      this.beforeKey = () => {
        this._lastFrameKeyAt = Date.now();
        target.focus();
      };
      if (same) {
        if (text !== null) this.frameText(text);
        return;
      }
      this._emptyDue = false;
      if (attrs !== null) this._field = { word: null, empty: emptyText(text), info: describeField(attrs), text };
      this._fieldLine.value = text;
      this._follow();
      this._settleSoon();
      return;
    }
    if (this._typing()) return;
    this._frameTimer = setTimeout(() => {
      this._frameTimer = null;
      if (this._typing()) return;
      this._dropFrame();
      this.close();
    }, 400);
  }

  /**
   * The text of the frame's focused field changed, or its caret moved (the field script's line).
   * @param {FieldText} text
   */
  frameText(text) {
    if (this._frame === null) return;
    const emptied = emptyText(text) && (this._emptyDue || !this._field.empty);
    this._field = { ...this._field, text, empty: emptyText(text) };
    this._fieldLine.value = text;
    this._emptyDue = emptied && this._sending > 0;
    if (emptied && !this._emptyDue) this._emptied();
    this._settleSoon();
  }

  /**
   * A page's field says its text a moment after the keys that wrote it, so the word being typed is
   * read from it only once the keys have stopped: the caret may have been put elsewhere, or the page
   * may have changed the text (a message sent).
   */
  _settleSoon() {
    if (this._settleTimer !== null) clearTimeout(this._settleTimer);
    this._settleTimer = setTimeout(() => {
      this._settleTimer = null;
      const text = this._field.text ?? null;
      if (this._frame === null || !this.shown.peek() || this.held.peek() !== null || text === null) return;
      if (this._sending > 0 || Date.now() - this._lastFrameKeyAt < SETTLE_MS) return this._settleSoon();
      if (this._emptyDue) {
        this._emptyDue = false;
        this._emptied();
      }
      const word = wordAtCaret(text);
      if (word === this.word) return;
      this.word = word;
      this._showOffers();
    }, SETTLE_MS);
  }

  /** The field has nothing in it any more (its text sent, or deleted): it starts a sentence again. */
  _emptied() {
    this._resetTyping();
    if (this.shown.peek() && this.layer.peek() === "letters" && this.shift.peek() === "off") this.shift.value = shiftFor(this._field.info, true);
    this._showOffers();
  }

  /** @returns {boolean} whether the caret is inside a word: nothing is suggested for the part before it */
  _insideWord() {
    return this.held.peek() === null && isWordChar((this._field.text?.after ?? "").slice(0, 1));
  }

  /** A finger landed on the keyboard: what follows is typing, not the frame's field letting go. */
  pressStarted() {
    this._lastFrameKeyAt = Date.now();
    this._clearFrameTimer();
  }

  /** @returns {boolean} whether a key was pressed a moment ago */
  _typing() {
    return Date.now() - this._lastFrameKeyAt < 800;
  }

  _clearFrameTimer() {
    if (this._frameTimer !== null) clearTimeout(this._frameTimer);
    this._frameTimer = null;
  }

  /** The keys go to the shell's own page again, and the frame's field is let go of. */
  _dropFrame() {
    this._clearFrameTimer();
    if (this._frame !== null) this._leave(this._frame);
    this._frame = null;
    this.beforeKey = null;
  }

  /**
   * A field the keyboard is done with loses the focus, after the edits on their way to it: a field
   * that kept it would have it back, and raise the keyboard, at the next touch on its page.
   * @param {KeyTarget} target
   */
  _leave(target) {
    this._queue = this._queue.then(() => target.leave()).catch(() => undefined);
  }

  /** The focused field changed (typed into, or its caret moved). @param {Field} field */
  fieldChanged(field) {
    const emptied = field.empty && !this._field.empty;
    this._field = field;
    this._fieldLine.value = field.text ?? null;
    this._publishField();
    if (emptied) this._emptied();
    if (this.shown.value) this._showOffers(true);
  }

  /** The focus left the fields (not for another field or a page's frame). @returns {void} */
  fieldLeft() {
    this._endHold();
    this._pending = null;
    this._field = { word: null, empty: false, info: PLAIN_FIELD };
    this._fieldLine.value = null;
    this._dropFrame();
    this.close();
  }

  _beforeKey() {
    if (typeof this.beforeKey === "function") this.beforeKey();
  }

  /**
   * One edit: the held text's when one is held and the edit is its own, else the focused field's.
   * @param {KeyOp} op
   * @returns {Promise<unknown>}
   */
  _send(op) {
    const hold = this._hold;
    const held = this.held.peek();
    if (hold !== null && held !== null) {
      const next = heldAfter(held, op);
      if (next !== null) {
        this.held.value = next;
        hold.changed(next);
        return this._queue;
      }
      this.held.value = "";
      hold.passed();
    }
    return this._sendField(op);
  }

  /**
   * One edit, after those before it, in the focused field: a frame's when one is the target, then
   * the shell's own page's; through the backend (Chromium's own input) only when neither had a
   * field to take it.
   * @param {KeyOp} op
   * @returns {Promise<unknown>}
   */
  _sendField(op) {
    const targets = [this._frame, this._page].filter((one) => one !== null);
    const viaBackend = async () => {
      const call = backend().call;
      if ("text" in op) {
        if (op.replace === "all") await call.pressKey("a", modifierMask({ ctrl: true }));
        else if (typeof op.replace === "number" && op.replace > 0) for (let i = 0; i < op.replace; i++) await call.pressKey("Backspace", 0);
        return call.insertText(op.text);
      }
      if ("move" in op) {
        for (let i = 0; i < Math.abs(op.move); i++) await call.pressKey(op.move < 0 ? "ArrowLeft" : "ArrowRight", 0);
        return true;
      }
      return call.pressKey("key" in op ? op.key : op.chord, modifierMask(op));
    };
    const edit = async () => {
      for (const target of targets) if (typedInFrame(await target.type(op))) return;
      await viaBackend();
    };
    this._sending += 1;
    this._queue = this._queue.then(edit).catch((error) => {
      void backend().log("warn", "keyboard: " + String(error));
    }).finally(() => {
      this._sending -= 1;
    });
    return this._queue;
  }

  /** @param {string} text */
  _insert(text) {
    return this._send({ text });
  }

  /** @param {string} text @param {number | "all"} replace */
  _replace(text, replace) {
    return this._send({ text, replace });
  }

  /**
   * The whole text of the focused field, once the edits before it have landed: null where no field
   * gives it (a password never does). At most `max` characters, and one more when it is longer.
   * @param {number} max
   * @returns {Promise<string | null>}
   */
  readAll(max) {
    const targets = [this._frame, this._page].filter((one) => one !== null);
    const read = async () => {
      for (const target of targets) {
        if (target.read === undefined) continue;
        const text = textInFrame(await target.read(max));
        if (text !== null) return text;
      }
      return null;
    };
    const answer = this._queue.then(read).catch(() => null);
    this._queue = answer;
    return answer;
  }

  /**
   * The focused field's whole text replaced by `text`, as one edit.
   * @param {string} text
   * @returns {Promise<unknown>}
   */
  replaceAll(text) {
    this._undo = null;
    this._pending = null;
    this.word = "";
    this._beforeKey();
    const sent = this._replace(text, "all");
    this.typed = text.slice(-2);
    this.lastSpaceAt = 0;
    this._showOffers();
    return sent;
  }

  /**
   * Hold the text being typed in the keyboard's own line: edits change it in place of the field,
   * which gets only what `typeUnder` writes. Nothing is held in a password or a login field.
   * @param {Hold} hold
   * @returns {boolean} whether it is held
   */
  hold(hold) {
    if (!this.shown.peek() || this._loginField || this._fieldLine.peek()?.secret === true) return false;
    this._endHold();
    this._hold = hold;
    this._resetTyping();
    this.held.value = "";
    if (this.layer.peek() === "letters") this.shift.value = shiftFor(this._field.info, true);
    this._showOffers();
    return true;
  }

  /** Let go of the held text: the keys are the field's again. @returns {void} */
  release() {
    if (this._hold === null) return;
    this._hold = null;
    this.held.value = null;
    this._resetTyping();
    this._showOffers(true);
  }

  /**
   * Text written into the field itself while a text is held, in place of the last `replace`
   * characters before its caret.
   * @param {string} text
   * @param {number | "all"} [replace]
   * @returns {Promise<unknown>}
   */
  typeUnder(text, replace = 0) {
    return this._sendField({ text, replace });
  }

  /** The field's own text before the caret, under a held text; null when the field did not say. @returns {string | null} */
  under() {
    return this._fieldLine.peek()?.before ?? null;
  }

  _endHold() {
    const hold = this._hold;
    if (hold === null) return;
    this.release();
    hold.ended();
  }

  _resetTyping() {
    this._undo = null;
    this._pending = null;
    this.word = "";
    this.typed = "";
    this.lastSpaceAt = 0;
  }

  /** @param {KeyName} key */
  _press(key) {
    return this._send({ key });
  }

  /** The pressed modifiers, with only the active ones named. @returns {KeyMods} */
  _mods() {
    /** @type {KeyMods} */
    const mods = {};
    if (this.ctrl.value !== "off") mods.ctrl = true;
    if (this.alt.value !== "off") mods.alt = true;
    if (this.shift.value !== "off") mods.shift = true;
    return mods;
  }

  /** A named key with the modifiers held or locked now. @param {KeyName} key @returns {KeyOp} */
  _keyOp(key) {
    const mods = this._mods();
    return /** @type {KeyOp} */ (Object.keys(mods).length > 0 ? { key, ...mods } : { key });
  }

  /**
   * A held (once) modifier lets go after the key; a lock stays.
   * @param {boolean} [withShift] whether a held shift lets go too
   */
  _consumeOnce(withShift = false) {
    if (this.ctrl.value === "once") this.ctrl.value = "off";
    if (this.alt.value === "once") this.alt.value = "off";
    if (withShift && this.shift.value === "once") {
      this.shift.value = "off";
      this._shiftTapped = false;
    }
  }

  /** @param {KeyName} key */
  _pressWithMods(key) {
    const op = this._keyOp(key);
    this._consumeOnce(true);
    return this._send(op);
  }

  /** @returns {string | null} */
  _fieldWord() {
    const held = this.held.peek();
    if (held !== null) return wordBefore(held, held.length);
    return this._field.word !== null && this._insideWord() ? "" : this._field.word;
  }


  /**
   * What the strip offers in a login field: up to two saved logins and the strong password, or
   * nothing. A tap is the passwords controller's, not a word's.
   * @param {import("../lib/passwords.js").LoginOfferEntry[]} offers
   * @param {((index: number) => void) | null} accept
   */
  showLogins(offers, accept) {
    this._loginField = true;
    this.logins.value = offers;
    this._loginAccept = accept;
    this._showOffers();
  }

  /** The focused field is not a login one again: words may be suggested as usual. */
  clearLogins() {
    this._loginField = false;
    this.logins.value = [];
    this._loginAccept = null;
    this._showOffers();
  }

  /**
   * @param {boolean} [fromField] after the field itself changed or took focus
   */
  _showOffers(fromField = false) {
    if (fromField) {
      const known = this._fieldWord();
      if (known !== null) this.word = known;
    }
    if (this.word.length > 0) this._pending = null;
    if (this._loginField || this.terminal.value || !this._field.info.suggest) {
      this.offers.value = ["", "", ""];
      this.fix.value = false;
      return;
    }
    if (this._pending !== null) {
      this.offers.value = [this._pending.typed, this._pending.fixed, ""];
      this.fix.value = true;
      return;
    }
    const offered = offeredFor(this.word, this._suggest.suggest(this.word), this._suggest.correct(this.word));
    this.offers.value = /** @type {Offers} */ (offered.offers);
    this.fix.value = offered.fix;
  }

  _endWord() {
    if (this.word.length > 0 && this._field.info.suggest && !this._loginField && this._suggest.correct(this.word) === null) this._suggest.learn(this.word);
    this.word = "";
    this._showOffers();
  }

  _dropPending() {
    if (this._pending === null) return;
    this._pending = null;
    this._showOffers();
  }

  _putLayer() {
    this._layer?.();
    this._layer = navigation.layer({
      priority: LAYER.keyboard,
      back: () => {
        if (!this.shown.value) return false;
        this.close();
        return true;
      },
      home: () => this.close(),
    });
  }

  open() {
    if (this.shown.value) return;
    this.shown.value = true;
    this._putLayer();
    this.typed = "";
    this.lastSpaceAt = 0;
    this.offers.value = ["", "", ""];
    this._applyField();
    this._fieldLine.value = this._field.text ?? null;
    void this._suggest.load();
  }

  close() {
    if (!this.shown.value) return;
    this._endHold();
    this._dropFrame();
    if (this._page !== null) this._leave(this._page);
    this.shown.value = false;
    this.fieldState.value = null;
    this._layer?.();
    this._layer = null;
    this.layer.value = "letters";
    this.shift.value = "off";
    this._shiftTapped = false;
    this.ctrl.value = "off";
    this.alt.value = "off";
    this.terminal.value = false;
    this.extraKeys.value = false;
    this.picked.value = false;
    this.typed = "";
    this.lastSpaceAt = 0;
    this._loginField = false;
    this.logins.value = [];
    this._loginAccept = null;
    this._fieldLine.value = null;
    this._pending = null;
    this.fix.value = false;
  }

  toggle() {
    if (this.shown.value) this.close();
    else this.open();
  }

  /** @param {string} char */
  typeChar(char) {
    this.picked.value = false;
    this._undo = null;
    this._dropPending();
    this._beforeKey();
    if (this.ctrl.value !== "off" || this.alt.value !== "off") {
      void this._send(/** @type {KeyOp} */ ({ chord: char, ...this._mods() }));
      this._consumeOnce(true);
      return;
    }
    this._insert(char);
    this.typed = (this.typed + char).slice(-2);
    if (isWordChar(char)) {
      if (!this._insideWord()) this.word += char;
      this._showOffers();
    } else this._endWord();
    this.shift.value = shiftAfterChar(this.layer.value, this.shift.value, this.typed, this._field.info.capitalize);
    if (this.shift.value !== "lock") this._shiftTapped = false;
    this._consumeOnce();
  }

  typeSpace() {
    this.picked.value = false;
    this._undo = null;
    this._dropPending();
    this._beforeKey();
    if (this.ctrl.value !== "off" || this.alt.value !== "off") {
      this._endWord();
      void this._send(/** @type {KeyOp} */ ({ chord: " ", ...this._mods() }));
      this._consumeOnce(true);
      return;
    }
    const word = this.word;
    const fixed = this._field.info.suggest && word.length >= 2 ? this._suggest.accented(word) : null;
    if (fixed !== null) {
      void this._replace(fixed, word.length);
      this.word = fixed;
      this.typed = fixed.slice(-2);
    }
    const ended = this.word;
    const correction = this._field.info.suggest && !this._loginField ? this._suggest.correct(ended) : null;
    this._endWord();
    const now = Date.now();
    const double = isDoubleSpace(this.typed, now, this.lastSpaceAt);
    if (double) {
      void this._replace(". ", 1);
      this.typed = (this.typed.slice(0, -1) + ". ").slice(-2);
    } else {
      this._insert(" ");
      this.typed = (this.typed + " ").slice(-2);
    }
    this.lastSpaceAt = now;
    this.shift.value = shiftAfterSpace(this.shift.value, this.typed, this._field.info.capitalize);
    if (this.shift.value !== "lock") this._shiftTapped = false;
    this._consumeOnce();
    if (fixed !== null) this._undo = { typed: word, fixed };
    if (correction !== null && !double) {
      this._pending = { typed: ended, fixed: correction };
      this._showOffers();
    }
  }

  tapShift() {
    this._beforeKey();
    const next = shiftAfterTap(this.shift.value, this._shiftTapped);
    this._shiftTapped = next === "once";
    this.shift.value = next;
  }

  /** Tap Ctrl or Alt: off to held for the next key, a second tap locks it, a third lets it go. @param {"ctrl" | "alt"} which */
  tapModifier(which) {
    this._beforeKey();
    const state = which === "ctrl" ? this.ctrl : this.alt;
    const current = state.value;
    state.value = current === "off" ? "once" : current === "once" ? "lock" : "off";
  }

  /** Letters and the numbers and symbols, in turn: a lock comes back with the letters (a password's capitals), a once shift goes. */
  toggleLayer() {
    this._beforeKey();
    if (this.layer.value === "letters") {
      this.layer.value = "symbols";
      if (this.shift.value !== "lock") {
        this.shift.value = "off";
        this._shiftTapped = false;
      }
    } else this.layer.value = "letters";
  }

  /** @param {Layer} layer */
  _setSymbols(layer) {
    this._beforeKey();
    this.layer.value = layer;
    if (this.shift.value !== "lock") {
      this.shift.value = "off";
      this._shiftTapped = false;
    }
  }

  /** A named key from the extra keys row or the more keys page, with the modifiers. @param {KeyName} key */
  _actNamed(key) {
    this._undo = null;
    this._beforeKey();
    if (key === "Enter") this._endWord();
    const nav = key === "ArrowLeft" || key === "ArrowRight" || key === "ArrowUp" || key === "ArrowDown" || key === "Home" || key === "End" || key === "PageUp" || key === "PageDown";
    if (nav) {
      this.word = "";
      this._showOffers();
    } else if (key === "Tab" || key === "Escape" || key === "Delete" || key === "Insert" || key.startsWith("F")) this._endWord();
    void this._pressWithMods(key);
  }

  /**
   * A key that is not a character, by its name on the board.
   * @param {string | null} action
   */
  act(action) {
    if (action === "shift") this.tapShift();
    else if (action === "layer") this.toggleLayer();
    else if (action === "backspace") this.pressBackspace();
    else if (action === "space") this.typeSpace();
    else if (action === "enter") this.pressEnter();
    else if (action === "emoji") this.layer.value = "emoji";
    else if (action === "symbols") this._setSymbols("symbols");
    else if (action === "symbols2") this._setSymbols("symbols2");
    else if (action === "more") {
      this._beforeKey();
      this.layer.value = "more";
    } else if (action === "letters") {
      this._beforeKey();
      this.layer.value = "letters";
    } else if (action === "extra") this.toggleExtra();
    else if (action === "ctrl") this.tapModifier("ctrl");
    else if (action === "alt") this.tapModifier("alt");
    else if (action !== null && action.startsWith("key:")) this._actNamed(/** @type {KeyName} */ (action.slice(4)));
  }

  /**
   * The caret moved a character (a finger sliding on the space bar): the word being typed is over.
   * @param {boolean} back left, else right
   */
  moveCaret(back) {
    this._leaveWord();
    void this._press(back ? "ArrowLeft" : "ArrowRight");
  }

  /**
   * The caret put some characters away by a finger on the keyboard's line; a held text has no caret
   * to move, its line being only its end.
   * @param {number} count left when negative
   */
  moveCaretBy(count) {
    if (this.held.peek() !== null) return;
    this._leaveWord();
    void this._send({ move: count });
  }

  _leaveWord() {
    this._resetTyping();
    this._beforeKey();
    this._showOffers();
  }

  pressBackspace() {
    this.picked.value = false;
    this._dropPending();
    this._beforeKey();
    const undo = this._undo;
    this._undo = null;
    if (undo !== null) {
      void this._replace(undo.typed, undo.fixed.length + 1);
      this.word = undo.typed;
      this.typed = undo.typed.slice(-2);
      this.lastSpaceAt = 0;
      this._suggest.learn(undo.typed);
      this._showOffers();
      return;
    }
    const op = this._keyOp("Backspace");
    this._consumeOnce(true);
    void this._send(op);
    if (this.word.length > 0) {
      this.word = this.word.slice(0, -1);
      this._showOffers();
    }
  }

  pressEnter() {
    this._undo = null;
    this._beforeKey();
    this._endWord();
    const op = this._keyOp("Enter");
    this._consumeOnce(true);
    void this._send(op);
  }

  /**
   * A tap on a suggestion: the word typed so far goes, the suggestion and a space come instead.
   * @param {number} index
   */
  async acceptOffer(index) {
    this._undo = null;
    if (this._loginAccept !== null) {
      this._loginAccept(index);
      return;
    }
    const pending = this._pending;
    if (pending !== null) {
      this._pending = null;
      const line = this.line.value;
      const before = line === null || line.secret ? null : line.before;
      if (index === 0) this._suggest.learn(pending.typed);
      else if (index === 1 && stillAfter(before, pending.typed)) {
        this._beforeKey();
        await this._replace(pending.fixed + " ", pending.typed.length + 1);
        this._suggest.learn(pending.fixed);
        this.typed = (pending.fixed + " ").slice(-2);
      }
      this._showOffers();
      return;
    }
    const choice = this.offers.value[index];
    if (!choice) return;
    const known = this._fieldWord();
    const count = known !== null ? known.length : this.word.length;
    this.word = "";
    this._beforeKey();
    await this._replace(choice + " ", count);
    if (this._field.info.suggest) this._suggest.learn(choice);
    this.typed = (choice + " ").slice(-2);
    this.lastSpaceAt = 0;
    if (this.layer.value === "letters" && this.shift.value === "once") this.shift.value = "off";
    this._showOffers();
  }
}

export default new Keyboard();
