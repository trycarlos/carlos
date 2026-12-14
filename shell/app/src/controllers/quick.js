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
 * - `trayOpen` and `traySection`: the desktop tray's flyout, separate from the phone's pull; the
 *   status icons open it at the quick settings, the notifications button at the notices.
 */
import { Controller } from "@lightstart/light/controller/class";
import { batch, computed, effect, signal } from "@lightstart/light/signals";
import bluetoothRadio from "./bluetooth.js";
import browser from "./browser.js";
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
 * @typedef {{
 *   present: boolean,
 *   on: boolean,
 *   connected?: boolean,
 *   network?: string,
 *   carrier?: string,
 *   tech?: string,
 *   name?: string,
 *   battery?: number,
 * }} Radio
 */

/**
 * Whether the device's reading has reached a level the panel asked for: within a point, as the
 * backend rounds through the device's own range and never sets the backlight below 1%.
 * @param {number | undefined} reading @param {number} asked @returns {boolean}
 */
const settled = (reading, asked) => reading !== undefined && Math.abs(reading - asked) <= 1;

/** @type {Record<string, string>} */
const TECHS = {
  "5g": "5G",
  "5gnr": "5G",
  nr: "5G",
  "4g": "4G",
  lte: "4G",
  "3g": "3G",
  umts: "3G",
  hsdpa: "3G",
  hsupa: "3G",
  hspa: "3G",
  "hspa-plus": "3G",
  "2g": "2G",
  gsm: "2G",
  gprs: "2G",
  edge: "2G",
};

/** @param {string} value @returns {string} */
const techName = (value) => {
  const raw = value.trim();
  if (raw.length === 0) return "";
  return TECHS[/** @type {keyof typeof TECHS} */ (raw.toLowerCase())] ?? raw;
};

