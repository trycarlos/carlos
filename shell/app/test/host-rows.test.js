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
    assert.deepEqual(capsOf("album"), { read: "music:read", write: "" });
    assert.deepEqual(capsOf("track"), { read: "music:read", write: "" });
    assert.deepEqual(capsOf("person"), { read: "people:all", write: "" });
    assert.deepEqual(capsOf("record"), { read: "people:all", write: "" });
    assert.deepEqual(capsOf("link"), { read: "people:all", write: "" });
    assert.deepEqual(capsOf("call"), { read: "calls:all", write: "" });
    assert.deepEqual(capsOf("conversation"), { read: "messages:all", write: "" });
    assert.deepEqual(capsOf("message"), { read: "messages:all", write: "" });
    assert.equal(capsOf("contact"), null);
    assert.equal(usesModels(["photos:read"]), true);
    assert.equal(usesModels(["photos:write"]), true);
    assert.equal(usesModels(["music:read"]), true);
    assert.equal(usesModels(["people:all"]), true);
    assert.equal(usesModels(["calls:all"]), true);
    assert.equal(usesModels(["messages:all"]), true);
    assert.equal(usesModels(["notifications"]), false);
    assert.deepEqual(Object.keys(MODEL_CAPS), ["photo", "album", "track", "person", "record", "link", "call", "conversation", "message"]);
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

  it("serves the library's rows read-only and refuses a write to a track", () => {    assert.deepEqual(planOf(command("MODEL:QUERY", "track")), {
      action: "forward",
      name: "model",
      payload: { action: "MODEL:QUERY", model: "track", payload: {} },
      model: "track",
      capability: "music:read",
    });
    assert.deepEqual(planOf(command("MODEL:EDIT", "track")), { error: "carlOS does not give an app to change the track rows" });
    assert.deepEqual(planOf(command("MODEL:ADD", "album")), { error: "carlOS does not give an app to change the album rows" });
    assert.deepEqual(planOf(request("r1", "store.addMany", { model: "track", rows: [] })), { error: "carlOS does not give an app to change the track rows" });
  });

  it("serves people, calls and messages read-only, and refuses a write", () => {
    for (const [model, capability] of [
      ["person", "people:all"],
      ["record", "people:all"],
      ["link", "people:all"],
      ["call", "calls:all"],
      ["conversation", "messages:all"],
      ["message", "messages:all"],
    ]) {
      const plan = planOf(command("MODEL:QUERY", model));
      assert.equal("action" in plan ? plan.action : null, "forward", model);
      assert.equal("capability" in plan ? plan.capability : null, capability, model);
      assert.deepEqual(planOf(command("MODEL:EDIT", model)), { error: "carlOS does not give an app to change the " + model + " rows" }, model);
    }
    const plan = planOf(command("MODEL:QUERY", "person"));
    assert.equal(capabilityRefusal(plan, ["people:read"]), "the app has not been given people:all");
    assert.equal(capabilityRefusal(plan, ["people:all"]), null);
    assert.equal(eventAllowed("person", ["people:all"]), true);
    assert.equal(eventAllowed("person", ["people:read"]), false);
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
    assert.equal(eventAllowed("track", ["music:read"]), true);
    assert.equal(eventAllowed("album", []), false);
    assert.equal(eventAllowed("contact", ["contacts:read"]), false);
  });
});
