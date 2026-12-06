import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import settings from "../src/controllers/settings.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/** @param {boolean} encrypted @returns {Promise<HTMLElement>} */
const show = async (encrypted) => {
  settings.securityInfo.mutate(() => ({
    encrypted,
    unlock: "none",
    recoveryKey: false,
    state: "idle",
    message: "",
  }));
  await opened().settle();
  return opened().find("carlos-settings-security");
};

describe("Settings' Security page", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
    windows.open("settings");
    await opened().find("carlos-app-settings");
    settings.setPage("security");
    await opened().find("carlos-settings-security");
  });

  it("says whether the system is encrypted, without the NixOS-only controls", async () => {
    const off = await show(false);
    assert.match(off.textContent ?? "", /This phone's storage is not encrypted/);
    assert.doesNotMatch(off.textContent ?? "", /Recovery key|Powerwash|TPM/);

    const on = await show(true);
    assert.match(on.textContent ?? "", /This phone's storage is encrypted/);
    assert.match(on.textContent ?? "", /disk passphrase/);
    assert.doesNotMatch(on.textContent ?? "", /Recovery key|Powerwash|TPM/);
  });
});

after(async () => {
  await page?.stop();
});