class Quick extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<QuickEdge>} */
  edge = signal(/** @type {QuickEdge} */ ("closed"));
  shown = computed(() => this.edge.value !== "closed");
  /** @type {import("@lightstart/light/signals").Signal<number | null>} */
  pulled = signal(/** @type {number | null} */ (null));
  visible = computed(() => this.shown.value || this.pulled.value !== null);
  /** Whether the desktop tray's flyout is open; separate from the phone's pull state. @type {import("@lightstart/light/signals").Signal<boolean>} */
  trayOpen = signal(false);
  /** Which part the desktop tray was opened at. @type {import("@lightstart/light/signals").Signal<"quick" | "notifications">} */
  traySection = signal(/** @type {"quick" | "notifications"} */ ("quick"));
  /** @type {QuickEdges | null} */
  _edges = null;
  /** @type {import("@lightstart/light/signals").Signal<number | null>} */
  _brightnessAsked = signal(/** @type {number | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<number | null>} */
  _volumeAsked = signal(/** @type {number | null} */ (null));
  /** @type {Promise<void> | null} */
  _brightnessDrain = null;
  /** @type {Promise<void> | null} */
  _volumeDrain = null;
  /** @type {number | null} */
  _brightnessNext = null;
  /** @type {number | null} */
  _volumeNext = null;
  /** @type {import("@lightstart/light/signals").Computed<Level>} */
  brightness = computed(() => {
    const reading = device.now("brightness") ?? { present: false, level: 0 };
    const asked = this._brightnessAsked.value;
    return asked !== null && reading.present ? { ...reading, level: asked } : reading;
  });
  /** @type {import("@lightstart/light/signals").Computed<Volume>} */
  volume = computed(() => {
    const reading = device.now("volume") ?? { present: false, level: 0, muted: false };
    const asked = this._volumeAsked.value;
    return asked !== null && reading.present ? { ...reading, level: asked } : reading;
  });
  /** @type {import("@lightstart/light/signals").Computed<Radio>} */
  wifi = computed(/** @returns {Radio} */ () => {
    const reading = device.now("wifi");
    if (reading === null) return { present: false, on: false, connected: false, network: "" };
    return { present: reading.present, on: reading.on, connected: reading.connected, network: reading.network ?? "" };
  });
  /** @type {import("@lightstart/light/signals").Computed<Radio>} */
  mobile = computed(/** @returns {Radio} */ () => {
    const reading = device.now("mobileData");
    if (reading === null) return { present: false, on: false, carrier: "", tech: "" };
    const modem = device.now("modem");
    const operator = modem !== null && modem.present ? modem.operator.trim() : "";
    const carrier = operator.length > 0 ? operator : reading.carrier.name.trim();
    const tech = techName(modem !== null && modem.present ? modem.tech : "");
    return { present: reading.present, on: reading.on, carrier, tech };
  });
  /** @type {import("@lightstart/light/signals").Computed<Radio>} */
  airplane = computed(/** @returns {Radio} */ () => device.now("airplane") ?? { present: false, on: false });
  /** The system's Bluetooth, present only when BlueZ answers. @type {import("@lightstart/light/signals").Computed<Radio>} */
  bluetooth = computed(/** @returns {Radio} */ () => {
    const state = bluetoothRadio.state.value;
    if (state === null || state.available !== true) return { present: false, on: false, connected: false, name: "", battery: -1 };
    const connected = state.devices.find((entry) => entry.connected);
    return {
      present: true,
      on: state.powered,
      connected: connected !== undefined,
      name: connected?.name ?? "",
      battery: connected !== undefined && connected.battery >= 0 ? connected.battery : -1,
    };
  });
  blocking = computed(() => device.now("privacy")?.blocking !== false);
  /** Requests blocked today, from the Browser. @type {import("@lightstart/light/signals").Computed<number>} */
  blockedToday = computed(() => browser.blockedToday.value);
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
    this.$own(backend().on("shortcut", (name) => this._shortcut(name)));
    const brightnessSettled = effect(() => {
      const asked = this._brightnessAsked.value;
      if (this._brightnessDrain === null && asked !== null && settled(device.now("brightness")?.level, asked)) this._brightnessAsked.value = null;
    });
    this.$own(() => brightnessSettled.dispose());
    const volumeSettled = effect(() => {
      const asked = this._volumeAsked.value;
      if (this._volumeDrain === null && asked !== null && settled(device.now("volume")?.level, asked)) this._volumeAsked.value = null;
    });
    this.$own(() => volumeSettled.dispose());
    return null;
  }

  /** A desktop keyboard shortcut from the backend: the tray, or its notifications. @param {string} name */
  _shortcut(name) {
    if (system.mode.value !== "desktop") return;
    if (name === "quick") {
      if (this.trayOpen.value) this.closeTray();
      else this.openTray("quick");
      return;
    }
    if (name === "notifications") this.toggleTray("notifications");
  }

  /** A change the panel asks of the device; a refusal goes to the journal, the reading stays as it was. @param {() => Promise<unknown>} change @returns {Promise<boolean>} */
  async _attempt(change) {
    try {
      await change();
      return true;
    } catch (error) {
      void backend().log("warn", "quick settings: " + String(error));
      return false;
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

  /** Open the desktop tray's flyout at a section; a phone has no tray. @param {"quick" | "notifications"} [section] */
  openTray(section = "quick") {
    if (system.size.value === "compact") return;
    this.traySection.value = section;
    if (this.trayOpen.value) return;
    this.trayOpen.value = true;
    void this.refresh();
  }

  closeTray() {
    this.trayOpen.value = false;
  }

  /** A tray button: its own section closes the flyout, another one moves it there. @param {"quick" | "notifications"} [section] */
  toggleTray(section) {
    if (system.size.value === "compact") return;
    if (!this.trayOpen.value) {
      this.openTray(section ?? "quick");
      return;
    }
    if ((section ?? this.traySection.value) === this.traySection.value) {
      this.closeTray();
      return;
    }
    this.openTray(section ?? "quick");
  }

  /** The edge a pull from the status bar started at, in px: 0 is closed. @type {number} */
  _pullFrom = 0;

  /** A pull from the status bar picks the panel up where it is: closed, or resting part way. @returns {boolean} */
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

  /** @param {number} level @returns {Promise<void>} */
  setBrightness(level) {
    this._brightnessAsked.value = level;
    if (this._brightnessDrain !== null) {
      this._brightnessNext = level;
      return this._brightnessDrain;
    }
    this._brightnessDrain = this._sendBrightness(level);
    return this._brightnessDrain;
  }

  /** @param {number} level @returns {Promise<void>} */
  async _sendBrightness(level) {
    try {
      let sent = level;
      for (;;) {
        const ok = await this._attempt(() => act("device.setBrightness", { level: sent }));
        const next = this._brightnessNext;
        this._brightnessNext = null;
        if (!ok && sent === this._brightnessAsked.value) this._brightnessAsked.value = null;
        if (next === null || next === sent) break;
        sent = next;
      }
    } finally {
      this._brightnessDrain = null;
      const asked = this._brightnessAsked.value;
      if (asked !== null && settled(device.now("brightness")?.level, asked)) this._brightnessAsked.value = null;
    }
  }

  /** @param {number} level @returns {Promise<void>} */
  setVolume(level) {
    this._volumeAsked.value = level;
    if (this._volumeDrain !== null) {
      this._volumeNext = level;
      return this._volumeDrain;
    }
    this._volumeDrain = this._sendVolume(level);
    return this._volumeDrain;
  }

  /** @param {number} level @returns {Promise<void>} */
  async _sendVolume(level) {
    try {
      let sent = level;
      for (;;) {
        const ok = await this._attempt(() => act("device.setVolume", { level: sent }));
        const next = this._volumeNext;
        this._volumeNext = null;
        if (!ok && sent === this._volumeAsked.value) this._volumeAsked.value = null;
        if (next === null || next === sent) break;
        sent = next;
      }
    } finally {
      this._volumeDrain = null;
      const asked = this._volumeAsked.value;
      if (asked !== null && settled(device.now("volume")?.level, asked)) this._volumeAsked.value = null;
    }
  }

  async toggleMute() {
    if (!this.volume.value.present) return;
    await this._attempt(() => act("device.setMuted", { muted: !this.volume.value.muted }));
  }

  async toggleWifi() {
    if (!this.wifi.value.present) return;
    await this._attempt(() => act("device.setWifi", { on: !this.wifi.value.on }));
  }

  async toggleBluetooth() {
    if (!this.bluetooth.value.present) return;
    await this._attempt(() => bluetoothRadio.setPowered(!this.bluetooth.value.on));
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
    windows.launch("settings");
  }

  /** A held tile: Settings at the page behind it (Network for Wi-Fi, Bluetooth). @param {string} page */
  async openSettingsPage(page) {
    this.close();
    const { default: settings } = await import("./settings.js");
    settings.openPage(page);
  }

  async power() {
    this.close();
    const { default: power } = await import("./power.js");
    power.openSheet();
  }
}

export default new Quick();
