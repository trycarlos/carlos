import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Auth, authService } from "../src/auth.ts";

describe("auth", () => {
  it("exposes the auth service", () => {
    const service = authService(new Auth({ identityFd: null }));
    assert.equal(service.name, "auth");
    assert.deepEqual(
      service.methods.map((entry) => entry.name),
      ["secretKind", "secretRules", "unlock", "lock", "changeSecret", "pending", "request", "approve", "deny"],
    );
  });
});
