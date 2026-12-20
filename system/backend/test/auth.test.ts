import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Auth, authService, validAccountPin } from "../src/auth.ts";

const withTree = (body: (root: string, auth: Auth) => void): void => {
  const root = mkdtempSync(join(tmpdir(), "carlos-pin-"));
  try {
    body(root, new Auth({ identityFd: null, requestsDir: join(root, "requests"), pinStateFile: join(root, "pin.json") }));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

describe("auth", () => {
  it("refuses a PIN that is not empty or 4 to 12 digits, and writes nothing", () => {
    assert.equal(validAccountPin(""), true);
    assert.equal(validAccountPin("1234"), true);
    assert.equal(validAccountPin("123456789012"), true);
    assert.equal(validAccountPin("123"), false);
    assert.equal(validAccountPin("1234567890123"), false);
    assert.equal(validAccountPin("12a4"), false);
    withTree((root, pinAuth) => {
      assert.throws(() => pinAuth.setAccountPin("2468", "12"), /4 to 12 digits/);
      assert.throws(() => pinAuth.setAccountPin("12", "1357"), /4 to 12 digits/);
      assert.deepEqual(readdirSync(root), []);
    });
  });

  it("reads the helper's answer from pin.json and narrows what it does not know", () => {
    withTree((root, auth) => {
      assert.deepEqual(auth.pinState(), { state: "idle", message: "", at: 0 });
      writeFileSync(join(root, "pin.json"), JSON.stringify({ state: "done", message: "PIN changed.", at: 42 }));
      assert.deepEqual(auth.pinState(), { state: "done", message: "PIN changed.", at: 42 });
      writeFileSync(join(root, "pin.json"), JSON.stringify({ state: "odd", message: 7, at: "later" }));
      assert.deepEqual(auth.pinState(), { state: "idle", message: "", at: 0 });
    });
  });

  it("exposes the auth service", () => {
    const service = authService(new Auth({ identityFd: null }));
    assert.equal(service.name, "auth");
    assert.deepEqual(
      service.methods.map((entry) => entry.name),
      ["pinRequired", "unlock", "lock", "pinState", "setAccountPin"],
    );
  });
});
