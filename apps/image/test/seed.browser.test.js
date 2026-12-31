import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { connectImage, currentBackend } from "../src/lib/seams.js";

describe("Image without its demo seed", () => {
  it("starts instead of failing when the seed files are missing", async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response("not found", { status: 404 });
    try {
      await connectImage();
      const backend = currentBackend();
      assert.ok(backend !== null, "Image has a files backend");
      assert.deepEqual(await backend.list("Pictures"), []);
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});
