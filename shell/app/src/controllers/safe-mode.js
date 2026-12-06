/**
 * @file Safe mode: whether this session came up after crashing (phone/session.sh counted three
 * starts within two minutes) and why. It reads the backend's answer once, and when it is on, tells
 * the person in one notification and lets the lock, home and keyboard controllers fall back to
 * carlOS's own until the next start.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import notifications from "./notifications.js";
import settings from "./settings.js";

class SafeMode extends Controller {
  /** Whether this is a safe-mode session. @type {import("@lightstart/light/signals").Signal<boolean>} */
  on = signal(false);
  /** How many crashes the session's record holds. @type {import("@lightstart/light/signals").Signal<number>} */
  crashes = signal(0);
  _announced = false;

  constructor() {
    super("safe-mode");
  }

  connected() {
    return this.load();
  }

  async load() {
    try {
      const answer = await backend().call.safeMode();
      this.on.value = answer.on === true;
      this.crashes.value = typeof answer.crashes === "number" ? answer.crashes : 0;
    } catch {
      this.on.value = false;
    }
    if (!this.on.value || this._announced) return;
    this._announced = true;
    notifications.notify({
      app: "settings",
      appName: "Settings",
      title: "Safe mode",
      text: "carlOS started in safe mode after crashing. Your own lock screen, home and keyboard are off until the next start.",
      onOpen: () => settings.openPage("about"),
      actions: [{ label: "Open Settings", run: () => settings.openPage("about"), primary: true }],
    });
  }
}

export default new SafeMode();
