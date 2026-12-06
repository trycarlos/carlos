/**
 * @file Phone: the parent that composes its pivots (the recents, the people and the keypad), a
 * person's page, the command bar and its sheets, and wires each to the phone controller.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withSwipeThreshold } from "@lightstart/components/mixins/swipe-threshold.js";
import phone from "../controllers/phone.js";
import system from "../controllers/system.js";

/** @import { RecentsEvent } from "./carlos-phone-recents.js" */
/** @import { PeopleEvent } from "./carlos-phone-people.js" */
/** @import { PersonEvent } from "./carlos-phone-person.js" */
/** @import { KeypadEvent } from "./carlos-phone-keypad.js" */
/** @import { SheetsEvent } from "./carlos-phone-sheets.js" */

/** @typedef {{ id: string }} CommandsEvent */

const PIVOTS = ["recents", "people", "keypad"];

const PhoneBase = View.createClass("carlos-app-phone", {
  mixins: [withSwipeThreshold({ axis: "x", threshold: 60, ratio: 1.5, enabled: "_swipeEnabled", ignore: "input, textarea, .no-swipe" })],
});

class PhoneApp extends PhoneBase {
  static $methodHooks = true;

  _lastView = "";

  get _swipeEnabled() {
    return system.size.value === "compact";
  }

  /** @param {number} direction */
  onSwipe(direction) {
    phone.stepPivot(-direction);
  }

  /** @param {RecentsEvent} detail */
  _onRecents(detail) {
    if (detail.type === "open") phone.openPerson(detail.person);
    else phone.placeCall(detail.number);
  }

  /** @param {PeopleEvent} detail */
  _onPeople(detail) {
    if (detail.type === "open") phone.openPerson(detail.person);
    else if (detail.type === "import") phone.openImport();
    else phone.openLetters(detail.letters);
  }

  /** @param {PersonEvent} detail */
  _onPerson(detail) {
    if (detail.type === "open") phone.openPerson(detail.person);
    else if (detail.type === "text") phone.textNumber(detail.number);
    else phone.placeCall(detail.number);
  }

  /** @param {KeypadEvent} detail */
  _onKeypad(detail) {
    if (detail.type === "key") phone.addKey(detail.key);
    else if (detail.type === "call") phone.placeCall(detail.number);
    else phone.backspace();
  }

  /** @param {SheetsEvent} detail */
  _onSheets(detail) {
    if (detail.type === "close") phone.closeOverlay();
    else if (detail.type === "import-path") phone.setImportPath(detail.value);
    else if (detail.type === "import-run") phone.runImport();
    else if (detail.type === "delete") phone.deleteContact();
    else if (detail.type === "name") phone.setContactName(detail.value);
    else if (detail.type === "number") phone.setContactNumber(detail.index, detail.value);
    else if (detail.type === "kind") phone.setContactKind(detail.index, detail.value);
    else if (detail.type === "add-number") phone.addContactRow();
    else if (detail.type === "remove-number") phone.removeContactRow(detail.index);
    else if (detail.type === "save") phone.saveContact();
    else if (detail.type === "letters-jump") {
      phone.closeOverlay();
      this.$('[data-letter="' + detail.letter + '"]')?.scrollIntoView({ block: "start" });
    }
  }

  /** @param {CommandsEvent} detail */
  _onCommands(detail) {
    const person = phone.currentPerson.value;
    if (detail.id === "edit" && person !== null) phone.openContact(person);
    else if (detail.id === "delete" && person !== null) phone.openDelete(person);
    else if (detail.id === "new-person") phone.openContact(null);
    else if (detail.id === "import") phone.openImport();
  }

  slide() {
    const view = phone.view.value;
    const from = PIVOTS.indexOf(this._lastView);
    const to = PIVOTS.indexOf(view);
    this._lastView = view;
    if (from < 0 || to < 0 || from === to) return;
    if (document.documentElement.dataset.size !== "compact") return;
    const direction = Math.sign(to - from);
    const body = this.$(".phone-body");
    const head = this.$(".phone-pivots");
    body?.animate([{ transform: "translateX(" + String(56 * direction) + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 220, easing: "ease", fill: "backwards" });
    head?.animate([{ transform: "translateX(" + String(28 * direction) + "px)" }, { transform: "none" }], { duration: 220, easing: "ease", fill: "backwards" });
  }

  connected() {
    phone.show();
    return null;
  }

  disconnected() {
    phone.close();
    return null;
  }

  updated() {
    this.slide();
  }

  render() {
    const view = phone.view.value;
    return html`
      <div class="phone-app" data-view=${view}>
        <div class="phone-head">
          <div class="phone-eyebrow">${t("phone.eyebrow")}</div>
          ${view === "person" ? nothing : html`
            <lc-segmented class="pivots phone-pivots" block label=${t("phone.pivotLabel")}
              .options=${PIVOTS.map((id) => ({ value: id, label: t("phone.pivot." + id) }))}
              value=${view}
              @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => phone.setView(event.detail.value)}></lc-segmented>
          `}
        </div>
        <div class="phone-body" data-cascade="">
          ${view === "recents" ? html`<carlos-phone-recents .log=${phone.log.value} .contacts=${phone.contacts.value}
            @carlos-phone-recents=${(/** @type {CustomEvent<RecentsEvent>} */ event) => this._onRecents(event.detail)}></carlos-phone-recents>` : nothing}
          ${view === "people" ? html`<carlos-phone-people .people=${phone.contacts.value}
            @carlos-phone-people=${(/** @type {CustomEvent<PeopleEvent>} */ event) => this._onPeople(event.detail)}></carlos-phone-people>` : nothing}
          ${view === "keypad" ? html`<carlos-phone-keypad .text=${phone.keypadText.value} .contacts=${phone.contacts.value}
            @carlos-phone-keypad=${(/** @type {CustomEvent<KeypadEvent>} */ event) => this._onKeypad(event.detail)}></carlos-phone-keypad>` : nothing}
          ${view === "person" ? html`<carlos-phone-person .person=${phone.currentPerson.value} .log=${phone.log.value} .contacts=${phone.contacts.value}
            @carlos-phone-person=${(/** @type {CustomEvent<PersonEvent>} */ event) => this._onPerson(event.detail)}></carlos-phone-person>` : nothing}
        </div>
        <carlos-phone-commands .view=${view} .person=${phone.currentPerson.value}
          @carlos-phone-commands=${(/** @type {CustomEvent<CommandsEvent>} */ event) => this._onCommands(event.detail)}></carlos-phone-commands>
        <carlos-phone-sheets .overlay=${phone.overlay.value} .importPath=${phone.importPath.value}
          .importStatus=${phone.importStatus.value} .importStatusShown=${phone.importStatusShown.value}
          .contactName=${phone.contactName.value} .contactRows=${phone.contactRows.value} .contactError=${phone.contactError.value}
          @carlos-phone-sheets=${(/** @type {CustomEvent<SheetsEvent>} */ event) => this._onSheets(event.detail)}></carlos-phone-sheets>
      </div>
    `;
  }
}

View.register("carlos-app-phone", PhoneApp);
