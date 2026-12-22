import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runInNewContext } from "node:vm";
import { NOTIFY_BINDING, notificationShim, notifications } from "../src/lib/layers/notifications.js";

const allowed = ["web.whatsapp.com", "x.com"];

/**
 * @param {string} hostname
 * @returns {{ sandbox: Record<string, unknown>, calls: string[] }}
 */
const sandboxFor = (hostname) => {
  /** @type {string[]} */
  const calls = [];
  class OriginalNotification {}
  class Registration {
    /** @returns {Promise<void>} */
    showNotification() {
      return Promise.resolve();
    }
  }
  /** @type {Record<string, unknown>} */
  const sandbox = {
    location: { hostname },
    navigator: {
      permissions: {
        /** @param {{ name?: string }} descriptor */
        query: (descriptor) => Promise.resolve({ state: descriptor.name === "notifications" ? "prompt" : "granted" }),
      },
    },
    Notification: OriginalNotification,
    ServiceWorkerRegistration: Registration,
    console,
    __carlosNotify: (/** @type {string} */ payload) => {
      calls.push(payload);
    },
  };
  sandbox["window"] = sandbox;
  return { sandbox, calls };
};

describe("the notifications layer", () => {
  it("builds the shim from the hosts in its context", () => {
    assert.equal(notifications.source?.({ hosts: allowed }), notificationShim(allowed));
  });

  it("runs the shim only on a pinned host", () => {
    const denied = sandboxFor("example.com");
    runInNewContext(notificationShim(allowed), denied.sandbox);
    assert.equal(typeof denied.sandbox["Notification"], "function");
    assert.equal(denied.calls.length, 0, "nothing was sent from a host not in the list");
    assert.equal((/** @type {{ name: string }} */ (denied.sandbox["Notification"])).name, "OriginalNotification");
    assert.equal(denied.sandbox["__carlosNotifyInstalled"], undefined);
  });

  it("makes a pinned host's notifications granted and sends each one", async () => {
    const allowedRun = sandboxFor("web.whatsapp.com");
    runInNewContext(notificationShim(allowed), allowedRun.sandbox);
    const Notification = /** @type {{ permission: string, requestPermission: (callback?: (answer: string) => void) => Promise<string> }} */ (allowedRun.sandbox["Notification"]);
    assert.equal(Notification.permission, "granted");
    let answered = "";
    assert.equal(await Notification.requestPermission((answer) => (answered = answer)), "granted");
    assert.equal(answered, "granted");
    assert.equal(await Notification.requestPermission(), "granted");
    const Construct = /** @type {new (title: string, options: { body: string, tag: string }) => unknown} */ (allowedRun.sandbox["Notification"]);
    new Construct("Mãe", { body: "Chegou bem?", tag: "chat" });
    const payload = JSON.parse(allowedRun.calls[0] ?? "null");
    assert.deepEqual(payload, { title: "Mãe", body: "Chegou bem?", tag: "chat" });
    assert.equal(typeof allowedRun.sandbox[NOTIFY_BINDING], "function");
  });

  it("catches ServiceWorkerRegistration.showNotification and permissions.query", async () => {
    const allowedRun = sandboxFor("x.com");
    runInNewContext(notificationShim(allowed), allowedRun.sandbox);
    const Registration = /** @type {{ prototype: { showNotification: (title: string, options: { body: string }) => Promise<void> } }} */ (allowedRun.sandbox["ServiceWorkerRegistration"]);
    await Registration.prototype.showNotification("Bruno", { body: "Hello" });
    const payload = JSON.parse(allowedRun.calls[0] ?? "null");
    assert.deepEqual(payload, { title: "Bruno", body: "Hello", tag: "" });
    const permissions = /** @type {{ permissions: { query: (descriptor: { name: string }) => Promise<{ state: string }> } }} */ (allowedRun.sandbox["navigator"]);
    assert.equal((await permissions.permissions.query({ name: "notifications" })).state, "granted");
    assert.equal((await permissions.permissions.query({ name: "geolocation" })).state, "granted");
  });
});
