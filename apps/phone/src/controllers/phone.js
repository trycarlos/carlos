/**
 * @file Phone: the call log, the people and their records, followed as live rows with `liveRows`;
 * the pivot (recents, people, keypad), the keypad's text, the call whose details are open, and the
 * actions the views take. The call screen belongs to the shell; this app is the dialer, the recents
 * and the favourites. `calls.place` dials, `calls.forget` removes a log entry, and `apps.open`
 * opens People on a person.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import { env } from "@lightstart/light/env";
import { whenCarlos } from "@carlos/host";
import call from "../models/call.js";
import person from "../models/person.js";
import record from "../models/record.js";
import { groupRecents, matchingPeople, peopleWithNumbers, personRoute } from "../lib/phone.js";

/** @import { CallEntry, CallGroup, PersonEntry, PersonMatch, RecordEntry } from "../lib/phone.js" */
/** @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown>, ready: Promise<unknown>, can: (name: string) => boolean }} Carlos */

const PIVOTS = ["recents", "people", "keypad"];

class Phone extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  view = signal("recents");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  keypadText = signal("");
  /** @type {import("@lightstart/light/signals").Signal<CallGroup | null>} */
  details = signal(/** @type {CallGroup | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  width = signal(env.width);
  /** @type {import("@lightstart/light/signals").Computed<boolean>} */
  compact = computed(() => this.width.value < 600);

  /** @type {import("@lightstart/light/model/binder").LiveRows<CallEntry>} */
  calls = /** @type {import("@lightstart/light/model/binder").LiveRows<CallEntry>} */ (/** @type {unknown} */ (liveRows(this, call, () => ({ order: [{ field: "at", direction: "desc" }] }))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<PersonEntry>} */
  people = /** @type {import("@lightstart/light/model/binder").LiveRows<PersonEntry>} */ (/** @type {unknown} */ (liveRows(this, person, () => ({ order: [{ field: "sortName", direction: "asc" }, { field: "name", direction: "asc" }] }))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<RecordEntry>} */
  records = /** @type {import("@lightstart/light/model/binder").LiveRows<RecordEntry>} */ (/** @type {unknown} */ (liveRows(this, record, () => ({ order: "created" }))));

  /** @type {import("@lightstart/light/signals").Computed<CallGroup[]>} */
  recents = computed(() => groupRecents(this.calls.value, this.people.value, this.records.value));
  /** @type {import("@lightstart/light/signals").Computed<PersonMatch[]>} */
  everyone = computed(() => peopleWithNumbers(this.people.value, this.records.value));
  /** @type {import("@lightstart/light/signals").Computed<PersonMatch[]>} */
  matches = computed(() => matchingPeople(this.people.value, this.records.value, this.keypadText.value));

  /** @type {Carlos | null} */
  _carlos = null;

  constructor() {
    super("phone");
  }

  connected() {
    this.$own(env.subscribe((snapshot) => {
      this.width.value = snapshot.width;
    }));
    void this.refresh();
    return null;
  }

  async refresh() {
    await Promise.all([this.calls.refresh(), this.people.refresh(), this.records.refresh()]);
  }

  /**
   * carlOS's client, once it is on the page.
   * @returns {Promise<Carlos | null>}
   */
  async host() {
    if (this._carlos !== null) return this._carlos;
    const carlos = await whenCarlos();
    this._carlos = carlos === null ? null : /** @type {Carlos} */ (/** @type {unknown} */ (carlos));
    return this._carlos;
  }

  /** @param {string} next */
  setView(next) {
    if (!PIVOTS.includes(next)) return;
    this.view.value = next;
    this.details.value = null;
  }

  /** @param {string} key */
  addKey(key) {
    this.keypadText.value += key;
  }

  backspace() {
    this.keypadText.value = this.keypadText.value.slice(0, -1);
  }

  clearKeypad() {
    this.keypadText.value = "";
  }

  /**
   * Dial `number` with `calls.place`. The call screen is the shell's, so this only starts it.
   * @param {string} number
   */
  async place(number) {
    const handle = number.trim();
    if (handle.length === 0) return;
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("calls.place", [{ handle }]);
      this.keypadText.value = "";
    } catch (error) {
      console.warn("[phone] could not place the call", error);
    }
  }

  /**
   * Call a recents row back.
   * @param {CallGroup} group
   */
  callGroup(group) {
    void this.place(group.number);
  }

  /**
   * Call one of the keypad's matches.
   * @param {PersonMatch} match
   */
  callMatch(match) {
    void this.place(match.number);
  }

  /**
   * @param {CallGroup} group
   */
  openDetails(group) {
    this.details.value = group;
  }

  closeDetails() {
    this.details.value = null;
  }

  /**
   * Remove a row's calls from the recents.
   * @param {CallGroup} group
   */
  async forget(group) {
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      for (const id of group.ids) await carlos.request("calls.forget", [{ id }]);
      this.details.value = null;
      await this.calls.refresh();
    } catch (error) {
      console.warn("[phone] could not remove the call", error);
    }
  }

  /**
   * Open a person in People, when it is there; the route is People's own person page.
   * @param {PersonEntry} who
   */
  async openPerson(who) {
    const carlos = await this.host();
    if (carlos === null) return;
    try {
      await carlos.request("apps.open", ["people", personRoute(who.id)]);
    } catch (error) {
      console.warn("[phone] could not open People", error);
    }
  }
}

export default new Phone();
