import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MODEL_CAPS, capabilityRefusal, capsOf, eventAllowed, planOf, usesModels } from "../src/lib/host-rows.js";

/** @param {string} id @param {string} name @param {unknown} payload @returns {Record<string, unknown>} */
const request = (id, name, payload) => ({ kind: "request", id, name, payload });

/** @param {string} action @param {string} model @returns {Record<string, unknown>} */
const command = (action, model) => request("r1", "model", { action, model, payload: {} });

describe("the rows an app in a frame may see", () => {
  it("serves a model its capabilities name", () => {
    assert.deepEqual(capsOf("photo"), { read: "photos:read", write: "photos:write" });
    assert.equal(capsOf("contact"), null);
    assert.equal(usesModels(["photos:read"]), true);
    assert.equal(usesModels(["photos:write"]), true);
    assert.equal(usesModels(["notifications"]), false);
    assert.deepEqual(Object.keys(MODEL_CAPS), ["photo"]);
  });

  it("allows a read the app may make, and opens the shell's stores without naming a model", () => {
    assert.deepEqual(planOf(command("MODEL:QUERY", "photo")), {
      action: "forward",
      name: "model",
      payload: { action: "MODEL:QUERY", model: "photo", payload: {} },
      model: "photo",
      capability: "photos:read",
    });
    assert.deepEqual(planOf(command("MODEL:ADD", "photo")), {
      action: "forward",
      name: "model",
      payload: { action: "MODEL:ADD", model: "photo", payload: {} },
      model: "photo",
      capability: "photos:write",
    });
    assert.deepEqual(planOf(request("r1", "open", { memoryOnly: false })), { action: "open" });
    assert.deepEqual(planOf(request("r1", "store.close", {})), { action: "close" });
  });

  it("gives no related rows: a query asking for includes is refused", () => {
    const asking = request("r1", "model", { action: "MODEL:QUERY", model: "photo", payload: { options: { includes: ["album"] } } });
    assert.deepEqual(planOf(asking), { error: "carlOS gives an app no related rows (includes)" });
    const none = request("r1", "model", { action: "MODEL:QUERY", model: "photo", payload: { options: { includes: [] } } });
    const plan = planOf(none);
    assert.equal("action" in plan ? plan.action : null, "forward");
  });

  it("refuses a write without the write capability", () => {
    const plan = planOf(command("MODEL:EDIT", "photo"));
    assert.equal(capabilityRefusal(plan, ["photos:read"]), "the app has not been given photos:write");
    assert.equal(capabilityRefusal(plan, ["photos:read", "photos:write"]), null);
  });

  it("refuses a model that is not in the table, and a call it does not answer", () => {
    assert.deepEqual(planOf(command("MODEL:QUERY", "contact")), { error: "carlOS does not give an app the contact rows" });
    assert.deepEqual(planOf(command("MODEL:EXPLODE", "photo")), { error: "the store channel does not answer MODEL:EXPLODE" });
    assert.deepEqual(planOf(request("r1", "store.drop", {})), { error: "the store channel does not answer store.drop" });
    assert.deepEqual(planOf({ kind: "event", event: "modelChanged" }), { error: "the store channel answers requests only" });
  });

  it("relays a model's changes only to an app that may read it", () => {
    assert.equal(eventAllowed("photo", ["photos:read"]), true);
    assert.equal(eventAllowed("photo", ["photos:write"]), false);
    assert.equal(eventAllowed("photo", []), false);
    assert.equal(eventAllowed("contact", ["contacts:read"]), false);
  });
});
