/**
 * @file Settings' Reset page: resetting the setting row, the two-step erase, and saving and
 * restoring the person's data. The backend does the work; this holds the sheets, the countdown
 * before an erase can be pressed, and where the file went.
 */
import { Controller } from "@lightstart/light/controller/class";
import { resource } from "@lightstart/light/controller/resource";
import { t } from "@lightstart/i18n";
import { signal } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import { messageOf } from "../lib/settings.js";

/** The seconds the red Erase button waits before it can be pressed. */
export const ERASE_SECONDS = 5;

/** The sheet in front of the page, if any. */
/** @typedef {"erase-first" | "erase-second" | "import-list" | "import-confirm" | null} SheetName */

class Reset extends Controller {
  exportFiles = resource(() => backend().call.exportFiles(), { ready: false, name: "reset.exports" });

  /** @type {import("@lightstart/light/signals").Signal<string>} */
  busy = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  error = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  note = signal("");
  /** @type {import("@lightstart/light/signals").Signal<SheetName>} */
  sheet = signal(/** @type {SheetName} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  countdown = signal(0);
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  keepFiles = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  passphrase = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  importName = signal("");
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  importPassphrase = signal("");

  /** @type {ReturnType<typeof setTimeout> | null} */
  countdownTimer = null;

  constructor() {
    super("reset");
  }

  connected() {
    this.$own(() => this.stopCountdown());
    return null;
  }

  stopCountdown() {
    if (this.countdownTimer !== null) clearTimeout(this.countdownTimer);
    this.countdownTimer = null;
  }

  clearMessages() {
    this.error.value = "";
    this.note.value = "";
  }

  cancel() {
    this.stopCountdown();
    this.countdown.value = 0;
    this.sheet.value = null;
  }

  /** Reset the setting row, keeping the name (in `me.json`) and whether setup is done. */
  async resetSettings() {
    if (this.busy.value.length > 0) return;
    this.clearMessages();
    this.busy.value = "settings";
    try {
      await backend().call.resetSettings();
      this.note.value = t("settings.reset.done.settings");
    } catch (error) {
      this.error.value = messageOf(error);
    } finally {
      this.busy.value = "";
    }
  }

  /** The first of the two sheets: nothing is erased until the second one's red button. */
  beginErase() {
    if (this.busy.value.length > 0) return;
    this.clearMessages();
    this.sheet.value = "erase-first";
  }

  /** The second sheet: the red Erase button waits five seconds. */
  continueErase() {
    this.sheet.value = "erase-second";
    this.countdown.value = ERASE_SECONDS;
    this.stopCountdown();
    this.tick();
  }

  tick() {
    if (this.countdown.value <= 0) {
      this.countdownTimer = null;
      return;
    }
    this.countdownTimer = setTimeout(() => {
      this.countdown.value = Math.max(0, this.countdown.value - 1);
      this.tick();
    }, 1000);
  }

  /** Erase everything, once the countdown has run out, and end the session. */
  async erase() {
    if (this.countdown.value > 0 || this.busy.value.length > 0) return;
    this.stopCountdown();
    this.clearMessages();
    this.busy.value = "erase";
    try {
      await backend().call.eraseEverything(this.keepFiles.value);
      this.sheet.value = null;
      this.note.value = t("settings.reset.done.erasing");
    } catch (error) {
      this.error.value = messageOf(error);
      this.busy.value = "";
    }
  }

  /** @param {boolean} on */
  setKeepFiles(on) {
    this.keepFiles.value = on;
  }

  /** @param {string} value */
  setPassphrase(value) {
    this.passphrase.value = value;
  }

  /** Save the person's data into Downloads and say where it went. */
  async saveData() {
    if (this.busy.value.length > 0) return;
    this.clearMessages();
    this.busy.value = "export";
    try {
      const name = String(await backend().call.exportData(this.passphrase.value));
      this.note.value = t("settings.reset.done.saved", { name });
      this.passphrase.value = "";
    } catch (error) {
      this.error.value = messageOf(error);
    } finally {
      this.busy.value = "";
    }
  }

  /** Ask for the export files in Downloads and show them. */
  async openImport() {
    if (this.busy.value.length > 0) return;
    this.clearMessages();
    this.importName.value = "";
    this.importPassphrase.value = "";
    this.sheet.value = "import-list";
    await this.exportFiles.refresh().catch(() => undefined);
  }

  /** @param {string} name */
  chooseImport(name) {
    this.importName.value = name;
    this.importPassphrase.value = "";
    this.sheet.value = "import-confirm";
  }

  /** @param {string} value */
  setImportPassphrase(value) {
    this.importPassphrase.value = value;
  }

  /** Restore the chosen export, then let the backend restart the session. */
  async importData() {
    if (this.importName.value.length === 0 || this.busy.value.length > 0) return;
    this.clearMessages();
    this.busy.value = "import";
    try {
      await backend().call.importData(this.importName.value, this.importPassphrase.value);
      this.sheet.value = null;
      this.note.value = t("settings.reset.done.restoring");
    } catch (error) {
      this.error.value = messageOf(error);
      this.busy.value = "";
    }
  }
}

export default new Reset();
