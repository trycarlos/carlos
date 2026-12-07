/**
 * @file Updates: the system's version and what the update server offers, the daily check, and the
 * notices that carry it to the person. It asks once a day (when the last check is a day old and the
 * device is online and set up), never while a check or install runs; announces a newer carlOS once
 * per version; fetches the release notes; and follows an install to its restart. The root helper
 * does the work; this only asks it and reads its answer.
 */
import { Controller } from "@lightstart/light/controller/class";
import { resource } from "@lightstart/light/controller/resource";
import { computed, effect, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { backend } from "../lib/backend/index.js";
import { messageOf } from "../lib/settings.js";
import device from "./device.js";
import notifications from "./notifications.js";
import preferences from "./preferences.js";
import settings from "./settings.js";

/** @import { Updates } from "../../../contract.ts" */

const DAY_MS = 24 * 60 * 60 * 1000;
const POLL_MS = 2000;
const ANNOUNCED_KEY = "carlos.updates.announced";
const PENDING_KEY = "carlos.updates.pending";
const NOTICE = "settings.updates.notice";

/** @returns {Storage | null} */
const storage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/** @param {string} key @returns {string} */
const readStored = (key) => {
  try {
    return storage()?.getItem(key) ?? "";
  } catch {
    return "";
  }
};

/** @param {string} key @param {string} value */
const writeStored = (key, value) => {
  try {
    if (value.length > 0) storage()?.setItem(key, value);
    else storage()?.removeItem(key);
  } catch {
    // Private storage: the session's own memory still keeps the version.
  }
};

/** The first meaningful line of some notes, for a notice's one line. @param {string} text @returns {string} */
export const firstNoteLine = (text) => {
  for (const raw of text.split("\n")) {
    const line = raw.trim().replace(/^[-*]\s+/, "").replace(/[*_`]/g, "");
    if (line.length === 0 || line.startsWith("#")) continue;
    return line;
  }
  return "";
};

/** A note's plain-text paragraphs, blank-line separated. @param {string} text @returns {string[]} */
export const noteParagraphs = (text) => text.split(/\n\s*\n/).map((block) => block.trim()).filter((block) => block.length > 0);


/** carlOS's own packages: carlos, carlos-* and postmarketos-ui-carlos. @param {string} name */
export const isCarlosPackage = (name) => name === "carlos" || name.startsWith("carlos-") || name === "postmarketos-ui-carlos";

class UpdatesController extends Controller {
  info = resource(() => backend().call.updates(), { ready: false, name: "settings.updates" });
  /** The system's update state, null until the backend's first answer. */
  updates = computed(() => this.info.value.value ?? null);
  /** The last failed change, else the reading's. */
  error = computed(() => {
    if (this.failure.value.length > 0) return this.failure.value;
    const error = this.info.error.value;
    return error === null || error === undefined ? "" : messageOf(error);
  });
  /** An update is available and not yet installed: the row shows a dot. */
  badge = computed(() => {
    const current = this.updates.value;
    if (current === null) return false;
    return current.available.length > 0 && current.state !== "installed" && current.available !== current.current;
  });
  /** Whether the person is asking to restart now. @type {import("@lightstart/light/signals").Signal<boolean>} */
  confirm = signal(false);
  busy = signal(false);
  failure = signal("");
  /** The available version's release notes, once fetched. */
  notes = signal("");
  /** The version the notes belong to. */
  notesFor = "";
  lastCheck = 0;
  checking = false;
  announced = "";
  installedFor = "";
  installedNoticeFor = "";
  updatedNoticeFor = "";
  failedFor = "";
  /** @type {ReturnType<typeof setTimeout> | null} */
  timer = null;

  constructor() {
    super("updates");
  }

  connected() {
    this.announced = readStored(ANNOUNCED_KEY);
    this.installedFor = readStored(PENDING_KEY);
    const watch = effect(() => {
      void preferences.saved.value;
      void device.online.value;
      void this.maybeCheck();
    });
    this.$own(() => watch.dispose());
    const follow = effect(() => {
      const current = this.info.value.value;
      if (current !== null && current !== undefined) void this.consider(current);
    });
    this.$own(() => follow.dispose());
    const tick = setInterval(() => void this.maybeCheck(), DAY_MS);
    this.$own(() => clearInterval(tick));
    void this.info.ensure().catch(() => undefined);
    return null;
  }

  disconnected() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    return null;
  }

  /** Read the state again, announcing what changed. @returns {Promise<void>} */
  /** Ask again for the state, as Settings › Updates opens: what it shows is never an old answer. @returns {Promise<void>} */
  async reopen() {
    this.failure.value = "";
    await this.info.refresh().catch(() => undefined);
    const current = this.info.peek();
    if (current !== null && current !== undefined) this.consider(current);
  }

  async load() {
    this.failure.value = "";
    await this.info.ensure().catch(() => undefined);
    const current = this.info.peek();
    if (current !== null && current !== undefined) this.consider(current);
  }

  /** The daily check: only set up, online, idle, and when the last check is a day old. @returns {Promise<void>} */
  async maybeCheck() {
    if (this.checking) return;
    // Truthy, not true: rows from before the models kept it as 1.
    if (!preferences.saved.value?.onboarded) return;
    if (device.online.value !== true) return;
    if (this.info.peek() === undefined) await this.info.ensure().catch(() => undefined);
    const current = this.info.peek();
    if (current === null || current === undefined) return;
    if (current.state === "checking" || current.state === "installing" || current.state === "installed") return;
    const last = Math.max(current.checked, this.lastCheck);
    if (last > 0 && Date.now() - last < DAY_MS) return;
    await this.check();
  }

  /** @param {Updates} current */
  async consider(current) {
    this.follow();
    if (current.state !== "error" && current.current === this.installedFor && current.current.length > 0) {
      this.installedFor = "";
      writeStored(PENDING_KEY, "");
      if (this.updatedNoticeFor !== current.current) {
        this.updatedNoticeFor = current.current;
        this.post({
          key: "updated",
          title: t(NOTICE + ".updatedTitle", { version: current.current }),
          text: "",
          open: true,
        });
      }
      return;
    }
    if (current.state === "installed") {
      const version = current.available.length > 0 ? current.available : current.current;
      if (version.length > 0 && version !== this.installedFor) {
        this.installedFor = version;
        writeStored(PENDING_KEY, version);
      }
      if (version.length > 0 && this.installedNoticeFor !== version) {
        this.installedNoticeFor = version;
        this.dismissNotice();
        this.post({
          key: "installed",
          title: t(NOTICE + ".installedTitle", { version }),
          text: "",
          open: true,
          restart: true,
        });
      }
      return;
    }
    if (current.state === "error" && this.installedFor.length > 0 && this.failedFor !== current.message) {
      this.failedFor = current.message;
      this.installedFor = "";
      writeStored(PENDING_KEY, "");
      this.post({
        key: "failed",
        title: t(NOTICE + ".failedTitle"),
        text: current.message.length > 0 ? current.message : t(NOTICE + ".failedText"),
        open: true,
        goBack: true,
      });
      return;
    }
    const version = current.available;
    if (version.length === 0 || version === current.current) return;
    if (this.announced === version) return;
    this.announced = version;
    writeStored(ANNOUNCED_KEY, version);
    const notes = await this.ensureNotes(version);
    const line = firstNoteLine(notes);
    const count = current.changes.length;
    this.post({
      key: "available",
      title: t(NOTICE + ".availableTitle", { version }),
      text: line.length > 0 ? line : count > 0 ? t(NOTICE + ".count", { count }) : "",
      open: true,
      install: true,
    });
  }

  /** @param {string} version @returns {Promise<string>} */
  async ensureNotes(version) {
    if (this.notesFor === version) return this.notes.value;
    this.notesFor = version;
    this.notes.value = "";
    try {
      const text = await backend().call.updateNotes(version);
      if (this.notesFor === version) this.notes.value = text;
      return text;
    } catch {
      if (this.notesFor === version) this.notes.value = "";
      return "";
    }
  }

  /**
   * @param {{ key: string, title: string, text: string, open?: boolean, install?: boolean, restart?: boolean, goBack?: boolean }} notice
   */
  post(notice) {
    /** @type {{ label: string, run: () => void, primary: boolean }[]} */
    const actions = [];
    if (notice.install) actions.push({ label: t(NOTICE + ".install"), run: () => void this.installAndOpen(), primary: true });
    if (notice.restart) actions.push({ label: t(NOTICE + ".restart"), run: () => void this.restart(), primary: true });
    if (notice.goBack) actions.push({ label: t(NOTICE + ".goBack"), run: () => settings.openPage("updates"), primary: true });
    actions.push({ label: t(NOTICE + ".later"), run: () => undefined, primary: false });
    this.noticeId = notifications.notify({
      app: "settings",
      appName: "Settings",
      title: notice.title,
      text: notice.text,
      onOpen: () => settings.openPage("updates"),
      actions,
    });
  }

  noticeId = /** @type {string | null} */ (null);

  dismissNotice() {
    if (this.noticeId !== null) notifications.dismiss(this.noticeId);
    this.noticeId = null;
  }

  async check() {
    if (this.busy.value) return false;
    this.checking = true;
    this.busy.value = true;
    this.failure.value = "";
    try {
      const answer = await backend().call.checkUpdates();
      this.info.mutate(() => answer);
      this.lastCheck = Date.now();
      this.follow();
      return true;
    } catch (error) {
      this.failure.value = messageOf(error);
      return false;
    } finally {
      this.busy.value = false;
      this.checking = false;
    }
  }

  async install() {
    if (this.busy.value) return false;
    this.busy.value = true;
    this.failure.value = "";
    const version = this.updates.value?.available ?? "";
    if (version.length > 0) {
      this.installedFor = version;
      writeStored(PENDING_KEY, version);
    }
    try {
      const answer = await backend().call.installUpdate();
      this.info.mutate(() => answer);
      this.follow();
      return true;
    } catch (error) {
      this.failure.value = messageOf(error);
      return false;
    } finally {
      this.busy.value = false;
    }
  }

  async rollback() {
    if (this.busy.value) return false;
    this.busy.value = true;
    this.failure.value = "";
    try {
      const answer = await backend().call.rollbackUpdate();
      this.info.mutate(() => answer);
      this.follow();
      return true;
    } catch (error) {
      this.failure.value = messageOf(error);
      return false;
    } finally {
      this.busy.value = false;
    }
  }

  /** @param {"stable" | "testing"} channel */
  async setChannel(channel) {
    if (this.busy.value) return false;
    this.busy.value = true;
    this.failure.value = "";
    try {
      const answer = await backend().call.setUpdateChannel(channel);
      this.info.mutate(() => answer);
      return true;
    } catch (error) {
      this.failure.value = messageOf(error);
      return false;
    } finally {
      this.busy.value = false;
    }
  }

  /** Whether what was installed is carlOS's own only: then a new session is enough, no reboot. */
  sessionRestartEnough() {
    const current = this.updates.value;
    const changes = current !== null && Array.isArray(current.changes) ? current.changes : [];
    return changes.length > 0 && changes.every((change) => isCarlosPackage(change.name));
  }

  async restart() {
    this.confirm.value = false;
    try {
      // carlOS's own packages are the shell and its scripts: a new session (a few seconds) runs them;
      // anything else (the kernel, a library) needs the phone restarted.
      if (this.sessionRestartEnough()) await backend().call.leaveSession();
      else await backend().call.restart();
    } catch (error) {
      this.failure.value = messageOf(error);
      return;
    }
    await this.info.refresh().catch(() => undefined);
    const current = this.info.peek();
    if (current !== null && current !== undefined) this.consider(current);
  }

  async installAndOpen() {
    settings.openPage("updates");
    await this.install();
  }

  follow() {
    if (this.timer !== null) return;
    const current = this.updates.value;
    if (current === null || (current.state !== "checking" && current.state !== "installing")) return;
    this.timer = setTimeout(async () => {
      this.timer = null;
      this.failure.value = "";
      await this.info.refresh().catch((error) => {
        this.failure.value = messageOf(error);
      });
      this.follow();
    }, POLL_MS);
  }
}

export default new UpdatesController();
