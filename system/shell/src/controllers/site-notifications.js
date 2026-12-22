/**
 * @file Site notifications through the broker (`docs/permissions.md`): tells the backend which
 * installed sites' and PWAs' hosts to catch notifications from (those that declare
 * `notifications` and were allowed it), and turns each caught notification into a carlOS
 * notification for its app once the broker allows it. A Light app's companion page counts as its
 * app, and says nothing while that app is in front of the person. An installed app's waiting
 * notifications go once the person opens it, however they did. Browser tabs keep their own path
 * (`controllers/browser.js`); a site opened there may only ask for an install permission and is
 * refused it.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, effect } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import { appForSiteNotification, notifyHostsOf } from "../lib/browser.js";
import { noticeRoute } from "../lib/companion.js";
import { backendLayers } from "../lib/layers/index.js";
import apps from "./apps.js";
import lock from "./lock.js";
import notifications from "./notifications.js";
import permissions from "./permissions.js";
import power from "./power.js";
import windows from "./windows.js";

/** @import { SiteNotificationEvent } from "../../../backend/contract.ts" */

class SiteNotifications extends Controller {
  /** The hosts the backend should catch notifications from, for the installed records. */
  hosts = computed(() => notifyHostsOf(apps.installed.value));
  /** The last list sent to the backend, so a change of the records alone does not call again; null before the first. */
  _sent = /** @type {string | null} */ (null);

  constructor() {
    super("site-notifications");
  }

  connected() {
    const follow = effect(() => {
      const hosts = this.hosts.value;
      const signature = hosts.join("\n");
      if (signature === this._sent) return;
      this._sent = signature;
      const list = [...hosts];
      void (async () => {
        try {
          await backend().call.setNotifyHosts(list);
        } catch {}
        try {
          await backend().call.setFrameLayers(backendLayers({ hosts: list }));
        } catch {}
      })();
    });
    this.$own(() => follow.dispose());
    const seen = effect(() => {
      const front = windows.front.value;
      if (front === null || !power.screenOn.value || lock.locked.value) return;
      for (const notice of notifications.items.peek())
        if (notice.actions.length === 0 && notice.record !== null && apps.windowId(notice.record.id) === front) notifications.dismiss(notice.id);
    });
    this.$own(() => seen.dispose());
    this.$own(backend().on("siteNotification", (event) => {
      void this._notify(event);
    }));
    return null;
  }

  /**
   * Whether the person is looking at the app: its companion page cannot know, being hidden always.
   * @param {string} id
   * @returns {boolean}
   */
  _watched(id) {
    return windows.front.peek() === apps.windowId(id) && power.screenOn.peek() && !lock.locked.peek();
  }

  /** @param {SiteNotificationEvent} value */
  async _notify(value) {
    const record = value.app.length > 0 ? apps.byId(value.app) : appForSiteNotification(value.origin, apps.installed.value);
    if (record === null || (value.app.length > 0 && this._watched(record.id))) return;
    if (!(await permissions.request({ app: record.id, permission: "notifications" }))) return;
    const route = value.app.length > 0 ? noticeRoute(record, value.tag) : undefined;
    notifications.notify({
      app: record.id,
      appName: record.name,
      title: value.title,
      text: value.body,
      onOpen: () => void (route === undefined ? apps.open(record.id) : apps.open(record.id, route)),
      record,
    });
  }
}

export default new SiteNotifications();
