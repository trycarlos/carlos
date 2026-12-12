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
 * touched): true where a field took it, false where none is there. Enter submits a one-line
 * field's form and breaks the line in a text area or an editable element; an arrow moves the caret
 * a character.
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
  const name = "key" in op ? op.key : op.text;
  const single = "key" in op || [...op.text].length === 1;
  /** @type {Record<string, number>} */
  const codes = { Backspace: 8, Enter: 13, ArrowLeft: 37, ArrowRight: 39 };
  /** @param {string} type */
  const keyEvent = (type) => target.dispatchEvent(new KeyboardEvent(type, { key: name, code: "key" in op ? name : "", keyCode: codes[name] ?? 0, which: codes[name] ?? 0, bubbles: true, cancelable: true, composed: true }));
  if (single && !keyEvent("keydown")) {
    keyEvent("keyup");
    return true;
  }
  if ("key" in op && (op.key === "ArrowLeft" || op.key === "ArrowRight")) {
    const back = op.key === "ArrowLeft";
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      try {
        const start = target.selectionStart ?? 0;
        const end = target.selectionEnd ?? start;
        const at = start !== end ? (back ? start : end) : Math.max(0, Math.min(target.value.length, start + (back ? -1 : 1)));
        target.setSelectionRange(at, at);
      } catch {}
    } else {
      const selection = target.ownerDocument.getSelection();
      if (selection) selection.modify("move", back ? "backward" : "forward", "character");
    }
    keyEvent("keyup");
    return true;
  }
  if ("key" in op && op.key === "Enter" && target instanceof HTMLInputElement) {
    keyEvent("keypress");
    keyEvent("keyup");
    const form = target.form;
    if (form) {
      if (typeof form.requestSubmit === "function") form.requestSubmit();
      else form.submit();
    }
    return true;
  }
  const backspace = "key" in op && op.key === "Backspace";
  const text = "key" in op ? (op.key === "Enter" ? "\n" : "") : op.text;
  const inputType = backspace ? "deleteContentBackward" : "key" in op ? "insertLineBreak" : "insertText";
  const data = backspace ? null : text;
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
      if (start === null || end === null) target.value = backspace ? target.value.slice(0, -1) : target.value + text;
      else if (backspace) {
        if (start === end && start > 0) target.setRangeText("", start - 1, end, "end");
        else if (start !== end) target.setRangeText("", start, end, "end");
      } else target.setRangeText(text, start, end, "end");
    } else {
      const selection = target.ownerDocument.getSelection();
      if (selection && selection.rangeCount > 0) {
        if (backspace && selection.isCollapsed) selection.modify("extend", "backward", "character");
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
 * `typeInto` as code a frame runs (`executeScript`) in each of its frames.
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
});
