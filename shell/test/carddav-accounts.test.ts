/**
 * @file CardDAV accounts over People: an account added against the local Nextcloud/Radicale-like
 * server (`carddav.test.ts`), its records linked by number, a second sync that adds nothing, a
 * changed card, a removed card, a wrong password and removing the account with its records.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { defineApp } from "@lightstart/app";
import { openServedStore } from "@lightstart/app/serve";
import { models } from "@carlos/models/index.ts";
import { stores } from "@carlos/models/stores.ts";
import personModel from "@carlos/models/person.ts";
import recordModel from "@carlos/models/record.ts";
import { People } from "../src/people.ts";
import { Passwords } from "../src/passwords.ts";
import { CardDavAccounts } from "../src/carddav-accounts.ts";
import { withServer, type Harness } from "./carddav.test.ts";

const PASSWORD = "s3cret";
const USER = "alice";

const VCARD_ONE_CHANGED = [
  "BEGIN:VCARD",
  "VERSION:3.0",
  "UID:one",
  "FN:Ana Silva Lima",
  "TEL;TYPE=CELL:+55 21 5550-0101",
  "END:VCARD",
  "",
].join("\r\n");

interface Setup {
  harness: Harness;
  people: People;
  accounts: CardDavAccounts;
  passwords: Passwords;
  dir: string;
}

/** A state folder, People over the in-memory models, and a password store, against the fake server. */
const withSetup = async (run: (setup: Setup) => Promise<void>): Promise<void> => {
  await withServer("nextcloud", async (harness) => {
    const root = mkdtempSync(join(tmpdir(), "os-carddav-accounts-"));
    const home = join(root, "home");
    const dir = join(home, ".local/share/carlos");
    mkdirSync(dir, { recursive: true });
    const app = defineApp({ name: "carddav-accounts-test", host: "web", stores });
    const store = await openServedStore({ app, models, memoryOnly: true });
    const people = new People({ dir, home, region: "BR" });
    const passwords = new Passwords({ dir });
    const accounts = new CardDavAccounts({ dir, people, passwords });
    try {
      await people.open();
      await accounts.open();
      await run({ harness, people, accounts, passwords, dir });
    } finally {
      people.close();
      await store.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
};

const sourceOf = (id: string): string => "carddav:" + id;

describe("carddav accounts", () => {
  it("adds an account and links its cards to the person holding the number", async () => {
    await withSetup(async ({ harness, people, accounts }) => {
      const existing = await people.create({
        name: "Ana (phone)",
        handles: [{ kind: "tel", value: "+55 21 5550-0101", label: "mobile" }],
      });
      const { id } = await accounts.add({ name: "Contacts", url: harness.url, username: USER, password: PASSWORD });
      const rows = await recordModel.getAll({ where: { source: sourceOf(id) } });
      assert.equal(rows.length, 2);
      const one = rows.find((row) => String(row["sourceId"]).endsWith("/one.vcf"));
      assert.ok(one !== undefined);
      assert.equal(one?.["name"], "Ana Silva");
      assert.equal(one?.["person"], existing.id, "the card joins the person with the same number");
      const person = await personModel.get(existing.id);
      assert.equal(person?.["name"], "Ana (phone)");
      const listed = accounts.list();
      assert.equal(listed.length, 1);
      assert.equal(listed[0]?.lastError, "");
      assert.equal(JSON.stringify(listed).includes(PASSWORD), false, "the list never carries the password");
    });
  });

  it("adds nothing on a second sync, updates a changed card and drops a removed one", async () => {
    await withSetup(async ({ harness, people, accounts }) => {
      const created = await people.create({
        name: "Ana (phone)",
        handles: [{ kind: "tel", value: "+55 21 5550-0101", label: "mobile" }],
      });
      const { id } = await accounts.add({ name: "Contacts", url: harness.url, username: USER, password: PASSWORD });
      const before = await recordModel.getAll({ where: { source: sourceOf(id) } });
      const one = before.find((row) => String(row["sourceId"]).endsWith("/one.vcf"));
      assert.ok(one !== undefined);

      const again = await accounts.sync(id);
      assert.deepEqual(again, { added: 0, removed: 0 }, "a second sync adds nothing");

      harness.fake.changeCard("Contacts", "one.vcf", VCARD_ONE_CHANGED);
      const changed = await accounts.sync(id);
      assert.equal(changed.added, 0);
      assert.equal(changed.removed, 0);
      const updated = await recordModel.get(String(one?.["id"]));
      assert.equal(updated?.["name"], "Ana Silva Lima");

      harness.fake.deleteCard("Contacts", "two.vcf");
      const dropped = await accounts.sync(id);
      assert.equal(dropped.removed, 1);
      const left = await recordModel.getAll({ where: { source: sourceOf(id) } });
      assert.equal(left.length, 1);
      assert.equal(String(left[0]?.["sourceId"]).endsWith("/one.vcf"), true);
      assert.equal(String(one?.["person"]), created.id);
    });
  });

  it("says plainly when the password is wrong and keeps no account", async () => {
    await withSetup(async ({ harness, accounts }) => {
      await assert.rejects(
        accounts.add({ name: "Contacts", url: harness.url, username: USER, password: "wrong" }),
        /wrong password/,
      );
      assert.deepEqual(accounts.list(), []);
    });
  });

  it("removes an account with its password and every record it brought", async () => {
    await withSetup(async ({ harness, accounts, passwords }) => {
      const { id } = await accounts.add({ name: "Contacts", url: harness.url, username: USER, password: PASSWORD });
      assert.equal(passwords.secret(sourceOf(id)), PASSWORD);
      await accounts.remove(id);
      assert.equal((await recordModel.getAll({ where: { source: sourceOf(id) } })).length, 0);
      assert.deepEqual(accounts.list(), []);
      assert.equal(passwords.secret(sourceOf(id)), null);
    });
  });
});
