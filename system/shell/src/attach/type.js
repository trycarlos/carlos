/**
 * @file How the keyboard's keys reach a field (ARCHITECTURE.md, "The keyboard"): one way for
 * every field, the shell's own and a frame's alike. `typeInto` acts on the document it runs in:
 * the key's events (a page that cancels the keydown handles the key itself), then the edit at the
 * caret and the input event, so the text lands whether or not that document has the focus (a tap
 * on the keyboard takes it from a frame, and focusing the frame element does not give it back to
 * the page inside). The shell's page calls it directly; a frame runs its source (`typeCode`) in
 * each of its frames. It reads nothing from around it, so its source runs anywhere.
 */

/** @import { FieldAttrs } from "../lib/keyboard.js" */

/**
 * A key typed into the focused field of the document this runs in (or `fallback`, the field last
 * focused, when the focus has gone to something that is not one: a keyboard package's frame,
 * touched): true where a field took it, false where none is there. Every key of a PC keyboard and
 * its modifiers reach the field as key events; where the page does not cancel the keydown the
 * field's default happens (text, Backspace, Delete, Enter, Tab in a text area or editable element,
 * the arrows and Home/End moving the caret, and chords with Ctrl, Alt or Meta only sending events).
 * @param {import("../lib/keyboard.js").KeyOp} op
 * @param {Element | null} [fallback]
 * @returns {boolean}
 */
