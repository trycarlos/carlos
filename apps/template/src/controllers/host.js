import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { whenCarlos } from "@carlos/host";
import { refusalText } from "../lib/capabilities.js";

/** @typedef {{ id: string, name: string, version: string, capabilities: string[] }} AppInfo */

class Host extends Controller {
  /** What carlOS answered to `app.info`, or null while it waits. @type {import("@lightstart/light/signals").Signal<AppInfo | null>} */
  ready = signal(null);
  /** The last answer or refusal, for the screen. @type {import("@lightstart/light/signals").Signal<string>} */
  message = signal("");

  constructor() {
    super("host");
  }

  connected() {
    void this.load();
    return null;
  }

  async load() {
    const carlos = await whenCarlos();
    if (carlos === null) {
      this.message.value = "carlOS is not here.";
      return;
    }
    try {
      this.ready.value = /** @type {AppInfo} */ (await carlos.ready);
    } catch (error) {
      this.message.value = refusalText(error);
    }
  }

  async notify() {
    this.message.value = "";
    const carlos = await whenCarlos();
    if (carlos === null) {
      this.message.value = "carlOS is not here.";
      return;
    }
    try {
      await carlos.request("notify", [{ title: "Hello", body: "This is your app." }]);
      this.message.value = "Sent.";
    } catch (error) {
      this.message.value = refusalText(error);
    }
  }
}

export default new Host();
