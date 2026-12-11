/**
 * @file The system's people sheets: the picker, the dialer's confirm and the composer, which an app
 * reaches through the carlOS API. Each answers a Promise; the app sees only what the person chose.
 * The pure pieces are in `lib/people-sheets.js`. One sheet shows at a time; a request made while
 * one is open waits its turn.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { act } from "../lib/actions.js";
import { backend } from "../lib/backend/index.js";
import person from "../models/person.js";
import record from "../models/record.js";
import {
  PICK_FIELDS,
  buildPeople,
  numberOfHandle,
  numberForTo,
  parseTelLink,
  personForNumber,
  pickFields,
} from "../lib/people-sheets.js";

/** @import { PersonEntry } from "../lib/people-sheets.js" */

/**
 * An app as the sheets name it: its own name, or the string a caller gave.
 * @param {unknown} app
 * @returns {string}
 */
const appNameOf = (app) => {
  if (typeof app === "string") return app;
  if (typeof app === "object" && app !== null && "name" in app) {
    const name = /** @type {Record<string, unknown>} */ (app).name;
    if (typeof name === "string") return name;
  }
  return "";
};

/**
 * What a sheet shows.
 * @typedef {{
 *   kind: "pick",
 *   app: string,
 *   multiple: boolean,
 *   fields: string[],
 * } | {
 *   kind: "dial",
 *   app: string,
 *   number: string,
 *   personName: string,
 * } | {
 *   kind: "compose",
 *   app: string,
 *   to: string,
 *   text: string,
 * }} Sheet
 */

/**
 * @typedef {{
 *   sheet: Sheet,
 *   fields: string[],
 *   resolve: (value: boolean | { name?: string, tels?: string[], emails?: string[] }[]) => void,
 * }} Pending
 */

class PeopleSheets extends Controller {
  /** The sheet on screen, or null. @type {import("@lightstart/light/signals").Signal<Sheet | null>} */
  request = signal(/** @type {Sheet | null} */ (null));
  /** The picker's search text. */
  query = signal("");
  /** The picker's chosen person ids. */
  selected = signal(/** @type {string[]} */ ([]));
  /** The composer's To field. */
  to = signal("");
  /** The composer's text. */
  text = signal("");
  /** The composer's error line. */
  error = signal("");

