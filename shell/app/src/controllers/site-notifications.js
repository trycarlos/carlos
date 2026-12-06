/**
 * @file Site notifications through the broker (`docs/permissions.md`): tells the backend which
 * installed sites' and PWAs' hosts to catch notifications from (those that declare
 * `notifications` and were allowed it), and turns each caught notification into a carlOS
 * notification for its app once the broker allows it. Browser tabs keep their own path
 * (`controllers/browser.js`); a site opened there may only ask for an install permission and is
 * refused it.
 */
import { Controller } from "@lightstart/light/controller/class";
import { computed, effect } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import { appForSiteNotification, notifyHostsOf } from "../lib/browser.js";
import apps from "./apps.js";
import notifications from "./notifications.js";
import permissions from "./permissions.js";

/** @import { SiteNotificationEvent } from "../../../contract.ts" */

class SiteNotifications extends Controller {
  /** The hosts the backend should catch notifications from, for the installed records. */
  hosts = computed(() => notifyHostsOf(apps.installed.value));
  /** The last list sent to the backend, so a change of the records alone does not call again. */
  _sent = "";

  constructor() {
    super("site-notifications");
  }

  connected() {
    const follow = effect(() => {
      const hosts = this.hosts.value;
      const signature = hosts.join("\n");
      if (signature === this._sent) return;
      this._sent = signature;
      void backend().call.setNotifyHosts([...hosts]).catch(() => {});
    });
    this.$own(() => follow.dispose());
    this.$own(backend().on("siteNotification", (event) => {
      void this._notify(event);
    }));
    return null;
  }

  /** @param {SiteNotificationEvent} value */
  async _notify(value) {
    const record = appForSiteNotification(value.origin, apps.installed.value);
    if (record === null) return;
    if (!(await permissions.request({ app: record.id, permission: "notifications" }))) return;
    notifications.notify({
      app: record.id,
      appName: record.name,
      title: value.title,
      text: value.body,
      record,
    });
  }
}

export default new SiteNotifications();
