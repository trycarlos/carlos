/**
 * @file The lock screen: the installed lockscreen packages, the one shown (the layout's, unless the
 * person picked another; the address bar's `lock` tries one) and the person's privacy choices. Its
 * colours and typeface are the system theme's (controllers/look.js).
 */
import { Controller } from "@lightstart/light/controller/class";
import { resource } from "@lightstart/light/controller/resource";
import { computed } from "@lightstart/light/signals";
import app from "../app.js";
import { backend } from "../lib/backend/index.js";
import { partOf } from "../lib/layouts.js";
import { lookOf } from "../lib/lock-look.js";
import look from "./look.js";
import preferences from "./preferences.js";
import safeMode from "./safe-mode.js";

/** @import { App } from "../../../contract.ts" */
/** @import { LockPrivacy } from "../lib/lock-lines.js" */
/** @import { Setting } from "../models/setting.js" */

class LockLook extends Controller {
  lockLooks = resource(() => backend().call.lockLooks(), { name: "lock-look.looks", ready: false });
  /** @type {import("@lightstart/light/signals").Computed<App[]>} */
  looks = computed(() => this.lockLooks.value.value ?? []);
  /** The chosen lock, or null in safe mode so the shell's own lock stands in. */
  look = computed(() => (safeMode.on.value ? null : lookOf(this.looks.value, app.args.string("lock") ?? partOf(look.layout.value, "lock", preferences.saved.value?.lockLook))));

  /** @type {import("@lightstart/light/signals").Computed<LockPrivacy>} */
  privacy = computed(() => ({
    messages: preferences.saved.value?.lockMessages === "names" ? "names" : "count",
    task: preferences.saved.value?.lockTask === "count" ? "count" : "title",
    weather: preferences.saved.value?.lockWeather !== false,
    music: preferences.saved.value?.lockMusic !== false,
  }));

  constructor() {
    super("lock-look");
  }

  connected() {
    this.$own(backend().on("installed", () => void this.load()));
    return this.load();
  }

  async load() {
    await this.lockLooks.refresh().catch(() => undefined);
  }

  /** The lock font the person chose, "" for the theme's. @type {import("@lightstart/light/signals").Computed<string>} */
  font = computed(() => preferences.saved.value?.lockFont ?? "");

  /** @param {string} id */
  setLook(id) {
    return preferences.save({ lockLook: id });
  }

  /** @param {string} id */
  setFont(id) {
    return preferences.save({ lockFont: id });
  }

  /** @param {Partial<LockPrivacy>} patch */
  setPrivacy(patch) {
    /** @type {Partial<Pick<Setting, "lockMessages" | "lockTask" | "lockWeather" | "lockMusic">>} */
    const changes = {};
    if (patch.messages === "count" || patch.messages === "names") changes.lockMessages = patch.messages;
    if (patch.task === "title" || patch.task === "count") changes.lockTask = patch.task;
    if (typeof patch.weather === "boolean") changes.lockWeather = patch.weather;
    if (typeof patch.music === "boolean") changes.lockMusic = patch.music;
    return preferences.save(changes);
  }
}

export default new LockLook();
