import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import sheets from "../src/controllers/people-sheets.js";
import person from "../src/models/person.js";
import record from "../src/models/record.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 4000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

describe("the people picker, over the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
  });

  after(async () => {
    await page?.stop();
  });

  it("shows the people and hands back the one picked", async () => {
    const added = await person.add({ name: "Ana Souza" });
    await record.add({ person: added.id, handles: [{ kind: "tel", value: "tel:+552155500142", label: "mobile" }] });
    await until(() => sheets.people.value.some((entry) => entry.id === added.id));

    const picked = sheets.pick({ app: "Files", fields: ["name", "tels"], multiple: false });
    await until(() => sheets.request.value?.kind === "pick");
    const row = await opened().find(`[data-person="${added.id}"]`);
    assert.ok(row instanceof HTMLElement);
    row.click();

    assert.deepEqual(await picked, [{ name: "Ana Souza", tels: ["+552155500142"] }]);
    assert.equal(sheets.request.value, null);
  });
});
