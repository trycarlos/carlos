/**
 * @file The quick controller: the panel's state; its readings are the device's (controllers/device.js),
 * read again as the panel opens, and its changes the device's actions.
 *
 * - `edge`: where the panel rests, in px from the top or one of the clean edges, "closed" while it
 *   is away. The view turns it into the two reveal transforms.
 * - `pulled`: how far a pull from the status bar has come, in px, or null when no pull is under way.
 * - `pullBegin`: a pull from the status bar begins; answers whether quick settings follows it.
 * - `visible`: the panel is there at all, open or following a pull; it does not read the pull's
 *   distance, so the panel is not drawn again as the finger moves.
 */
import { Controller } from "@lightstart/light/controller/class";
import { batch, computed, signal } from "@lightstart/light/signals";
import device from "./device.js";
import navigation, { LAYER } from "./navigation.js";
import system from "./system.js";
import windows from "./windows.js";
import { act } from "../lib/actions.js";
import { backend } from "../lib/backend/index.js";
import { chooseEdge, edgePixels } from "../lib/quick-pull.js";

/** @import { QuickEdge, QuickEdges } from "../lib/quick-pull.js" */

/**
 * Quick settings on a phone: pulled down from the status bar or opened by a tap, the radios, the
 * blocking list, Do not disturb, brightness and volume, power, and the notifications. Each control
 * shows only when the system reports it (a slider without its device hides).
 * @typedef {{ present: boolean, level: number }} Level
 * @typedef {{ present: boolean, level: number, muted: boolean }} Volume
 * @typedef {{ present: boolean, on: boolean, connected?: boolean }} Radio
 */

class Quick extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<QuickEdge>} */
  edge = signal(/** @type {QuickEdge} */ ("closed"));
  shown = computed(() => this.edge.value !== "closed");
  /** @type {import("@lightstart/light/signals").Signal<number | null>} */
  pulled = signal(/** @type {number | null} */ (null));
  visible = computed(() => this.shown.value || this.pulled.value !== null);
  /** @type {QuickEdges | null} */
  _edges = null;
  /** @type {import("@lightstart/light/signals").Computed<Level>} */
  brightness = computed(() => device.now("brightness") ?? { present: false, level: 0 });
  /** @type {import("@lightstart/light/signals").Computed<Volume>} */
  volume = computed(() => device.now("volume") ?? { present: false, level: 0, muted: false });
  /** @type {import("@lightstart/light/signals").Computed<Radio>} */
  wifi = computed(/** @returns {Radio} */ () => device.now("wifi") ?? { present: false, on: false, connected: false });
  /** @type {import("@lightstart/light/signals").Computed<Radio>} */
  mobile = computed(/** @returns {Radio} */ () => device.now("mobileData") ?? { present: false, on: false });
  /** @type {import("@lightstart/light/signals").Computed<Radio>} */
  airplane = computed(/** @returns {Radio} */ () => device.now("airplane") ?? { present: false, on: false });
  blocking = computed(() => device.now("privacy")?.blocking !== false);
  battery = computed(() => {
    const info = device.now("battery");
    return info !== null && info.present ? String(info.level) + "%" : "";
  });
  /** @type {(() => void) | null} */
  _layer = null;

  constructor() {
    super("quick");
  }

  connected() {
    const first = setTimeout(() => void this.refresh(), 3000);
    this.$own(() => {
      clearTimeout(first);
      this._layer?.();
    });
    return null;
  }

  /** A change the panel asks of the device; a refusal goes to the journal, the reading stays as it was. @param {() => Promise<unknown>} change */
  async _attempt(change) {
    try {
      await change();
    } catch (error) {
      void backend().log("warn", "quick settings: " + String(error));
    }
  }

  async refresh() {
    await this._attempt(() => device.refresh());
  }

  _putLayer() {
    this._layer?.();
    this._layer = navigation.layer({
      priority: LAYER.quick,
      back: () => {
        if (!this.shown.value) return false;
        this.close();
        return true;
      },
      home: () => this.close(),
    });
  }

  /** The panel view caches its measured clean edges here, once a pull or an open begins. @param {QuickEdges} edges */
  setEdges(edges) {
    this._edges = edges;
  }

  /**
   * The clean edge a finger at `position` moving at `velocity` px per ms should rest on.
   * @param {number} position
   * @param {number} velocity
   * @returns {QuickEdge}
   */
  resting(position, velocity) {
    const edges = this._edges ?? { toggles: Math.max(0, position), sliders: null, full: Math.max(0, position) };
    return chooseEdge({ position, velocity, edges });
  }

  /** @param {QuickEdge} edge */
  _rest(edge) {
    batch(() => {
      this.edge.value = edge;
      this.pulled.value = null;
    });
    if (edge === "closed") {
      this._layer?.();
      this._layer = null;
    } else this._putLayer();
  }

  /** Put the panel at an edge, settled or not; the view follows the signal. @param {QuickEdge} edge */
  rest(edge) {
    this._rest(edge);
  }

  open() {
    if (this.shown.value || system.size.value !== "compact") return;
    this._rest("full");
    void this.refresh();
  }

  close() {
    if (this.edge.value === "closed" && this.pulled.value === null) return;
    this._rest("closed");
  }

  toggle() {
    if (this.shown.value) this.close();
    else this.open();
  }

  /** Where a pull from the status bar started: 0 closed, or the edge a panel rested on. */
  _pullFrom = 0;

  /** A pull from the status bar picks the panel up where it is: closed, or resting part way. */
  pullBegin() {
    if (system.size.value !== "compact") return false;
    this._pullFrom = this.shown.value && this._edges !== null ? edgePixels(this.edge.value, this._edges) : 0;
    this.pulled.value = this._pullFrom;
    if (!this.shown.value) void this.refresh();
    return true;
  }

  /** @param {number} distance */
  pullMove(distance) {
    if (this.pulled.value !== null) this.pulled.value = Math.max(0, this._pullFrom + distance);
  }

  /**
   * The finger lifts: the panel rests on the clean edge its distance and velocity choose.
   * @param {number} distance
   * @param {number} velocity px per ms, downward positive
   */
  pullEnd(distance, velocity) {
    if (this.pulled.value === null) return;
    this._rest(this.resting(this._pullFrom + distance, velocity));
  }

  /** @param {number} level */
  async setBrightness(level) {
    await this._attempt(() => act("device.setBrightness", { level }));
  }

  /** @param {number} level */
  async setVolume(level) {
    await this._attempt(() => act("device.setVolume", { level }));
  }

  async toggleMute() {
    if (!this.volume.value.present) return;
    await this._attempt(() => act("device.setMuted", { muted: !this.volume.value.muted }));
  }

  async toggleWifi() {
    if (!this.wifi.value.present) return;
    await this._attempt(() => act("device.setWifi", { on: !this.wifi.value.on }));
  }

  async toggleMobile() {
    if (!this.mobile.value.present) return;
    await this._attempt(() => act("device.setMobileData", { on: !this.mobile.value.on }));
  }

  async toggleAirplane() {
    if (!this.airplane.value.present) return;
    await this._attempt(() => act("device.setAirplane", { on: !this.airplane.value.on }));
  }

  async toggleBlocking() {
    await this._attempt(() => act("device.setBlocking", { on: !this.blocking.value }));
  }

  openSettings() {
    this.close();
    windows.open("settings");
  }

  async power() {
    this.close();
    const { default: power } = await import("./power.js");
    power.openSheet();
  }
}

export default new Quick();