export function typeInto(op, fallback) {
  /** @param {Element | null | undefined} node */
  const editable = (node) => node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || (node instanceof HTMLElement && node.isContentEditable);
  /** @type {Element | null} */
  let el = document.activeElement;
  while (el && el.shadowRoot && el.shadowRoot.activeElement) el = el.shadowRoot.activeElement;
  if (!editable(el) && fallback && fallback.isConnected && editable(fallback)) el = fallback;
  const field = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
  if (!(el instanceof HTMLElement) || (!field && !el.isContentEditable)) return false;
  if (field && (/** @type {HTMLInputElement} */ (el).readOnly || /** @type {HTMLInputElement} */ (el).disabled)) return false;
  const target = /** @type {HTMLElement} */ (el);

  const isText = "text" in op;
  const isKey = !isText && "key" in op;
  const isChord = !isText && "chord" in op;
  const mods = /** @type {import("../lib/keyboard.js").KeyMods} */ (isText ? {} : op);
  const ctrl = mods.ctrl === true;
  const alt = mods.alt === true;
  const shift = mods.shift === true;
  const meta = mods.meta === true;

  /** @type {Record<string, number>} */
  const keyCodes = {
    Backspace: 8, Tab: 9, Enter: 13, Escape: 27,
    PageUp: 33, PageDown: 34, End: 35, Home: 36,
    ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40,
    Insert: 45, Delete: 46,
    F1: 112, F2: 113, F3: 114, F4: 115, F5: 116, F6: 117,
    F7: 118, F8: 119, F9: 120, F10: 121, F11: 122, F12: 123,
  };
  /** @type {Record<string, [string, number]>} */
  const usCodes = {
    " ": ["Space", 32],
    "`": ["Backquote", 192], "~": ["Backquote", 192],
    "-": ["Minus", 189], "_": ["Minus", 189],
    "=": ["Equal", 187], "+": ["Equal", 187],
    "[": ["BracketLeft", 219], "{": ["BracketLeft", 219],
    "]": ["BracketRight", 221], "}": ["BracketRight", 221],
    "\\": ["Backslash", 220], "|": ["Backslash", 220],
    ";": ["Semicolon", 186], ":": ["Semicolon", 186],
    "'": ["Quote", 222], "\"": ["Quote", 222],
    ",": ["Comma", 188], "<": ["Comma", 188],
    ".": ["Period", 190], ">": ["Period", 190],
    "/": ["Slash", 191], "?": ["Slash", 191],
    "!": ["Digit1", 49], "@": ["Digit2", 50], "#": ["Digit3", 51], "$": ["Digit4", 52],
    "%": ["Digit5", 53], "^": ["Digit6", 54], "&": ["Digit7", 55], "*": ["Digit8", 56],
    "(": ["Digit9", 57], ")": ["Digit0", 48],
  };
  const chord = isChord ? op.chord : "";
  const keyName = isText ? op.text : isKey ? op.key : chord;
  const info = isChord && /^[a-zA-Z]$/.test(chord)
    ? /** @type {[string, number]} */ (["Key" + chord.toUpperCase(), chord.toUpperCase().charCodeAt(0)])
    : isChord && /^[0-9]$/.test(chord)
      ? /** @type {[string, number]} */ (["Digit" + chord, chord.charCodeAt(0)])
      : isChord ? usCodes[chord] : undefined;
  const code = isKey ? keyName : isChord ? (info === undefined ? "" : info[0]) : "";
  const keyCode = isKey ? (keyCodes[keyName] ?? 0) : isChord ? (info === undefined ? 0 : info[1]) : 0;
  const single = isKey || isChord || (isText && [...op.text].length === 1);
  /** @param {string} type */
  const keyEvent = (type) => target.dispatchEvent(new KeyboardEvent(type, {
    key: keyName,
    code,
    keyCode,
    which: keyCode,
    ctrlKey: ctrl,
    altKey: alt,
    shiftKey: shift,
    metaKey: meta,
    bubbles: true,
    cancelable: true,
    composed: true,
  }));
  if (single && !keyEvent("keydown")) {
    keyEvent("keyup");
    return true;
  }
  if (isChord && (ctrl || alt || meta)) {
    keyEvent("keyup");
    return true;
  }

  /**
   * @param {HTMLInputElement | HTMLTextAreaElement} input
   * @param {number} start
   * @param {number} end
   */
  const setSelection = (input, start, end) => {
    try {
      input.setSelectionRange(start, end);
    } catch {}
  };
  /**
   * @param {string} value
   * @param {number} from
   * @param {"character" | "word" | "lineboundary"} unit
   * @param {boolean} back
   * @returns {number}
   */
  const stepFrom = (value, from, unit, back) => {
    if (unit === "character") return Math.max(0, Math.min(value.length, from + (back ? -1 : 1)));
    if (unit === "word") {
      /** @param {string} ch */
      const isWordChar = (ch) => /[\p{L}\p{N}_]/u.test(ch);
      let at = from;
      if (back) {
        while (at > 0 && !isWordChar(value[at - 1])) at -= 1;
        while (at > 0 && isWordChar(value[at - 1])) at -= 1;
      } else {
        while (at < value.length && !isWordChar(value[at])) at += 1;
        while (at < value.length && isWordChar(value[at])) at += 1;
      }
      return at;
    }
    if (ctrl) return back ? 0 : value.length;
    if (back) return (from > 0 ? value.lastIndexOf("\n", from - 1) : -1) + 1;
    const next = value.indexOf("\n", from);
    return next === -1 ? value.length : next;
  };
  /**
   * @param {boolean} back
   * @param {"character" | "word"} unit
   * @param {boolean} extend
   */
  const moveCaret = (back, unit, extend) => {
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      let start = 0;
      let end = 0;
      try {
        start = target.selectionStart ?? 0;
        end = target.selectionEnd ?? start;
      } catch {}
      if (!extend) {
        const at = start !== end ? (back ? start : end) : stepFrom(target.value, start, unit, back);
        setSelection(target, at, at);
        return;
      }
      const anchor = start;
      const focus = start !== end ? (back ? start : end) : start;
      const at = stepFrom(target.value, focus, unit, back);
      setSelection(target, Math.min(anchor, at), Math.max(anchor, at));
      return;
    }
    const selection = target.ownerDocument.getSelection();
    if (selection) selection.modify(extend ? "extend" : "move", back ? "backward" : "forward", unit);
  };
  /**
   * @param {boolean} back
   * @param {boolean} extend
   */
  const moveBoundary = (back, extend) => {
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      let start = 0;
      let end = 0;
      try {
        start = target.selectionStart ?? 0;
        end = target.selectionEnd ?? start;
      } catch {}
      const value = target.value;
      /** @param {number} from */
      const boundary = (from) => {
        if (ctrl) return back ? 0 : value.length;
        if (back) return (from > 0 ? value.lastIndexOf("\n", from - 1) : -1) + 1;
        const next = value.indexOf("\n", from);
        return next === -1 ? value.length : next;
      };
      if (!extend) {
        const at = boundary(start !== end ? (back ? start : end) : start);
        setSelection(target, at, at);
        return;
      }
      const anchor = start;
      const focus = start !== end ? (back ? start : end) : start;
      const at = boundary(focus);
      setSelection(target, Math.min(anchor, at), Math.max(anchor, at));
      return;
    }
    const selection = target.ownerDocument.getSelection();
    if (selection) selection.modify(extend ? "extend" : "move", back ? "backward" : "forward", ctrl ? "documentboundary" : "lineboundary");
  };
  /**
   * @param {boolean} down
   * @param {boolean} extend
   */
  const moveLine = (down, extend) => {
    if (target instanceof HTMLTextAreaElement) {
      let start = 0;
      let end = 0;
      try {
        start = target.selectionStart ?? 0;
        end = target.selectionEnd ?? start;
      } catch {}
      const value = target.value;
      /** @param {number} from */
      const lineMove = (from) => {
        const before = from > 0 ? value.lastIndexOf("\n", from - 1) : -1;
        const lineStart = before + 1;
        const column = from - lineStart;
        if (!down) {
          if (lineStart === 0) return 0;
          const prevEnd = lineStart - 1;
          const prevStart = (prevEnd > 0 ? value.lastIndexOf("\n", prevEnd - 1) : -1) + 1;
          return prevStart + Math.min(column, prevEnd - prevStart);
        }
        const next = value.indexOf("\n", from);
        if (next === -1) return value.length;
        const nextStart = next + 1;
        const after = value.indexOf("\n", nextStart);
        const nextEnd = after === -1 ? value.length : after;
        return nextStart + Math.min(column, nextEnd - nextStart);
      };
      if (!extend) {
        const at = lineMove(start !== end ? (down ? end : start) : start);
        setSelection(target, at, at);
        return;
      }
      const anchor = start;
      const focus = start !== end ? (down ? end : start) : start;
      const at = lineMove(focus);
      setSelection(target, Math.min(anchor, at), Math.max(anchor, at));
      return;
    }
    if (target instanceof HTMLInputElement) return;
    const selection = target.ownerDocument.getSelection();
    if (selection) selection.modify(extend ? "extend" : "move", down ? "forward" : "backward", "line");
  };

  if (isKey) {
    const key = op.key;
    if (key === "ArrowLeft" || key === "ArrowRight") {
      moveCaret(key === "ArrowLeft", ctrl ? "word" : "character", shift);
      keyEvent("keyup");
      return true;
    }
    if (key === "ArrowUp" || key === "ArrowDown") {
      moveLine(key === "ArrowDown", shift);
      keyEvent("keyup");
      return true;
    }
    if (key === "Home" || key === "End") {
      moveBoundary(key === "Home", shift);
      keyEvent("keyup");
      return true;
    }
    if (key === "Enter" && target instanceof HTMLInputElement) {
      keyEvent("keypress");
      keyEvent("keyup");
      const form = target.form;
      if (form) {
        if (typeof form.requestSubmit === "function") form.requestSubmit();
        else form.submit();
      }
      return true;
    }
    if (key === "Escape" || key === "Insert" || key === "PageUp" || key === "PageDown" || /^F([1-9]|1[0-2])$/.test(key)) {
      keyEvent("keyup");
      return true;
    }
    if (key === "Tab" && !(target instanceof HTMLTextAreaElement || target.isContentEditable)) {
      keyEvent("keyup");
      return true;
    }
    if (key !== "Backspace" && key !== "Delete" && key !== "Enter" && key !== "Tab") {
      keyEvent("keyup");
      return true;
    }
  }

  const backspace = isKey && op.key === "Backspace";
  const deleteForward = isKey && op.key === "Delete";
  const tab = isKey && op.key === "Tab";
  const text = isText ? op.text : isChord ? chord : isKey ? (op.key === "Enter" ? "\n" : tab ? "\t" : "") : "";
  const inputType = backspace ? "deleteContentBackward" : deleteForward ? "deleteContentForward" : isKey ? (op.key === "Enter" ? "insertLineBreak" : "insertText") : "insertText";
  const data = backspace || deleteForward ? null : text;
  const before = target.dispatchEvent(new InputEvent("beforeinput", { inputType, data, bubbles: true, cancelable: true, composed: true }));
  if (before) {
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      /** @type {number | null} */
      let start = null;
      /** @type {number | null} */
      let end = null;
      try {
        start = target.selectionStart;
        end = target.selectionEnd;
      } catch {}
      if (start === null || end === null) target.value = backspace ? target.value.slice(0, -1) : deleteForward ? target.value.slice(1) : target.value + text;
      else if (backspace) {
        if (start === end && start > 0) target.setRangeText("", start - 1, end, "end");
        else if (start !== end) target.setRangeText("", start, end, "end");
      } else if (deleteForward) {
        if (start === end && start < target.value.length) target.setRangeText("", start, start + 1, "end");
        else if (start !== end) target.setRangeText("", start, end, "end");
      } else target.setRangeText(text, start, end, "end");
    } else {
      const selection = target.ownerDocument.getSelection();
      if (selection && selection.rangeCount > 0) {
        if ((backspace || deleteForward) && selection.isCollapsed) selection.modify("extend", backspace ? "backward" : "forward", "character");
        const range = selection.getRangeAt(0);
        range.deleteContents();
        if (text.length > 0) {
          const node = target.ownerDocument.createTextNode(text);
          range.insertNode(node);
          range.setStartAfter(node);
          range.collapse(true);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
    }
    target.dispatchEvent(new InputEvent("input", { inputType, data, bubbles: true, composed: true }));
  }
  if (single) keyEvent("keyup");
  return true;
}

/**
 * `typeInto` as code a frame runs in each of its frames.
 * @param {import("../lib/keyboard.js").KeyOp} op
 * @returns {string}
 */
export const typeCode = (op) => "(" + typeInto.toString() + ")(" + JSON.stringify(op) + ', document.querySelector("[data-carlos-field]"))';

/**
 * A field's attributes, as the keyboard reads what it asks for (lib/keyboard.js, describeField).
 * @param {Element} field
 * @returns {FieldAttrs}
 */
export const fieldAttrs = (field) => ({
  tag: field.tagName.toLowerCase(),
  type: field.getAttribute("type") ?? "",
  inputmode: field.getAttribute("inputmode") ?? "",
  enterkeyhint: field.getAttribute("enterkeyhint") ?? "",
  autocapitalize: field.getAttribute("autocapitalize") ?? "",
  autocorrect: field.getAttribute("autocorrect") ?? "",
  spellcheck: field.getAttribute("spellcheck") ?? "",
  multiline: field instanceof HTMLTextAreaElement || (field instanceof HTMLElement && field.isContentEditable),
  keyboard: field.getAttribute("data-keyboard") ?? "",
});
