/**
 * @file Carlos's face: the assistant's surface in the home's ground and ink, rising from the bar.
 * It shows the state of the turn the controller holds, and its Send, Change, Cancel and Undo are the
 * controller's methods. The microphone is this view's own (attach/carlos-voice.js), since the
 * controller touches no page.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import carlos from "../controllers/carlos.js";
import { createVoice } from "../attach/carlos-voice.js";

/** @import { TurnEvent } from "@carlos/ai" */
/** @typedef {Extract<TurnEvent, { type: "step" }>} Step */

/** @param {string} key @param {string} fallback @returns {string} */
const label = (key, fallback) => {
  const value = t(key);
  return value === key ? fallback : value;
};

/** A tool's name as a person reads it: "set_brightness" as "set brightness". @param {string} name @returns {string} */
const toolWord = (name) => label("carlos.tool." + name, name.replaceAll("_", " "));

/** @param {unknown} value @returns {Record<string, unknown>} */
const recordOf = (value) => (typeof value === "object" && value !== null && !Array.isArray(value) ? /** @type {Record<string, unknown>} */ (value) : {});

/** A step's line: its own result, or that it is running. @param {Step} step @returns {string} */
const stepText = (step) => {
  if (step.status === "running") return label("carlos.running", "working");
  if (step.status === "refused") return label("carlos.refused", "unlock to do this");
  if (step.status === "declined") return label("carlos.declined", "not confirmed");
  return step.text.length > 0 ? step.text : label("carlos.done", "done");
};

/**
 * Who a message goes to, as the phone found them: the contact's name, else the number.
 * @param {unknown} input
 * @returns {string}
 */
const recipientOf = (input) => {
  const fields = recordOf(input);
  return String(fields["name"] ?? fields["number"] ?? fields["to"] ?? "");
};

class CarlosFace extends View {
  /** @type {string} */
  _draft = "";

  connected() {
    this.id = "carlos";
    const voice = createVoice();
    carlos.attachVoice(voice);
    this.$own(() => carlos.attachVoice(null));
    return null;
  }

  render() {
    const phase = carlos.phase.value;
    const typed = carlos.typed.value;
    const open = phase !== "idle" || typed;
    return html`
      <div class="face${open ? " open" : ""}" ?inert=${!open} aria-hidden=${open ? "false" : "true"} @click=${(/** @type {MouseEvent} */ event) => this._outside(event)}>
        <div class="face-in">
          <div class="eyebrow">${label("carlos.eyebrow", "Carlos")}</div>
          <div class="face-hi">${this._headline(phase, typed)}</div>
          ${phase === "listening" ? this._level() : null}
          <dl class="face-lines">${this._rows(phase)}</dl>
          ${typed ? this._field() : null}
          ${this._source(phase)}
          ${carlos.error.value.length > 0 && phase !== "error" ? html`<div class="face-note">${carlos.error.value}</div>` : null}
        </div>
        ${this._actions(phase, typed)}
      </div>
    `;
  }

  /** @param {string} phase @param {boolean} typed @returns {string} */
  _headline(phase, typed) {
    switch (phase) {
      case "listening":
        return label("carlos.listening", "Listening");
      case "cancelled":
        return label("carlos.cancelled", "Cancelled");
      case "error":
        return carlos.error.value.length > 0 ? carlos.error.value : label("carlos.error", "Something went wrong");
      case "confirm": {
        const pending = carlos.pending.value;
        if (pending?.tool === "send_message") return t("carlos.textWho", { name: recipientOf(pending.input) });
        return label("carlos.confirm", "Confirm");
      }
      case "done":
        return carlos.answer.value.length > 0 ? carlos.answer.value : label("carlos.done", "Done");
      case "working":
      case "heard":
        return label("carlos.working", "Working");
      default:
        return typed ? label("carlos.typeTitle", "Ask Carlos") : label("carlos.eyebrow", "Carlos");
    }
  }

  _level() {
    const heights = [10, 20, 30, 44, 32, 20, 38, 48, 36, 22, 30, 42, 26, 14, 34, 46, 28, 16, 24, 36, 22, 12];
    return html`<div class="face-level" aria-hidden="true">${heights.map((height, index) => html`<i style=${`height:${height}px;animation-delay:${String((index % 7) * 90)}ms`}></i>`)}</div>`;
  }

