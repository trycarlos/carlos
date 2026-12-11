/**
 * @file The hub controller.
 *
 * - `sms`: the SMS conversations, polled apart from the Messages app.
 * - `sites`: each pinned site's unread count and newest notice, as the browser reports them.
 * - `check`: reads the conversations; a conversation whose unread count grew since the last read is a notice.
 */
import conversation from "../models/conversation.js";
import { Controller } from "@lightstart/light/controller/class";
import { computed, signal } from "@lightstart/light/signals";
import notifications from "./notifications.js";
import apps from "./apps.js";
import { act } from "../lib/actions.js";
import { backend } from "../lib/backend/index.js";
import { summarize } from "../lib/hub.js";

/** @import { SiteState, SmsConversation } from "../lib/hub.js" */

const POLL = 30000;

class Hub extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<SmsConversation[]>} */
  sms = signal(/** @type {SmsConversation[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<Map<string, SiteState>>} */
  sites = signal(/** @type {Map<string, SiteState>} */ (new Map()));
  summary = computed(() => summarize(this.sms.value, this.sites.value));
  /** @type {Map<string, number>} */
  _seen = new Map();
  _primed = false;

  constructor() {
    super("hub");
  }

  connected() {
    const timer = setInterval(() => void this.check(), POLL);
    this.$own(() => clearInterval(timer));
    return this.check();
  }

  async check() {
    /** @type {SmsConversation[]} */
    let list;
    try {
      if ((await backend().call.messagesAvailable()) !== true) return;
      await act("messages.sync", null);
      list = /** @type {SmsConversation[]} */ (/** @type {unknown} */ (await conversation.getAll({ order: [{ field: "at", direction: "desc" }] })));
    } catch {
      return;
    }
    for (const entry of list) {
      const before = this._seen.get(entry.number) ?? 0;
      if (this._primed && entry.unread > before)
        notifications.notify({ app: "messages", appName: "Messages", title: (entry.name ?? "").length > 0 ? String(entry.name) : entry.number, text: entry.last, onOpen: () => void apps.open("messages", "/c/" + encodeURIComponent(entry.number)) });
      this._seen.set(entry.number, entry.unread);
    }
    this._primed = true;
    this.sms.value = list;
  }

  /**
   * The browser tells the hub about a site's notifications.
   * @param {string} id the hub's id for the site
   * @param {SiteState} state
   */
  setSite(id, state) {
    const next = new Map(this.sites.value);
    next.set(id, state);
    this.sites.value = next;
  }
}

export default new Hub();
