/**
 * @file Settings: its pages, their readings and the person's changes. A reading several places show
 * is the device's, mirrored from the backend (controllers/device.js: the network, mobile data, the
 * volume, the brightness, the privacy choices), and a change to it is one of the device's actions;
 * the ones only Settings shows are resources here (Wi-Fi networks, the displays, the screen's
 * settings, about, the GPU, security). A change marks its area busy, and keeps its failure
 * by area until the next try; an area's error is that failure, else its reading's. A level's slider
 * shows where the finger is until the device has the level.
 */
import { Controller } from "@lightstart/light/controller/class";
import { t } from "@lightstart/i18n";
import { resource } from "@lightstart/light/controller/resource";
import { computed, signal } from "@lightstart/light/signals";
import { act } from "../lib/actions.js";
import alerts from "./alerts.js";
import { backend } from "../lib/backend/index.js";
import device from "./device.js";
import fitness from "./fitness.js";
import notifications from "./notifications.js";
import permissions from "./permissions.js";
import preferences from "./preferences.js";
import system from "./system.js";
import windows from "./windows.js";
import { PAGES, clampLevel, formatUptime, messageOf, pinError } from "../lib/settings.js";
import { apnFormError } from "../lib/mobile.js";
/** @import { Brightness, MobileApnEntry, MobileCarrier, SecurityState, Volume } from "../../../backend/contract.ts" */
/** @import { ReadingName } from "@carlos/models/device.ts" */
/** @import { Choices } from "../lib/settings.js" */

/**
 * @typedef {{ kind: "pin" | "recovery" | "powerwash", current: string, pin: string, repeat: string, error: string, setting?: boolean }} SecurityForm
 * @typedef {{ ssid: string, password: string, show: boolean, busy: boolean, error: string }} Join
 * @typedef {{ apn: string, username: string, password: string, ipType: "" | "ipv4" | "ipv6" | "ipv4v6" }} ApnForm
 * @typedef {{ carrier: MobileCarrier, entries: MobileApnEntry[], loading: boolean, form: ApnForm | null, busy: boolean, error: string }} ApnSheet
 * @typedef {{ title: string, options: Choices, current: number | string, pick: (value: number | string) => Promise<void> | void }} Choice
 * @typedef {"volume" | "brightness"} LevelKind
 * @typedef {{ granted: string[], refused: string[] }} Kept
 * @typedef {{ [origin: string]: Kept }} SitePermissions
 */

/** @type {{ ready: false }} */
const NOW = { ready: false };

