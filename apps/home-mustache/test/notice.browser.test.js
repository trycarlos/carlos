import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import home from "../src/controllers/home.js";

describe("a notification line on the home", () => {
  it("opens its app's newest waiting notice rather than its first page", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("Run · 5.24 km");
      const dev = /** @type {{ emit?: (name: string, value: unknown) => void } | undefined} */ (Reflect.get(globalThis, "__dev"));
      dev?.emit?.("home.live", [{ app: "chats", appName: "Chats", label: "Chats", text: "Ana: hello", notice: true }]);
      await page.shows("Ana: hello");
      /** @type {string[]} */
      const called = [];
      const openLine = home.openLine;
      Reflect.set(home, "openLine", (/** @type {string} */ app) => {
        called.push(app);
      });
      try {
        const button = [...document.querySelectorAll(".mh-live-open")].find((element) => element.textContent?.includes("Ana: hello"));
        assert.ok(button instanceof HTMLElement);
        button.click();
        assert.deepEqual(called, ["chats"]);
      } finally {
        Reflect.set(home, "openLine", openLine);
      }
    } finally {
      await page.stop();
    }
  });

  it("asks carlOS's home.live.open for the app", async () => {
    /** @type {Array<[string, unknown[] | undefined]>} */
    const calls = [];
    const previous = Reflect.get(home, "_carlos");
    const carlos = {
      request: (/** @type {string} */ method, /** @type {unknown[] | undefined} */ args) => {
        calls.push([method, args]);
        return Promise.resolve(null);
      },
    };
    Reflect.set(home, "_carlos", carlos);
    try {
      home.openLine("chats");
      assert.deepEqual(calls, [["home.live.open", ["chats"]]]);
    } finally {
      Reflect.set(home, "_carlos", previous);
    }
  });
});
