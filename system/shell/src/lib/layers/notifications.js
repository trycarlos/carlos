/**
 * @file The notifications shim: its source is the page's now and the backend installs it in every
 * controlled frame's main world (`setFrameLayers`), guarding itself by the pinned hosts.
 */

/** The binding the shim calls with a notification's title, body and tag; the backend's `NOTIFY_BINDING` (`system/backend/src/notify.ts`). */
export const NOTIFY_BINDING = "__carlosNotify";

/**
 * The script installed in a controlled frame at document start. Off the pinned hosts it returns
 * before touching anything; on one it makes the site believe notifications are granted and sends
 * each one to the binding. Shapes stay close to the real objects so a site's own code does not
 * throw on them.
 * @param {string[]} hosts
 * @returns {string}
 */
export const notificationShim = (hosts) => `(() => {
  const hosts = ${JSON.stringify(hosts)};
  if (!hosts.includes(location.hostname)) return;
  if (window.__carlosNotifyInstalled) return;
  window.__carlosNotifyInstalled = true;
  const send = (data) => {
    try {
      if (typeof window.${NOTIFY_BINDING} === "function") window.${NOTIFY_BINDING}(JSON.stringify(data));
    } catch (error) {
      // The binding is gone (a frame detaching); the notification is simply lost.
    }
  };
  const optionsOf = (value) => (value !== null && typeof value === "object" ? value : {});
  const textOf = (value) => (typeof value === "string" ? value : "");
  class CarlosNotification {
    static get permission() {
      return "granted";
    }
    static get maxActions() {
      return 0;
    }
    static requestPermission(callback) {
      if (typeof callback === "function") callback("granted");
      return Promise.resolve("granted");
    }
    constructor(title, options) {
      const o = optionsOf(options);
      this.title = textOf(title);
      this.body = textOf(o.body);
      this.tag = textOf(o.tag);
      this.icon = textOf(o.icon);
      this.badge = textOf(o.badge);
      this.image = textOf(o.image);
      this.lang = textOf(o.lang);
      this.dir = "auto";
      this.data = o.data;
      this.actions = Array.isArray(o.actions) ? o.actions : [];
      this.timestamp = typeof o.timestamp === "number" ? o.timestamp : Date.now();
      this.silent = o.silent === true;
      this.requireInteraction = o.requireInteraction === true;
      this.onclick = null;
      this.onclose = null;
      this.onerror = null;
      this.onshow = null;
      send({ title: this.title, body: this.body, tag: this.tag });
    }
    close() {
      if (typeof this.onclose === "function") this.onclose({ type: "close", target: this });
    }
    addEventListener() {}
    removeEventListener() {}
    dispatchEvent() {
      return true;
    }
  }
  try {
    window.Notification = CarlosNotification;
  } catch (error) {
    // A page that froze Notification keeps its own.
  }
  const registration = typeof ServiceWorkerRegistration === "undefined" ? null : ServiceWorkerRegistration.prototype;
  if (registration !== null && typeof registration.showNotification === "function") {
    registration.showNotification = function (title, options) {
      const o = optionsOf(options);
      send({ title: textOf(title), body: textOf(o.body), tag: textOf(o.tag) });
      return Promise.resolve();
    };
  }
  const permissions = navigator.permissions;
  if (permissions !== null && typeof permissions === "object" && typeof permissions.query === "function") {
    const original = permissions.query.bind(permissions);
    permissions.query = function (descriptor) {
      if (descriptor !== null && typeof descriptor === "object" && descriptor.name === "notifications") {
        return Promise.resolve({
          state: "granted",
          onchange: null,
          addEventListener() {},
          removeEventListener() {},
          dispatchEvent() {
            return true;
          },
        });
      }
      return original(descriptor);
    };
  }
})();`;

/** @type {import("./index.js").Layer} */
export const notifications = {
  name: "notifications",
  world: "main",
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: true,
  kinds: ["tab", "private", "site", "app", "component", "companion", "preview"],
  replaces: ["window.Notification", "ServiceWorkerRegistration.prototype.showNotification"],
  wraps: ["navigator.permissions.query"],
  listens: [],
  answers: "binding __carlosNotify",
  deliveredBy: "backend",
  source: ({ hosts }) => notificationShim(hosts ?? []),
};