class Settings extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  page = signal("about");
  listView = signal(false);
  /** The page to show when Settings next opens, from a sign elsewhere; null for the usual first page. */
  queuedPage = signal(/** @type {string | null} */ (null));

  wifiList = resource(() => backend().call.wifiNetworks(), { ...NOW, name: "settings.wifi" });
  displayInfo = resource(() => backend().call.display(), { ...NOW, name: "settings.display" });
  screenInfo = resource(() => backend().call.screenSettings(), { ...NOW, name: "settings.screen" });
  aboutInfo = resource(() => backend().call.about(), { ...NOW, name: "settings.about" });
  gpuInfo = resource(() => backend().call.gpuInfo(), { ...NOW, name: "settings.gpu" });
  securityInfo = resource(() => backend().call.security(), { ...NOW, name: "settings.security" });

  /** The areas a change is under way in (and a display's `<output>:scale` or `<output>:mode`). @type {import("@lightstart/light/signals").Signal<Set<string>>} */
  busy = signal(/** @type {Set<string>} */ (new Set()));
  /** The last failed change of each area, until its next try. @type {import("@lightstart/light/signals").Signal<Map<string, string>>} */
  failures = signal(/** @type {Map<string, string>} */ (new Map()));
  /** The SSID of the network being joined, "" for none. */
  joining = signal("");

  network = computed(() => device.now("network"));
  networkError = computed(() => this.deviceError("network", "network"));
  wifi = computed(() => this.wifiList.value.value ?? null);
  wifiError = computed(() => this.errorOf("wifi", this.wifiList));
  wifiBusy = computed(() => this.busy.value.has("wifi"));
  wifiStatus = signal("");
  mobile = computed(() => device.now("mobileData"));
  mobileError = computed(() => this.deviceError("mobile", "mobileData"));
  mobileBusy = computed(() => this.busy.value.has("mobile"));
  display = computed(() => this.displayInfo.value.value ?? null);
  displayError = computed(() => this.errorOf("display", this.displayInfo));
  displayBusy = computed(() => this.busy.value);
  displayErrors = computed(() => this.failures.value);
  /** The brightness the slider is at while the device takes it. @type {import("@lightstart/light/signals").Signal<Brightness | null>} */
  brightnessPreview = signal(/** @type {Brightness | null} */ (null));
  brightness = computed(() => this.brightnessPreview.value ?? device.now("brightness"));
  brightnessError = computed(() => this.deviceError("brightness", "brightness"));
  screen = computed(() => this.screenInfo.value.value ?? null);
  screenError = computed(() => this.errorOf("screen", this.screenInfo));
  screenBusy = computed(() => this.busy.value.has("screen"));
  /** The volume the slider is at while the device takes it. @type {import("@lightstart/light/signals").Signal<Volume | null>} */
  volumePreview = signal(/** @type {Volume | null} */ (null));
  sound = computed(() => this.volumePreview.value ?? device.now("volume"));
  soundError = computed(() => this.deviceError("sound", "volume"));
  soundBusy = computed(() => this.busy.value.has("sound"));
  privacy = computed(() => device.now("privacy"));
  privacyError = computed(() => this.deviceError("privacy", "privacy"));
  privacyBusy = computed(() => this.busy.value.has("privacy"));
  about = computed(() => this.aboutInfo.value.value ?? null);
  aboutError = computed(() => this.errorOf("about", this.aboutInfo));
  /** The report just written (its file name), "" until the person saves one. @type {import("@lightstart/light/signals").Signal<string>} */
  reportName = signal("");
  /** Why the report could not be written, "" when it could. @type {import("@lightstart/light/signals").Signal<string>} */
  reportError = signal("");
  reportBusy = signal(false);
  gpu = computed(() => this.gpuInfo.value.value ?? null);
  uptimeText = signal("");
  security = computed(() => this.securityInfo.value.value ?? null);
  securityError = computed(() => this.errorOf("security", this.securityInfo));
  /** @type {import("@lightstart/light/signals").Signal<SecurityForm | null>} */
  securityForm = signal(/** @type {SecurityForm | null} */ (null));
  recoveryKey = signal("");

  /** @type {import("@lightstart/light/signals").Signal<Join | null>} */
  join = signal(/** @type {Join | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<Choice | null>} */
  choice = signal(/** @type {Choice | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<ApnSheet | null>} */
  apnSheet = signal(/** @type {ApnSheet | null} */ (null));
  /** Settings › Developer: the address being typed, the install in flight, and the last failure. */
  developerAddress = signal("");
  developerBusy = signal(false);
  developerError = signal("");
  /** Developer: put every app's window to sleep as soon as it leaves the front. */
  sleepAtOnce = computed(() => preferences.saved.value?.sleepAtOnce === true);

  uptime = 0;
  uptimeAt = 0;
  /** @type {ReturnType<typeof setTimeout> | null} */
  uptimeTimer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  wifiTimer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  securityTimer = null;

  wantKey = false;
  volumePending = /** @type {number | null} */ (null);
  /** @type {ReturnType<typeof setTimeout> | null} */
  volumeTimer = null;
  volumeLastSent = 0;
  brightnessPending = /** @type {number | null} */ (null);
  /** @type {ReturnType<typeof setTimeout> | null} */
  brightnessTimer = null;
  brightnessLastSent = 0;

  constructor() {
    super("settings");
  }

  connected() {
    this.$own(windows.onBack("settings", () => this.back()));
    this.$own(windows.onHome("settings", () => this.open()));
    this.$own(backend().on("sleepNotice", (value) => {
      const text = typeof value === "string" && value.length > 0
        ? value
        : "Automatic sleep is off: this device did not wake from it last time. Settings › Display can turn it back on.";
      notifications.notify({
        app: "settings",
        appName: "Settings",
        title: "Sleep",
        text,
        onOpen: () => this.openPage("display"),
      });
      void this.reread(this.screenInfo);
    }));
    this.$own(() => this.stopTimers());
    return null;
  }

  /**
   * An area's error: its last failed change, else its reading's.
   * @param {string} area
   * @param {{ error: import("@lightstart/light/signals").Signal<unknown> }} reading
   * @returns {string}
   */
  errorOf(area, reading) {
    const failed = this.failures.value.get(area);
    if (failed !== undefined) return failed;
    const error = reading.error.value;
    return error === null || error === undefined ? "" : messageOf(error);
  }

  /**
   * An area's error over one of the device's readings: its last failed change, else the reading's last read's.
   * @param {string} area
   * @param {ReadingName} name
   * @returns {string}
   */
  deviceError(area, name) {
    return this.failures.value.get(area) ?? device.readings[name].value.error;
  }

  /** @param {boolean} on */
  setSleepAtOnce(on) {
    return preferences.save({ sleepAtOnce: on });
  }

  /** @param {boolean} on */
  setNativePlayback(on) {
    return preferences.save({ nativePlayback: on });
  }

  /** @param {boolean} on */
  setConvertOnOpen(on) {
    return preferences.save(/** @type {Partial<import("../models/setting.js").Setting>} */ (/** @type {unknown} */ ({ convertOnOpen: on })));
  }

  /** @param {boolean} on */
  setConvertAhead(on) {
    return preferences.save(/** @type {Partial<import("../models/setting.js").Setting>} */ (/** @type {unknown} */ ({ convertAhead: on })));
  }

  /**
   * @param {string} area
   * @param {string | null} message null clears it
   */
  fail(area, message) {
    const next = new Map(this.failures.value);
    if (message === null) next.delete(area);
    else next.set(area, message);
    this.failures.value = next;
  }

  /**
   * An action the person took failed: said in the alert bar, not kept inline (a reading that fails
   * in the background, as the security poll's, stays inline through `fail`).
   * @param {string} area
   * @param {string} message
   */
  failed(area, message) {
    this.fail(area, null);
    if (message.length > 0) alerts.show(message, { tone: "error" });
  }

  /**
   * @param {string} area
   * @param {boolean} on
   */
  mark(area, on) {
    const next = new Set(this.busy.value);
    if (on) next.add(area);
    else next.delete(area);
    this.busy.value = next;
  }

  /**
   * A change in `area`: once at a time, its failure cleared first and kept if it fails; `apply`
   * puts the backend's answer into the reading.
   * @template T
   * @param {string} area
   * @param {() => Promise<T>} call
   * @param {(answer: T) => void} [apply]
   * @returns {Promise<boolean>} whether it went through
   */
  async change(area, call, apply) {
    if (this.busy.value.has(area)) return false;
    this.mark(area, true);
    this.fail(area, null);
    try {
      const answer = await call();
      apply?.(answer);
      return true;
    } catch (error) {
      this.failed(area, messageOf(error));
      return false;
    } finally {
      this.mark(area, false);
    }
  }

  /**
   * Reads a reading again, quietly: its error shows through `errorOf`.
   * @param {{ refresh: () => Promise<unknown> }} reading
   * @returns {Promise<void>}
   */
  async reread(reading) {
    await reading.refresh().catch(() => undefined);
  }

  /**
   * Asks the device to read these readings again, quietly: an error shows through `deviceError`.
   * @param {ReadingName[]} names
   * @returns {Promise<void>}
   */
  async rereadDevice(...names) {
    await device.refresh(...names).catch(() => undefined);
  }

  /** @returns {boolean} whether a sheet or the page took Escape */
  escape() {
    return windows.front.value === "settings" && this.dismiss();
  }

  open() {
    const queued = this.queuedPage.value;
    this.queuedPage.value = null;
    this.page.value = queued ?? "about";
    this.listView.value = queued === null && system.size.value === "compact";
    this.securityForm.value = null;
    this.join.value = null;
    this.apnSheet.value = null;
    this.choice.value = null;
    this.stopTimers();
    if (this.listView.value) this.prefetchSummaries();
    else void this.load(this.page.value);
  }

  /**
   * Show a page of Settings from somewhere else (a permission sign in quick settings): open the app
   * if it is not, or go straight to the page if it is.
   * @param {string} name
   */
  openPage(name) {
    if (!PAGES.some((entry) => entry.id === name)) return;
    if (windows.list.peek().some((win) => win.id === "settings")) {
      this.setPage(name);
      windows.focus("settings");
    } else {
      this.queuedPage.value = name;
      windows.open("settings");
    }
  }

  stop() {
    this.stopTimers();
  }

  stopTimers() {
    for (const timer of [this.uptimeTimer, this.wifiTimer, this.securityTimer, this.volumeTimer, this.brightnessTimer])
      if (timer !== null) clearTimeout(timer);

    this.uptimeTimer = null;
    this.wifiTimer = null;
    this.securityTimer = null;
    this.volumeTimer = null;
    this.brightnessTimer = null;
    this.volumePending = null;
    this.brightnessPending = null;
  }

  back() {
    if (this.apnSheet.value !== null) {
      this.closeApn();
      return true;
    }
    if (this.join.value !== null) {
      this.closeJoin();
      return true;
    }
    if (this.choice.value !== null) {
      this.closeChoice();
      return true;
    }
    if (this.page.value === "fitness" && this._fitnessBack()) return true;
    if (system.size.value !== "compact" || this.listView.value) return false;
    this.showList();
    return true;
  }

  /** Close Fitness's own page or confirm sheet before Settings leaves its page. @returns {boolean} */
  _fitnessBack() {
    if (fitness.deleteOpen.peek()) {
      fitness.cancelDelete();
      return true;
    }
    if (fitness.openApp.peek().length > 0) {
      fitness.closeAppPage();
      return true;
    }
    return false;
  }

  dismiss() {
    if (this.apnSheet.value !== null) {
      this.closeApn();
      return true;
    }
    if (this.join.value !== null) {
      this.closeJoin();
      return true;
    }
    if (this.choice.value !== null) {
      this.closeChoice();
      return true;
    }
    if (this.page.value === "fitness" && this._fitnessBack()) return true;
    if (system.size.value !== "compact" || this.listView.value) return false;
    this.showList();
    return true;
  }

  /**
   * Install or reinstall a developer's bundle from an address; the backend fetches it and marks it
   * "developer". A reinstall fetches again, which is the edit-reload loop.
   * @param {string} address
   */
  async installDeveloper(address) {
    const value = address.trim();
    if (value.length === 0 || this.developerBusy.value) return;
    this.developerBusy.value = true;
    this.developerError.value = "";
    try {
      await backend().call.installDeveloper(value);
      this.developerAddress.value = "";
    } catch (error) {
      this.developerError.value = messageOf(error);
    } finally {
      this.developerBusy.value = false;
    }
  }

  /** @param {string} name */
  setPage(name) {
    if (!PAGES.some((entry) => entry.id === name)) return;
    if (name === "sound" && this.sound.value !== null && this.sound.value.present !== true) return;
    this.stopTimers();
    this.join.value = null;
    this.apnSheet.value = null;
    this.choice.value = null;
    this.page.value = name;
    this.listView.value = false;
    if (name !== "fitness") fitness.closeAppPage();
    this.securityForm.value = null;
    void this.load(name);
  }

  showList() {
    if (system.size.value !== "compact") {
      void this.load(this.page.value);
      return;
    }
    this.stopTimers();
    this.join.value = null;
    this.apnSheet.value = null;
    this.choice.value = null;
    this.listView.value = true;
    this.securityForm.value = null;
    this.prefetchSummaries();
  }

  prefetchSummaries() {
    for (const entry of PAGES) void this.prefetchSummary(entry.id);
  }

  /** @param {string} name */
  async prefetchSummary(name) {
    /** @type {Record<string, Array<{ ensure: () => Promise<unknown> }>>} */
    const readings = {
      display: [this.displayInfo],
      security: [this.securityInfo],
      about: [this.aboutInfo],
    };
    await Promise.all((readings[name] ?? []).map((reading) => reading.ensure().catch(() => undefined)));
    if (name === "security") this.followSecurity();
  }

  /** @param {string} name */
  async load(name) {
    if (name === "network") await this.loadNetwork();
    else if (name === "display") await this.loadDisplay();
    else if (name === "sound") await this.rereadDevice("volume");
    else if (name === "privacy") await this.rereadDevice("privacy");
    else if (name === "security") await this.loadSecurity();
    else if (name === "hotspot") return;
    else if (name === "permissions" || name === "reset" || name === "weather" || name === "fitness") return;
    else await this.loadAbout();
  }

  async loadNetwork() {
    this.wifiStatus.value = "";
    this.join.value = null;
    this.apnSheet.value = null;
    for (const area of ["network", "wifi", "mobile"]) this.fail(area, null);
    await Promise.all([this.rereadDevice("network", "mobileData"), this.reread(this.wifiList)]);
    if (this.page.value !== "network") return;
    this.scheduleWifiPoll();
  }

  stopWifiPoll() {
    if (this.wifiTimer !== null) {
      clearTimeout(this.wifiTimer);
      this.wifiTimer = null;
    }
  }

  scheduleWifiPoll() {
    if (this.wifiTimer !== null) return;
    if (this.page.value !== "network") return;
    this.wifiTimer = setTimeout(async () => {
      this.wifiTimer = null;
      if (this.page.value !== "network") return;
      if (this.join.value !== null) {
        this.scheduleWifiPoll();
        return;
      }
      await this.refreshWifi();
      this.scheduleWifiPoll();
    }, 10000);
  }

  async refreshWifi() {
    await Promise.all([this.reread(this.wifiList), this.rereadDevice("mobileData")]);
  }

  async changeWifiRadio() {
    const wifi = this.wifi.value;
    if (wifi === null) return;
    this.wifiStatus.value = "";
    if (await this.change("wifi", () => act("device.setWifi", { on: wifi.on !== true }))) await this.refreshWifi();
  }

  /** @param {import("../../../backend/contract.ts").WifiNetwork} entry */
  chooseWifi(entry) {
    if (this.wifiBusy.value || entry.active) return;
    if (entry.secure && entry.known !== true) this.openJoin(entry.ssid);
    else void this.joinNetwork(entry.ssid);
  }

  /** @param {string} ssid */
  async joinNetwork(ssid) {
    this.wifiStatus.value = t("settings.network.connecting");
    this.joining.value = ssid;
    let accepted = false;
    try {
      const went = await this.change("wifi", () => backend().call.joinWifi(ssid, ""), (answer) => {
        if (answer.ok) accepted = true;
        else this.failed("wifi", answer.error);
      });
      const joined = went && accepted;
      this.wifiStatus.value = joined ? t("settings.network.connected") : "";
      if (joined) await this.refreshWifi();
    } finally {
      if (this.joining.value === ssid) this.joining.value = "";
    }
  }

  /** @param {string} ssid */
  openJoin(ssid) {
    this.join.value = { ssid, password: "", show: false, busy: false, error: "" };
  }

  closeJoin() {
    const join = this.join.value;
    if (join !== null && join.busy) return;
    this.join.value = null;
  }

  /** @param {string} password */
  setJoinPassword(password) {
    const join = this.join.value;
    if (join !== null) this.join.value = { ...join, password };
  }

  toggleJoinShow() {
    const join = this.join.value;
    if (join !== null) this.join.value = { ...join, show: !join.show };
  }

  async submitJoin() {
    const join = this.join.value;
    if (join === null || join.busy) return;
    this.join.value = { ...join, busy: true, error: "" };
    this.joining.value = join.ssid;
    try {
      const answer = await backend().call.joinWifi(join.ssid, join.password);
      if (answer.ok) {
        this.join.value = null;
        this.wifiStatus.value = t("settings.network.connected");
        await this.refreshWifi();
      } else {
        this.join.value = { ...join, busy: false, error: "" };
        if (answer.error.length > 0) alerts.show(answer.error, { tone: "error" });
      }
    } catch (error) {
      const reason = messageOf(error);
      this.join.value = { ...join, busy: false, error: "" };
      alerts.show(reason, { tone: "error" });
    } finally {
      if (this.joining.value === join.ssid) this.joining.value = "";
    }
  }

  /** Opens the access point's sheet with the carrier's access points from the provider database. @returns {Promise<void>} */
  async openApn() {
    const mobile = this.mobile.value;
    if (mobile === null) return;
    this.apnSheet.value = { carrier: mobile.carrier, entries: [], loading: true, form: null, busy: false, error: "" };
    try {
      const answer = await backend().call.mobileApns();
      const sheet = this.apnSheet.value;
      if (sheet !== null) this.apnSheet.value = { ...sheet, carrier: answer.carrier, entries: answer.entries, loading: false };
    } catch (error) {
      const sheet = this.apnSheet.value;
      if (sheet !== null) this.apnSheet.value = { ...sheet, loading: false, error: messageOf(error) };
    }
  }

  closeApn() {
    const sheet = this.apnSheet.value;
    if (sheet !== null && sheet.busy) return;
    this.apnSheet.value = null;
  }

  /** Types an access point of one's own, starting from the one in use when it is the person's. @returns {void} */
  openApnForm() {
    const sheet = this.apnSheet.value;
    const apn = this.mobile.value?.apn;
    if (sheet === null) return;
    const own = apn !== undefined && apn.mode === "manual";
    this.apnSheet.value = { ...sheet, error: "", form: { apn: own ? apn.name : "", username: own ? apn.username : "", password: "", ipType: own ? apn.ipType : "" } };
  }

  /**
   * @param {keyof ApnForm} field
   * @param {string} value
   */
  setApnField(field, value) {
    const sheet = this.apnSheet.value;
    if (sheet === null || sheet.form === null) return;
    const form = field === "ipType" ? { ...sheet.form, ipType: /** @type {ApnForm["ipType"]} */ (value) } : { ...sheet.form, [field]: value };
    this.apnSheet.value = { ...sheet, form, error: "" };
  }

  /**
   * Saves a choice: carlOS's automatic one, an access point from the list, or the typed one.
   * @param {"auto" | MobileApnEntry | "form"} pick
   */
  async chooseApn(pick) {
    const sheet = this.apnSheet.value;
    if (sheet === null || sheet.busy) return;
    /** @type {import("../../../backend/contract.ts").MobileApnChoice} */
    let choice = { mode: "auto" };
    if (pick === "form") {
      const form = sheet.form;
      if (form === null) return;
      const problem = apnFormError(form);
      if (problem.length > 0) {
        this.apnSheet.value = { ...sheet, error: problem };
        return;
      }
      choice = { mode: "manual", apn: form.apn.trim(), username: form.username.trim(), password: form.password, ipType: form.ipType };
    } else if (pick !== "auto")
      choice = { mode: "manual", apn: pick.apn, username: pick.username, password: pick.password, ipType: "" };
    this.apnSheet.value = { ...sheet, busy: true, error: "" };
    try {
      await act("device.setMobileApn", { choice });
      this.apnSheet.value = null;
    } catch (error) {
      this.apnSheet.value = { ...sheet, busy: false, error: messageOf(error) };
    }
  }

  async changeMobile() {
    const mobile = this.mobile.value;
    if (mobile === null) return;
    await this.change("mobile", () => act("device.setMobileData", { on: mobile.on !== true }));
  }

  async loadDisplay() {
    for (const area of ["display", "brightness", "screen"]) this.fail(area, null);
    await Promise.all([this.reread(this.displayInfo), this.rereadDevice("brightness"), system.size.value === "compact" ? this.reread(this.screenInfo) : Promise.resolve()]);
  }

  /** Save a bug report into Downloads and say where it went. */
  async saveReport() {
    if (this.reportBusy.value) return;
    this.reportBusy.value = true;
    this.reportName.value = "";
    this.reportError.value = "";
    try {
      this.reportName.value = await backend().call.saveReport();
    } catch (error) {
      this.reportError.value = messageOf(error);
    } finally {
      this.reportBusy.value = false;
    }
  }

  async loadAbout() {
    this.fail("about", null);
    this.uptimeText.value = formatUptime(this.liveUptime());
    this.startUptime();
    await this.reread(this.aboutInfo);
    const about = this.aboutInfo.peek();
    if (about !== undefined) {
      this.noteUptime(about.uptime);
      this.uptimeText.value = formatUptime(this.liveUptime());
    }
    await this.reread(this.gpuInfo);
  }

  /** @param {number} value */
  noteUptime(value) {
    if (typeof value !== "number" || value <= 0) return;
    this.uptime = value;
    this.uptimeAt = Date.now();
  }

  liveUptime() {
    return this.uptime > 0 ? this.uptime + (Date.now() - this.uptimeAt) / 1000 : 0;
  }

  startUptime() {
    if (this.uptimeTimer !== null) return;
    this.uptimeTimer = setTimeout(() => {
      this.uptimeTimer = null;
      if (this.page.value !== "about" || this.listView.value) return;
      this.uptimeText.value = formatUptime(this.liveUptime());
      this.startUptime();
    }, 1000);
  }

  /** @param {LevelKind} kind @param {number} level */
  previewLevel(kind, level) {
    if (kind === "volume") {
      const sound = this.sound.value;
      if (sound === null) return;
      const next = { ...sound, level: clampLevel(level, 0) };
      this.volumePreview.value = next;
      this.queueLevel("volume", next.level);
    } else {
      const brightness = this.brightness.value;
      if (brightness === null) return;
      const next = { ...brightness, level: clampLevel(level, 1) };
      this.brightnessPreview.value = next;
      this.queueLevel("brightness", next.level);
    }
  }

  /** @param {LevelKind} kind @param {number} level */
  queueLevel(kind, level) {
    const timer = kind === "volume" ? this.volumeTimer : this.brightnessTimer;
    const lastSent = kind === "volume" ? this.volumeLastSent : this.brightnessLastSent;
    if (kind === "volume") this.volumePending = level;
    else this.brightnessPending = level;
    if (timer !== null) return;
    const delay = Math.max(0, 100 - (Date.now() - lastSent));
    const run = () => {
      if (kind === "volume") {
        this.volumeTimer = null;
        const pending = this.volumePending;
        this.volumePending = null;
        if (pending !== null) {
          this.volumeLastSent = Date.now();
          void this.changeVolume(pending);
        }
      } else {
        this.brightnessTimer = null;
        const pending = this.brightnessPending;
        this.brightnessPending = null;
        if (pending !== null) {
          this.brightnessLastSent = Date.now();
          void this.changeBrightness(pending);
        }
      }
    };
    if (kind === "volume") this.volumeTimer = setTimeout(run, delay);
    else this.brightnessTimer = setTimeout(run, delay);
  }

  /** @param {LevelKind} kind @param {number} level */
  commitLevel(kind, level) {
    if (kind === "volume") {
      if (this.volumeTimer !== null) clearTimeout(this.volumeTimer);
      this.volumeTimer = null;
      this.volumePending = null;
      this.volumeLastSent = Date.now();
      void this.changeVolume(clampLevel(level, 0));
    } else {
      if (this.brightnessTimer !== null) clearTimeout(this.brightnessTimer);
      this.brightnessTimer = null;
      this.brightnessPending = null;
      this.brightnessLastSent = Date.now();
      void this.changeBrightness(clampLevel(level, 1));
    }
  }

  /** @param {number} level */
  async changeVolume(level) {
    this.fail("sound", null);
    try {
      await act("device.setVolume", { level });
    } catch (error) {
      this.failed("sound", messageOf(error));
    }
    if (this.volumeTimer === null && this.volumePending === null) this.volumePreview.value = null;
  }

  /** @param {number} level */
  async changeBrightness(level) {
    this.fail("brightness", null);
    try {
      await act("device.setBrightness", { level });
    } catch (error) {
      this.failed("brightness", messageOf(error));
    }
    if (this.brightnessTimer === null && this.brightnessPending === null) this.brightnessPreview.value = null;
  }

  async changeMute() {
    const sound = this.sound.value;
    if (sound === null) return;
    await this.change("sound", () => act("device.setMuted", { muted: !sound.muted }));
  }

  /** @param {number} seconds */
  async changeScreenOff(seconds) {
    await this.change("screen", () => backend().call.setScreenOffSeconds(seconds), (answer) => this.screenInfo.mutate(() => answer));
  }

  /** @param {number} seconds */
  async changeSleepAfter(seconds) {
    await this.change("screen", () => backend().call.setSleepAfterSeconds(seconds), (answer) => this.screenInfo.mutate(() => answer));
  }

  /** @param {boolean} automatic */
  async changeScreenOffAuto(automatic) {
    await this.change("screen", () => backend().call.setScreenOffAuto(automatic), (answer) => this.screenInfo.mutate(() => answer));
  }

  /** @param {string} lockOn */
  async changeLockOn(lockOn) {
    await this.change("screen", () => backend().call.setLockOn(lockOn), (answer) => this.screenInfo.mutate(() => answer));
  }

  /** @param {"auto" | "phone" | "desktop"} mode */
  async changeDeviceMode(mode) {
    await this.change("screen", () => backend().call.setDeviceMode(mode), (answer) => {
      this.screenInfo.mutate(() => answer);
      system.setModeChoice(mode);
    });
  }

  async changeBlocking() {
    const privacy = this.privacy.value;
    if (privacy === null) return;
    await this.change("privacy", () => act("device.setBlocking", { on: !privacy.blocking }));
  }

  /**
   * Forget what a Browser site was allowed and refused: every kept permission goes back to asking,
   * and the origin's row is removed from the settings when nothing is left.
   * @param {string} origin
   */
  async forgetSite(origin) {
    const all = /** @type {SitePermissions} */ (preferences.saved.value?.sitePermissions ?? {});
    const kept = all[origin];
    if (kept === undefined) return;
    for (const permission of [...new Set([...kept.granted, ...kept.refused])])
      await permissions.set("site:" + origin, permission, "ask");
    const next = { ...all };
    delete next[origin];
    await preferences.save({ sitePermissions: next });
  }

  /** @param {string} outputName @param {number} scale */
  async changeScale(outputName, scale) {
    await this.change(outputName + ":scale", () => backend().call.setScale(outputName, scale), (answer) => this.displayInfo.mutate(() => answer));
  }

  /** @param {string} outputName @param {import("../../../backend/contract.ts").DisplayMode} mode */
  async changeMode(outputName, mode) {
    await this.change(outputName + ":mode", () => backend().call.setMode(outputName, mode.width, mode.height), (answer) => this.displayInfo.mutate(() => answer));
  }

  async loadSecurity() {
    this.fail("security", null);
    await this.reread(this.securityInfo);
    this.followSecurity();
  }

  stopSecurity() {
    if (this.securityTimer !== null) clearTimeout(this.securityTimer);
    this.securityTimer = null;
  }

  followSecurity() {
    this.stopSecurity();
    const state = this.security.value;
    if (state === null || state.state !== "working") return;
    this.securityTimer = setTimeout(async () => {
      this.securityTimer = null;
      try {
        const current = await this.securityInfo.refresh();
        this.fail("security", null);
        if (current.state === "idle" && this.wantKey) {
          this.wantKey = false;
          this.recoveryKey.value = await backend().call.takeRecoveryKey();
          if (this.recoveryKey.value.length === 0) this.fail("security", t("settings.security.recoveryUnread"));
        }
        if (current.state === "error") this.wantKey = false;
      } catch (failure) {
        this.fail("security", messageOf(failure));
      }
      this.followSecurity();
    }, 1000);
  }

  /** @param {boolean} setting */
  openPinForm(setting) {
    this.securityForm.value = { kind: "pin", current: "", pin: "", repeat: "", error: "", setting };
  }

  openRemovePin() {
    this.securityForm.value = { kind: "pin", current: "", pin: "", repeat: "", error: "" };
  }

  openRecoveryForm() {
    this.securityForm.value = { kind: "recovery", current: "", pin: "", repeat: "", error: "" };
  }

  openPowerwashForm() {
    this.securityForm.value = { kind: "powerwash", current: "", pin: "", repeat: "", error: "" };
  }

  cancelSecurityForm() {
    this.securityForm.value = null;
  }

  /** @param {"current" | "pin" | "repeat"} field @param {string} value */
  setSecurityField(field, value) {
    const form = this.securityForm.value;
    if (form !== null) this.securityForm.value = { ...form, [field]: value };
  }

  async submitSecurity() {
    const form = this.securityForm.value;
    const state = this.security.value;
    if (form === null || state === null) return;
    const hasPin = state.unlock === "tpm+pin";
    try {
      if (form.kind === "pin") {
        const error = pinError(form.pin, form.repeat);
        if (error.length > 0) {
          this.securityForm.value = { ...form, error };
          return;
        }
        const answer = await backend().call.setPin(form.pin, hasPin ? form.current : "");
        this.securityInfo.mutate(() => answer);
      } else if (form.kind === "recovery") {
        this.recoveryKey.value = "";
        this.wantKey = true;
        const answer = await backend().call.createRecoveryKey(hasPin ? form.current : "");
        this.securityInfo.mutate(() => answer);
      } else {
        await backend().call.powerwash();
        /** @type {SecurityState} */
        const washing = { ...state, state: "working", message: "powerwash" };
        this.securityInfo.mutate(() => washing);
      }
      this.securityForm.value = null;
      this.fail("security", null);
    } catch (failure) {
      const current = this.securityForm.value;
      if (current !== null) this.securityForm.value = { ...current, error: messageOf(failure) };
    }
    this.followSecurity();
  }

  clearRecoveryKey() {
    this.recoveryKey.value = "";
  }

  /** @param {string} title @param {Choices} options @param {number | string} current @param {(value: number | string) => Promise<void> | void} pick */
  openChoice(title, options, current, pick) {
    this.choice.value = { title, options, current, pick };
  }

  closeChoice() {
    this.choice.value = null;
  }

  /** @param {number | string} value */
  async pickChoice(value) {
    const choice = this.choice.value;
    if (choice === null) return;
    this.choice.value = null;
    await choice.pick(value);
  }

  async runSetup() {
    const path = "../controllers/onboarding.js";
    const module = /** @type {{ default: { start: () => void } }} */ (await import(path));
    module.default.start();
  }

  /** @param {string} title @param {Choices} choices @param {number | string} current @param {(value: number | string) => Promise<void> | void} pick */
  openScreenChoice(title, choices, current, pick) {
    this.openChoice(title, choices, current, pick);
  }
}

export default new Settings();
