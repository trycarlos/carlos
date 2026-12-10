/**
 * @file Phone: the contacts and the call log, models of the `device` store followed with
 * `liveRows` (a contact saved or deleted through the model; the log is the backend's rows, which
 * the `calls.refresh` action brings in step with the modem), and what the app shows: its pivot,
 * the person open, the keypad and the sheets.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import windows from "./windows.js";
import preferences from "./preferences.js";
import messages from "./messages.js";
import { act } from "../lib/actions.js";
import { backend } from "../lib/backend/index.js";
import { t } from "@lightstart/i18n";
import { contactById } from "../lib/phone.js";
import call from "../models/call.js";
import contact from "../models/contact.js";

/** @import { CallLogEntry, Contact } from "../../../contract.ts" */

/** @typedef {{ number: string, kind: string }} ContactRow */
/** @typedef {{ kind: "letters", letters: string[] } | { kind: "import" } | { kind: "contact", person: Contact | null } | { kind: "delete", person: Contact }} Overlay */

const PIVOTS = ["recents", "people", "keypad"];

class Phone extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  view = signal("recents");
  /** @type {import("@lightstart/light/model/binder").LiveRows<Contact>} */
  contacts = /** @type {import("@lightstart/light/model/binder").LiveRows<Contact>} */ (/** @type {unknown} */ (liveRows(this, contact, () => ({ order: "created" }))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<CallLogEntry>} */
  log = /** @type {import("@lightstart/light/model/binder").LiveRows<CallLogEntry>} */ (/** @type {unknown} */ (liveRows(this, call, () => ({ order: [{ field: "at", direction: "desc" }] }))));
  /** @type {import("@lightstart/light/signals").Signal<string | null>} */
  currentPersonId = signal(/** @type {string | null} */ (null));
  /** @type {import("@lightstart/light/signals").Computed<Contact | null>} */
  currentPerson = computed(() => (this.currentPersonId.value === null ? null : contactById(this.contacts.value, this.currentPersonId.value)));
  keypadText = signal("");
  /** @type {import("@lightstart/light/signals").Signal<Overlay | null>} */
  overlay = signal(/** @type {Overlay | null} */ (null));
  importPath = signal("Downloads/contacts.vcf");
  importStatus = signal("");
  importStatusShown = signal(false);
  contactName = signal("");
  /** @type {import("@lightstart/light/signals").Signal<ContactRow[]>} */
  contactRows = signal(/** @type {ContactRow[]} */ ([]));
  contactError = signal("");
  personFrom = "people";

  constructor() {
    super("phone");
  }

  connected() {
    this.$own(windows.onBack("phone", () => this.back()));
    this.$own(windows.onHome("phone", () => this.home()));
    this.$own(backend().on("call", () => {
      void this.loadCalls();
    }));
    return null;
  }

  show() {
    void preferences.save({ callsSeenAt: Date.now() });
    void this.loadContacts();
    void this.loadCalls();
  }

  home() {
    this.close();
    this.show();
  }

  close() {
    this.closeOverlay();
    this.view.value = "recents";
    this.currentPersonId.value = null;
    this.personFrom = "people";
    this.keypadText.value = "";
  }

  /** The contacts are the backend's rows, followed live: there is nothing to load. @returns {Promise<void>} */
  async loadContacts() {}

  /** @returns {Promise<void>} */
  async loadCalls() {
    try {
      await act("calls.refresh", null);
    } catch {}
  }

  /** @param {string} next */
  setView(next) {
    this.view.value = next;
    if (next !== "person") this.currentPersonId.value = null;
    this.closeOverlay();
  }

  /** @param {number} step */
  stepPivot(step) {
    const at = PIVOTS.indexOf(this.view.value);
    if (at < 0) return;
    const next = PIVOTS[at + step];
    if (next !== undefined) this.setView(next);
  }

  /** @param {string} key */
  addKey(key) {
    this.keypadText.value += key;
  }

  backspace() {
    this.keypadText.value = this.keypadText.value.slice(0, -1);
  }

  /** @param {Contact} person */
  openPerson(person) {
    if (this.view.value !== "person") this.personFrom = this.view.value;
    this.view.value = "person";
    this.currentPersonId.value = person.id;
    this.closeOverlay();
  }

  /** @param {string} number */
  placeCall(number) {
    const clean = String(number).trim();
    if (clean.length === 0) return;
    void Promise.resolve(backend().call.dial(clean)).catch((error) => backend().log("warn", "phone: " + String(error)));
  }

  /** The Text row: Messages comes forward on this number's conversation. @param {string} number */
  textNumber(number) {
    windows.open("messages");
    messages.openNumber(number);
  }

  closeOverlay() {
    this.overlay.value = null;
  }

  /** @param {string[]} letters */
  openLetters(letters) {
    this.overlay.value = { kind: "letters", letters };
  }

  openImport() {
    this.importPath.value = "Downloads/contacts.vcf";
    this.importStatus.value = "";
    this.importStatusShown.value = false;
    this.overlay.value = { kind: "import" };
  }

  /** @param {string} value */
  setImportPath(value) {
    this.importPath.value = value;
  }

  runImport() {
    const path = this.importPath.value.trim() || "Downloads/contacts.vcf";
    void act("contacts.import", { path }).then(
      (result) => {
        const added = result !== null && typeof result === "object" && typeof result.added === "number" ? result.added : 0;
        const fallback = added === 1 ? "Added 1 contact." : "Added " + String(added) + " contacts.";
        const key = "phone.status.added";
        const translated = t(key, { count: added });
        this.importStatus.value = translated === key ? fallback : translated;
        this.importStatusShown.value = true;
      },
      (error) => {
        this.importStatus.value = error instanceof Error ? error.message : String(error);
        this.importStatusShown.value = true;
      },
    );
  }

  /** @param {Contact | null} person */
  openContact(person) {
    this.contactName.value = person !== null ? person.name : "";
    this.contactRows.value = person !== null && Array.isArray(person.numbers) && person.numbers.length > 0
      ? person.numbers.map((entry) => ({ number: entry.number || "", kind: entry.kind || "mobile" }))
      : [{ number: "", kind: "mobile" }];
    this.contactError.value = "";
    this.overlay.value = { kind: "contact", person };
  }

  /** @param {string} value */
  setContactName(value) {
    this.contactName.value = value;
  }

  /** @param {number} index @param {string} value */
  setContactNumber(index, value) {
    this.contactRows.value = this.contactRows.value.map((row, at) => (at === index ? { ...row, number: value } : row));
  }

  /** @param {number} index @param {string} value */
  setContactKind(index, value) {
    this.contactRows.value = this.contactRows.value.map((row, at) => (at === index ? { ...row, kind: value } : row));
  }

  addContactRow() {
    this.contactRows.value = [...this.contactRows.value, { number: "", kind: "mobile" }];
  }

  /** @param {number} index */
  removeContactRow(index) {
    this.contactRows.value = this.contactRows.value.filter((_row, at) => at !== index);
  }

  saveContact() {
    const overlay = this.overlay.value;
    if (overlay === null || overlay.kind !== "contact") return;
    const person = overlay.person;
    const name = this.contactName.value.trim();
    if (name.length === 0) return;
    const numbers = this.contactRows.value
      .map((row) => ({ number: row.number.trim(), kind: row.kind.trim() || "mobile" }))
      .filter((row) => row.number.length > 0);
    const saved = person === null ? contact.add({ name, numbers, favorite: false }) : contact.edit(person.id, { name, numbers });
    void saved.then(
      () => this.closeOverlay(),
      (failure) => {
        this.contactError.value = failure instanceof Error ? failure.message : String(failure);
      },
    );
  }

  /** @param {Contact} person */
  openDelete(person) {
    this.overlay.value = { kind: "delete", person };
  }

  deleteContact() {
    const overlay = this.overlay.value;
    if (overlay === null || overlay.kind !== "delete") return;
    void contact.remove(overlay.person.id).then(
      () => {
        this.closeOverlay();
        this.view.value = "people";
        this.currentPersonId.value = null;
      },
      () => {},
    );
  }

  back() {
    if (!windows.list.value.some((win) => win.id === "phone")) return false;
    if (this.overlay.value !== null) {
      this.closeOverlay();
      return true;
    }
    if (this.view.value === "person") {
      this.view.value = this.personFrom;
      this.currentPersonId.value = null;
      return true;
    }
    return false;
  }
}

export default new Phone();
