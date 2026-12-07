/**
 * @file carlOS's password store against a temporary state folder: saving and listing, replacing a
 * login, the offer rules, validation, the file's mode and a damaged file that is never overwritten.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Passwords } from "../src/passwords.ts";

const withRoot = (body: (root: string) => void | Promise<void>): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "carlos-passwords-"));
  return Promise.resolve(body(root)).finally(() => rmSync(root, { recursive: true, force: true }));
};

const loginIn = (root: string, now: () => number = () => 1000): Passwords => new Passwords({ dir: root, now });

describe("passwords", () => {
  it("saves a login and lists it without its password", async () => {
    await withRoot((root) => {
      const store = loginIn(root);
      const saved = store.saveLogin("https://github.com", "ana@example.com", "secret one");
      assert.equal(saved.origin, "https://github.com");
      assert.equal(saved.username, "ana@example.com");
      assert.equal(saved.created, 1000);
      assert.equal(saved.used, 0);
      assert.equal("password" in saved, false);
      assert.deepEqual(store.logins(""), [saved]);
      assert.equal(store.loginPassword(saved.id), "secret one");
    });
  });

  it("replaces the password of the same origin and username and keeps the id", async () => {
    await withRoot((root) => {
      const store = loginIn(root);
      const first = store.saveLogin("https://github.com", "ana", "old");
      const again = store.saveLogin("https://github.com", "ana", "new");
      assert.equal(again.id, first.id);
      assert.equal(again.created, first.created);
      assert.equal(store.logins("").length, 1);
      assert.equal(store.loginPassword(first.id), "new");
    });
  });

  it("sorts every login by origin then username and filters by origin", async () => {
    await withRoot((root) => {
      const store = loginIn(root);
      store.saveLogin("https://github.com", "zoe", "one");
      store.saveLogin("https://a.example", "bob", "two");
      store.saveLogin("https://github.com", "ana", "three");
      assert.deepEqual(
        store.logins("").map((login) => login.origin + " " + login.username),
        ["https://a.example bob", "https://github.com ana", "https://github.com zoe"],
      );
      assert.deepEqual(store.logins("https://github.com").map((login) => login.username), ["ana", "zoe"]);
      assert.deepEqual(store.logins("https://127.0.0.1"), []);
    });
  });

  it("marks a login used when its password is asked for", async () => {
    await withRoot((root) => {
      let clock = 1000;
      const store = new Passwords({ dir: root, now: () => clock });
      const saved = store.saveLogin("https://github.com", "ana", "secret");
      clock = 2500;
      assert.equal(store.loginPassword(saved.id), "secret");
      assert.equal(store.logins("")[0]?.used, 2500);
      assert.equal(store.loginPassword("missing"), null);
    });
  });

  it("removes a login once and answers false the second time", async () => {
    await withRoot((root) => {
      const store = loginIn(root);
      const saved = store.saveLogin("https://github.com", "ana", "secret");
      assert.equal(store.removeLogin(saved.id), true);
      assert.deepEqual(store.logins(""), []);
      assert.equal(store.removeLogin(saved.id), false);
    });
  });

  it("adds and takes back an origin on the never-save list", async () => {
    await withRoot((root) => {
      const store = loginIn(root);
      assert.deepEqual(store.setNeverSaveLogin("https://github.com", true), ["https://github.com"]);
      assert.deepEqual(store.setNeverSaveLogin("https://github.com", true), ["https://github.com"]);
      assert.deepEqual(store.setNeverSaveLogin("https://EXAMPLE.com", true), ["https://github.com", "https://example.com"]);
      assert.deepEqual(store.neverSaveLogins(), ["https://github.com", "https://example.com"]);
      assert.deepEqual(store.setNeverSaveLogin("https://github.com", false), ["https://example.com"]);
    });
  });

  it("answers offerLogin for each case", async () => {
    await withRoot((root) => {
      const store = loginIn(root);
      const saved = store.saveLogin("https://github.com", "ana", "secret");

      assert.deepEqual(store.offerLogin("https://github.com", "ana", "secret"), { ask: "none" });
      assert.deepEqual(store.offerLogin("https://github.com", "ana", "other"), { ask: "update", id: saved.id });
      assert.deepEqual(store.offerLogin("https://github.com", "new", "fresh"), { ask: "save" });

      store.setNeverSaveLogin("https://never.example", true);
      assert.deepEqual(store.offerLogin("https://never.example", "anyone", "fresh"), { ask: "none" });

      const unnamed = store.saveLogin("https://generated.example", "", "made-up");
      assert.deepEqual(store.offerLogin("https://generated.example", "ana", "made-up"), { ask: "none" });
      assert.deepEqual(store.logins("https://generated.example"), [{ ...unnamed, username: "ana" }]);
    });
  });

  it("refuses an origin that is not a site origin, a username over 256, a password outside 1 to 512 and NUL", async () => {
    await withRoot((root) => {
      const store = loginIn(root);
      const bad = (origin: string, username: string, password: string): void => {
        assert.throws(() => store.saveLogin(origin, username, password));
      };
      bad("https://github.com/", "ana", "secret");
      bad("https://github.com/path", "ana", "secret");
      bad("http://example.com", "ana", "secret");
      bad("ftp://github.com", "ana", "secret");
      bad("https://github.com:0", "ana", "secret");
      bad("https://github.com:65536", "ana", "secret");
      bad("https://github.com\u0000", "ana", "secret");
      bad("https://github.com", "a".repeat(257), "secret");
      bad("https://github.com", "ana", "");
      bad("https://github.com", "ana", "a".repeat(513));
      bad("https://github.com", "an\u0000a", "secret");
      bad("https://github.com", "ana", "sec\u0000ret");
      assert.throws(() => store.setNeverSaveLogin("https://github.com/path", true));
      assert.throws(() => store.loginPassword(3 as unknown as string), /id must be a string/);
      assert.throws(() => store.removeLogin(3 as unknown as string), /id must be a string/);
    });
  });

  it("writes the file with mode 0600", async () => {
    await withRoot((root) => {
      const store = loginIn(root);
      store.saveLogin("https://github.com", "ana", "secret");
      assert.equal(statSync(join(root, "passwords.json")).mode & 0o777, 0o600);
    });
  });

  it("never overwrites a damaged file, and reads answer empty", async () => {
    await withRoot((root) => {
      const file = join(root, "passwords.json");
      const damaged = "{ this is not the password file";
      writeFileSync(file, damaged, { mode: 0o600 });
      const store = loginIn(root);
      assert.deepEqual(store.logins(""), []);
      assert.equal(store.loginPassword("anything"), null);
      assert.deepEqual(store.neverSaveLogins(), []);
      assert.throws(() => store.saveLogin("https://github.com", "ana", "secret"), /the password file is damaged/);
      assert.throws(() => store.removeLogin("anything"), /the password file is damaged/);
      assert.throws(() => store.offerLogin("https://github.com", "ana", "secret"), /the password file is damaged/);
      assert.throws(() => store.setNeverSaveLogin("https://github.com", true), /the password file is damaged/);
      assert.equal(readFileSync(file, "utf8"), damaged);
    });
  });
});