  /** @type {import("@lightstart/light/model/binder").LiveRows<import("@carlos/models/person.ts").PersonRow>} */
  persons = /** @type {import("@lightstart/light/model/binder").LiveRows<import("@carlos/models/person.ts").PersonRow>} */ (/** @type {unknown} */ (liveRows(this, person, () => ({ order: "name" }))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("@carlos/models/record.ts").RecordRow>} */
  records = /** @type {import("@lightstart/light/model/binder").LiveRows<import("@carlos/models/record.ts").RecordRow>} */ (/** @type {unknown} */ (liveRows(this, record, () => ({}))));

  /** Every person the picker knows, with their reaches. @type {import("@lightstart/light/signals").Computed<PersonEntry[]>} */
  people = computed(() => buildPeople(this.persons.value, this.records.value));

  /** @type {Pending | null} */
  _current = null;
  /** @type {Pending[]} */
  _queue = [];

  constructor() {
    super("people-sheets");
  }

  /**
   * Show the picker and resolve what the person picked.
   * @param {{ app: unknown, fields?: string[], multiple?: boolean }} options
   * @returns {Promise<{ name?: string, tels?: string[], emails?: string[] }[]>}
   */
  pick({ app, fields, multiple = false }) {
    const wanted = (fields ?? ["name"]).filter((field) => PICK_FIELDS.includes(field));
    /** @type {Sheet} */
    const sheet = { kind: "pick", app: appNameOf(app), multiple: multiple === true, fields: wanted };
    return /** @type {Promise<{ name?: string, tels?: string[], emails?: string[] }[]>} */ (this._enqueue({ sheet, fields: wanted }));
  }

  /**
   * Ask before a tel: link calls, and resolve whether it did.
   * @param {{ app: unknown, handle: string }} options
   * @returns {Promise<boolean>}
   */
  dial({ app, handle }) {
    const raw = String(handle ?? "");
    const number = numberOfHandle(parseTelLink(raw)) || numberOfHandle(raw);
    const who = personForNumber(this.people.value, number);
    /** @type {Sheet} */
    const sheet = { kind: "dial", app: appNameOf(app), number, personName: who === null ? "" : who.name };
    return /** @type {Promise<boolean>} */ (this._enqueue({ sheet, fields: [] }));
  }

  /**
   * Show the composer for an sms: link, and resolve whether it sent.
   * @param {{ app: unknown, to: string, text: string }} options
   * @returns {Promise<boolean>}
   */
  compose({ app, to, text }) {
    /** @type {Sheet} */
    const sheet = { kind: "compose", app: appNameOf(app), to: String(to ?? ""), text: String(text ?? "") };
    return /** @type {Promise<boolean>} */ (this._enqueue({ sheet, fields: [] }));
  }

  /**
   * @param {{ sheet: Sheet, fields: string[] }} request
   * @returns {Promise<boolean | { name?: string, tels?: string[], emails?: string[] }[]>}
   */
  _enqueue(request) {
    return new Promise((resolve) => {
      /** @type {Pending} */
      const pending = { ...request, resolve };
      if (this._current === null) this._start(pending);
      else this._queue.push(pending);
    });
  }

  /** @param {Pending} entry */
  _start(entry) {
    this._current = entry;
    this.query.value = "";
    this.selected.value = [];
    this.error.value = "";
    if (entry.sheet.kind === "compose") {
      this.to.value = entry.sheet.to;
      this.text.value = entry.sheet.text;
    }
    this.request.value = entry.sheet;
  }

  /**
   * @param {Pending} entry
   * @param {boolean | { name?: string, tels?: string[], emails?: string[] }[]} value
   */
  _finish(entry, value) {
    if (this._current === entry) {
      this._current = null;
      this.request.value = null;
      const next = this._queue.shift();
      if (next !== undefined) this._start(next);
    }
    entry.resolve(value);
  }

  /** Cancel the sheet on screen, with the caller's no. */
  cancel() {
    const entry = this._current;
    if (entry === null) return;
    this._finish(entry, entry.sheet.kind === "pick" ? [] : false);
  }

  /** @param {string} value */
  setQuery(value) {
    this.query.value = value;
  }

  /** @param {string} id */
  toggle(id) {
    const sheet = this.request.value;
    if (sheet === null || sheet.kind !== "pick") return;
    const at = this.selected.value.indexOf(id);
    const next = at < 0 ? [...this.selected.value, id] : this.selected.value.filter((entry) => entry !== id);
    this.selected.value = next;
    if (!sheet.multiple && next.length > 0) this.confirmPick();
  }

  /** Hand back the chosen people (or just the one a single picker chose). */
  confirmPick() {
    const entry = this._current;
    if (entry === null || entry.sheet.kind !== "pick") return;
    const chosen = this.people.value.filter((who) => this.selected.value.includes(who.id));
    this._finish(entry, chosen.map((who) => pickFields(who, entry.fields)));
  }

  /** Place the call the dial sheet asks about. */
  call() {
    const entry = this._current;
    if (entry === null || entry.sheet.kind !== "dial") return;
    if (entry.sheet.number.length === 0) return;
    void Promise.resolve(backend().call.dial(entry.sheet.number)).catch((error) => backend().log("warn", "call: " + String(error)));
    this._finish(entry, true);
  }

  /** @param {string} value */
  setTo(value) {
    this.to.value = value;
  }

  /** @param {string} value */
  setText(value) {
    this.text.value = value;
  }

  /** Send the composer's message through Messages. */
  async send() {
    const entry = this._current;
    if (entry === null || entry.sheet.kind !== "compose") return;
    const number = numberForTo(this.people.value, this.to.value);
    if (number.length === 0) {
      this.error.value = t("phone.systemSheets.composeNoNumber");
      return;
    }
    const answer = await act("messages.send", { number, text: this.text.value });
    if (answer === null || typeof answer !== "object" || answer.ok !== true) {
      this.error.value = t("phone.systemSheets.composeFailed");
      return;
    }
    this._finish(entry, true);
  }
}

const sheets = new PeopleSheets();

/**
 * Show the picker and resolve the people the person picked; [] when cancelled. Only the requested
 * fields come back (name, tels, emails).
 * @param {{ app: unknown, fields?: string[], multiple?: boolean }} options
 * @returns {Promise<{ name?: string, tels?: string[], emails?: string[] }[]>}
 */
export const pickPeople = (options) => sheets.pick(options);

/**
 * Ask "Call <number>?" and, on Call, place it through Phone; true when the call was placed.
 * @param {{ app: unknown, handle: string }} options
 * @returns {Promise<boolean>}
 */
export const confirmDial = (options) => sheets.dial(options);

/**
 * Show the SMS composer and send through Messages; true when it sent.
 * @param {{ app: unknown, to: string, text: string }} options
 * @returns {Promise<boolean>}
 */
export const compose = (options) => sheets.compose(options);

export default sheets;
