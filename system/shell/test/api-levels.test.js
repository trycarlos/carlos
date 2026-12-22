import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { apiLevels } from "../src/lib/api-levels.js";
import { API_LEVEL, LEVELS } from "../src/lib/host-api.js";

describe("the API page's data", () => {
  it("lists the served levels newest first, each with its release and summary", () => {
    const data = apiLevels([]);
    assert.equal(data.level, API_LEVEL);
    assert.equal(data.floor, 1);
    assert.deepEqual(data.levels.map((entry) => entry.level), [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
    for (const entry of data.levels) {
      assert.equal(entry.released, LEVELS[entry.level].released);
      assert.equal(entry.summary, LEVELS[entry.level].summary);
    }
    assert.equal(data.levels[1].released, "0.6.12");
    assert.equal(data.levels[1].summary, LEVELS[9].summary);
    assert.equal(data.levels[2].released, "0.6.10");
    assert.equal(data.levels[3].released, "0.6.7");
    assert.equal(data.levels[4].released, "0.6.5");
    assert.equal(data.levels[5].released, "0.6.0");
    assert.equal(data.levels[8].released, "0.4.0");
  });

  it("sorts the apps by level then name and marks one above the served level as not running", () => {
    const data = apiLevels([
      { id: "new", name: "New", api: API_LEVEL + 1 },
      { id: "beta", name: "Beta", api: 2 },
      { id: "alpha", name: "Alpha", api: 2 },
      { id: "old", name: "Old" },
    ]);
    assert.deepEqual(data.apps.map((entry) => entry.id), ["old", "alpha", "beta", "new"]);
    assert.deepEqual(data.apps.find((entry) => entry.id === "old"), { id: "old", name: "Old", level: 1, runs: true });
    assert.equal(data.apps.find((entry) => entry.id === "new")?.runs, false);
    assert.equal(data.apps.find((entry) => entry.id === "alpha")?.runs, true);
  });

  it("has no app rows when nothing is installed", () => {
    assert.deepEqual(apiLevels([]).apps, []);
  });
});