  /** @param {string} phase */
  _rows(phase) {
    const rows = [];
    if (carlos.heard.value.length > 0 && phase !== "listening") rows.push(this._line(label("carlos.youSaid", "You said"), "“" + carlos.heard.value + "”"));
    if (phase === "listening") {
      rows.push(this._line(label("carlos.letGo", "Let go"), label("carlos.toSend", "to send")));
      rows.push(this._line(label("carlos.slideAway", "Slide away"), label("carlos.toCancel", "to cancel")));
    }
    for (const step of carlos.steps.value) rows.push(this._line(toolWord(step.tool), stepText(step), step.status === "running" || step.status === "declined" || step.status === "refused"));
    const pending = carlos.pending.value;
    if (pending !== null && phase === "confirm") rows.push(...this._confirmRows(pending.tool, pending.input));
    if (phase === "cancelled") rows.push(this._line(label("carlos.nothing", "Nothing"), label("carlos.nothingSent", "was sent")));
    return rows;
  }

  /**
   * @param {string} key
   * @param {string} value
   * @param {boolean} [pending]
   * @returns {import("@lightstart/light/html").TemplateResult}
   */
  _line(key, value, pending = false) {
    return html`<dt class="eyebrow">${key}</dt><dd class=${pending ? "pending" : ""}>${value}</dd>`;
  }

  /** @param {string} tool @param {unknown} input */
  _confirmRows(tool, input) {
    const fields = recordOf(input);
    if (tool === "send_message")
      return [
        this._line(label("carlos.to", "To"), recipientOf(fields)),
        this._line(label("carlos.message", "Message"), String(fields["text"] ?? "")),
      ];
    return [this._line(label("carlos.toolLabel", "Tool"), toolWord(tool)), this._line(label("carlos.input", "Input"), JSON.stringify(fields))];
  }

  /** @param {string} phase */
  _source(phase) {
    if (phase !== "done" || carlos.answeredBy.value.length === 0) return null;
    return html`<div class="face-source"><span class="eyebrow">${label("carlos.answeredBy", "Answered by")}</span> ${carlos.answeredBy.value}</div>`;
  }

  _field() {
    return html`<input class="face-input" type="text" value=${this._draft} placeholder=${label("carlos.typePlaceholder", "Type a request")} aria-label=${label("carlos.typePlaceholder", "Type a request")} autocomplete="off" @input=${(/** @type {Event} */ event) => {
      const field = event.target;
      if (field instanceof HTMLInputElement) this._draft = field.value;
    }} @keydown=${(/** @type {KeyboardEvent} */ event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        this._submit();
      }
    }} />`;
  }

  /** @param {string} phase @param {boolean} typed */
  _actions(phase, typed) {
    if (typed) return html`<div class="face-acts"><button type="button" class="face-act commit" @click=${() => this._submit()}>${label("carlos.send", "Send")}</button></div>`;
    if (phase === "confirm")
      return html`<div class="face-acts">
        <button type="button" class="face-act" @click=${() => carlos.change()}>${label("carlos.change", "Change")}</button>
        <button type="button" class="face-act commit" @click=${() => carlos.confirm(true)}>${label("carlos.send", "Send")}</button>
      </div>`;
    if (phase === "working" || phase === "heard")
      return html`<div class="face-acts"><button type="button" class="face-act" @click=${() => carlos.cancel()}>${label("carlos.cancel", "Cancel")}</button></div>`;
    if (phase === "done" && carlos.undo.value !== null)
      return html`<div class="face-acts"><button type="button" class="face-act" @click=${() => void carlos.undoLast()}>${label("carlos.undo", "Undo")}</button></div>`;
    return null;
  }

  _submit() {
    const text = this._draft.trim();
    if (text.length === 0) return;
    this._draft = "";
    void carlos.ask(text);
  }

  /** @param {MouseEvent} event */
  _outside(event) {
    if (event.target !== event.currentTarget) return;
    const phase = carlos.phase.value;
    if (phase === "done" || phase === "cancelled" || phase === "error" || (phase === "idle" && carlos.typed.value)) carlos.dismiss();
  }
}

View.register("carlos-face", CarlosFace);
