/**
 * @file Settings › Language & region: the region (formats), the hour cycle and the time zone. The
 * region and the hour cycle are the `setting` row's; the zone is the system's, read and set through
 * the backend's `timeZone`/`timeZones`/`setTimeZone`. While the person leaves the zone automatic,
 * one effect chooses the mobile network's zone once per session when the system's is not one of
 * that country's, and only when it would change something.
 */
import { Controller } from "@lightstart/light/controller/class";
import { resource } from "@lightstart/light/controller/resource";
import { computed, effect, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { backend } from "../lib/backend/index.js";
import { chooseZone, zoneLabel } from "../lib/locale.js";
import { messageOf } from "../lib/settings.js";
import preferences from "./preferences.js";

/** @import { TimeZoneEntry, TimeZoneState } from "../../../contract.ts" */

const NOW = { ready: false, name: "region.timeZone" };
const POLL_MS = 200;
const POLLS = 25;

/** @param {number} milliseconds @returns {Promise<void>} */
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

class Region extends Controller {
  /** The system's zone and the network's country. */
  info = resource(() => backend().call.timeZone(), { ...NOW, ready: false });

  /** Every zone the system knows, for the picker. */
  zones = resource(() => backend().call.timeZones(), { ready: false, name: "region.zones" });

  /** The city being searched for. */
  query = signal("");

  busy = signal(false);
  error = signal("");

  /** The saved choices. */
  region = computed(() => preferences.saved.value?.region ?? "");
  hourCycle = computed(() => preferences.saved.value?.hourCycle ?? "");
  timeZone = computed(() => preferences.saved.value?.timeZone ?? "");

  /** The system's reading, or null until it answers. @type {import("@lightstart/light/signals").Computed<TimeZoneState | null>} */
  state = computed(() => this.info.value.value ?? null);
  currentZone = computed(() => this.state.value?.zone ?? "");
  networkCountry = computed(() => this.state.value?.networkCountry ?? "");
  countryZones = computed(() => this.state.value?.countryZones ?? []);
  automatic = computed(() => this.timeZone.value.length === 0);

  /** The picker's rows: the network country's zones first, then the search's matches. */
  choices = computed(() => {
    const country = this.countryZones.value;
    const query = this.query.value.trim().toLowerCase();
    const known = new Set(country);
    /** @type {TimeZoneEntry[]} */
    const all = this.zones.value.value ?? [];
    const found = query.length === 0
      ? []
      : all.filter((entry) => !known.has(entry.zone) && entry.zone.split("/").pop()?.replace(/_/g, " ").toLowerCase().includes(query) === true);
    return [...country, ...found.map((entry) => entry.zone)];
  });

  applied = false;

  constructor() {
    super("region");
  }

  connected() {
    const follow = effect(() => {
      const state = this.state.value;
      if (this.applied || !this.automatic.value || state === null) return;
      if (state.networkCountry.length === 0 || state.countryZones.length === 0) return;
      if (state.zone.length > 0 && state.countryZones.includes(state.zone)) {
        this.applied = true;
        return;
      }
      this.applied = true;
      const zone = chooseZone(state.countryZones, state.networkOffset);
      if (zone.length > 0) void this.apply(zone);
    });
    this.$own(() => follow.dispose());
    void this.info.ensure().catch(() => undefined);
    void this.zones.ensure().catch(() => undefined);
    return null;
  }

  /** @param {string} region */
  setRegion(region) {
    return preferences.save({ region });
  }

  /** @param {boolean} on */
  setHour24(on) {
    return preferences.save({ hourCycle: on ? "h23" : "h12" });
  }

  /** @param {boolean} on */
  async setAutomatic(on) {
    if (on) {
      await preferences.save({ timeZone: "" });
      return;
    }
    await preferences.save({ timeZone: this.currentZone.value.length > 0 ? this.currentZone.value : "UTC" });
  }

  /** @param {string} zone */
  async choose(zone) {
    if (this.busy.value) return;
    await preferences.save({ timeZone: zone });
    await this.apply(zone);
  }

  /** @param {string} value */
  setQuery(value) {
    this.query.value = value;
  }

  /** @param {string} zone */
  label(zone) {
    return zoneLabel(zone);
  }

  /**
   * Ask the system to run in `zone` and wait until it is no longer setting it.
   * @param {string} zone
   */
  async apply(zone) {
    if (this.busy.value) return;
    this.busy.value = true;
    this.error.value = "";
    try {
      const first = await backend().call.setTimeZone(zone);
      let answer = first;
      for (let attempt = 0; answer.state === "setting" && attempt < POLLS; attempt += 1) {
        await wait(POLL_MS);
        answer = await backend().call.timeZone();
      }
      this.info.mutate(() => answer);
      if (answer.state === "error") this.error.value = t("settings.region.zoneFailed", { message: answer.message });
    } catch (error) {
      this.error.value = t("settings.region.zoneFailed", { message: messageOf(error) });
    } finally {
      this.busy.value = false;
    }
  }
}

export default new Region();
