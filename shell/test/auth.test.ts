import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Auth, authService, validAccountPin, type AuthOptions } from "../src/auth.ts";
import { RunResult } from "../host/run.ts";
import { Args } from "../host/service.ts";

const withPin = (pin: string, options: AuthOptions = {}): Auth =>
  new Auth({ check: (value) => value === pin, ...options });

const withTree = (body: (root: string, auth: Auth) => void): void => {
  const root = mkdtempSync(join(tmpdir(), "carlos-pin-"));
  try {
    body(root, withPin("2468", { requestsDir: join(root, "requests"), pinStateFile: join(root, "pin.json") }));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

describe("auth", () => {
  it("accepts the right PIN and refuses a wrong one", () => {
    const auth = withPin("2468");
    assert.deepEqual(auth.unlock("2468"), { ok: true, wait: 0 });
    assert.deepEqual(auth.unlock("0000"), { ok: false, wait: 0 });
  });

  it("refuses every try for 30 s after five wrong ones, then allows again", () => {
    let time = 1000;
    const auth = withPin("2468", { now: () => time });
    for (let i = 0; i < 4; i += 1) assert.deepEqual(auth.unlock("0000"), { ok: false, wait: 0 });
    assert.deepEqual(auth.unlock("0000"), { ok: false, wait: 30 }, "the fifth wrong try starts the wait");
    time += 10000;
    assert.deepEqual(auth.unlock("2468"), { ok: false, wait: 20 }, "even the right PIN waits");
    time += 20000;
    assert.deepEqual(auth.unlock("2468"), { ok: true, wait: 0 }, "after 30 s it is allowed again");
  });

  it("doubles the wait with each further five wrong tries, until one is right", () => {
    let time = 1000;
    const auth = withPin("2468", { now: () => time });
    for (let i = 0; i < 4; i += 1) auth.unlock("0000");
    assert.deepEqual(auth.unlock("0000"), { ok: false, wait: 30 });
    time += 30000;
    for (let i = 0; i < 4; i += 1) auth.unlock("0000");
    assert.deepEqual(auth.unlock("0000"), { ok: false, wait: 60 }, "the second wait is twice the first");
    time += 60000;
    assert.deepEqual(auth.unlock("2468"), { ok: true, wait: 0 });
    for (let i = 0; i < 4; i += 1) auth.unlock("0000");
    assert.deepEqual(auth.unlock("0000"), { ok: false, wait: 30 }, "a right PIN starts over at 30 s");
  });

  it("forgets the wrong tries when one is right", () => {
    const auth = withPin("2468");
    for (let i = 0; i < 4; i += 1) auth.unlock("0000");
    assert.deepEqual(auth.unlock("2468"), { ok: true, wait: 0 });
    for (let i = 0; i < 4; i += 1) assert.deepEqual(auth.unlock("0000"), { ok: false, wait: 0 });
  });

  it("asks for no PIN when the user has none", () => {
    const auth = new Auth({ check: (pin) => pin === "" });
    assert.equal(auth.pinRequired(), false);
  });

  it("asks for a PIN when the user has a password and the helper is there", () => {
    const auth = new Auth({ check: (pin) => pin === "2468" });
    assert.equal(auth.pinRequired(), true);
  });

  it("asks for no PIN when no helper is installed", () => {
    const auth = new Auth({
      check: () => {
        throw new Error("unix_chkpwd not found");
      },
    });
    assert.equal(auth.pinRequired(), false);
  });

  it("tries /usr/sbin then /sbin, naming the user and ending the PIN with a NUL", () => {
    const calls: { command: string; args: string[]; input: string }[] = [];
    const auth = new Auth({
      user: "alan",
      spawn: (command, args, input) => {
        calls.push({ command, args, input });
        return command === "/usr/sbin/unix_chkpwd" ? new RunResult(-1, "", "", false) : new RunResult(0, "", "", false);
      },
    });
    assert.deepEqual(auth.unlock("2468"), { ok: true, wait: 0 });
    assert.deepEqual(
      calls.map((call) => call.command),
      ["/usr/sbin/unix_chkpwd", "/sbin/unix_chkpwd"],
    );
    assert.deepEqual(calls[1]?.args, ["alan", "nullok"]);
    assert.equal(calls[1]?.input, "2468\0");
  });

  it("asks for no PIN when every helper path is missing", () => {
    const auth = new Auth({ spawn: () => new RunResult(-1, "", "", false) });
    assert.equal(auth.pinRequired(), false);
  });

  it("writes set-pin as two lines, current then next, readable only by its owner", () => {
    withTree((root, auth) => {
      const answer = auth.setAccountPin("2468", "1357");
      assert.equal(answer.state, "working");
      const path = join(root, "requests", "set-pin");
      assert.equal(readFileSync(path, "utf8"), "2468\n1357\n");
      assert.equal(statSync(path).mode & 0o777, 0o600);
      assert.deepEqual(readdirSync(join(root, "requests")), ["set-pin"]);
    });
  });

  it("takes a current PIN that is empty when the account has none, and an empty next to remove", () => {
    withTree((root, _auth) => {
      const open = new Auth({ check: (value) => value === "" || value === "2468", requestsDir: join(root, "requests"), pinStateFile: join(root, "pin.json") });
      open.setAccountPin("", "1357");
      assert.equal(readFileSync(join(root, "requests", "set-pin"), "utf8"), "\n1357\n");
      open.setAccountPin("2468", "");
      assert.equal(readFileSync(join(root, "requests", "set-pin"), "utf8"), "2468\n\n");
    });
  });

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

  it("checks the current PIN first, counting a wrong one as a try", () => {
    withTree((root, auth) => {
      assert.throws(() => auth.setAccountPin("0000", "1357"), /current PIN is wrong/);
      assert.deepEqual(readdirSync(root), [], "no request for a wrong current PIN");
      assert.equal(auth.failures, 1, "the wrong current PIN is a try");
      for (let i = 0; i < 4; i += 1) assert.throws(() => auth.setAccountPin("0000", "1357"));
      assert.equal(auth.failures, 0);
      assert.ok(auth.blockedUntil > 0);
      assert.throws(() => auth.setAccountPin("2468", "1357"), /Try again in 30 seconds/);
      assert.deepEqual(readdirSync(root), [], "even the right current PIN waits");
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

  it("exposes the auth service", async () => {
    const service = authService(withPin("2468"));
    assert.equal(service.name, "auth");
    assert.deepEqual(
      service.methods.map((entry) => entry.name),
      ["pinRequired", "unlock", "pinState", "setAccountPin"],
    );
    const unlocked = await service.methods[1]?.invoke(new Args(["2468"]));
    assert.deepEqual(unlocked, { ok: true, wait: 0 });
  });
});
