import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_CACHED_ROWS,
  MAX_CACHED_SESSIONS,
  cachedComputerCovers,
  cachedComputerLinks,
  cachedComputerSessionRows,
  cachedComputerSessions,
  cachedComputerTasks,
  forgetPairing,
  forgetPairingRecord,
  pairedComputer,
  pairedComputers,
  pairingIdOf,
  phoneKey,
  saveComputerCovers,
  saveComputerLinks,
  saveComputerSessionRows,
  saveComputerSessions,
  saveComputerTasks,
  savePairing,
  savePairingRecord,
  touchComputer,
  updatePairingEndpoints,
} from "../src/lib/carlos-keys.js";

const memory = () => {
  const rows = new Map();
  return {
    rows,
    /** @param {string} name */
    async get(name) {
      return rows.get(name);
    },
    /** @param {string} name @param {unknown} value */
    async set(name, value) {
      rows.set(name, value);
    },
    /** @param {string} name */
    async remove(name) {
      rows.delete(name);
    },
  };
};

/** @param {string} hostKey @param {string} hostName @param {string} [url] @returns {import("../src/lib/carlos-keys.js").PairingRecord} */
const makePairing = (hostKey, hostName, url = "http://192.168.1.20:8765") => ({
  id: "",
  url,
  hostKey,
  hostName,
  phoneId: "phone-1",
  pairedAt: "2026-12-10T12:00:00.000Z",
});

test("the phone's key is made once and kept", async () => {
  const storage = memory();
  const first = await phoneKey(storage);
  const second = await phoneKey(storage);
  assert.equal(first, second, "the same key pair comes back");
  assert.equal(storage.rows.get("phoneKey"), first);
  assert.equal(first.privateKey.extractable, false, "the private key cannot be exported");
});

test("a pairing is saved with a stable id, read back and forgotten", async () => {
  const storage = memory();
  assert.equal(await pairedComputer(storage), null);

  const record = {
    url: "http://192.168.15.57:8765",
    hostKey: "aG9zdA==",
    hostName: "Studio",
    phoneId: "phone-1",
    pairedAt: "2026-12-10T12:00:00.000Z",
  };
  const expectedId = await pairingIdOf(record);
  await savePairing(record, storage);
  const saved = await pairedComputer(storage);
  assert.deepEqual(saved, {
    ...record,
    id: expectedId,
    endpoints: { home: record.url, internet: "", lastHomeMs: 0, lastInternetMs: 0 },
  });
  assert.notEqual(saved?.id, record.url);
  assert.notEqual(saved?.id, record.hostKey);
  assert.deepEqual(await pairedComputers(storage), [saved]);

  await forgetPairing(storage);
  assert.equal(await pairedComputer(storage), null);
  assert.deepEqual(await pairedComputers(storage), []);
});

test("the old single pairing record migrates into the list once", async () => {
  const storage = memory();
  const legacy = {
    url: "http://192.168.15.57:8765",
    hostKey: "aG9zdA==",
    hostName: "Studio",
    phoneId: "phone-1",
    pairedAt: "2026-12-10T12:00:00.000Z",
  };
  storage.rows.set("pairing", legacy);
  const list = await pairedComputers(storage);
  assert.equal(list.length, 1);
  assert.equal(list[0]?.url, legacy.url);
  assert.equal(list[0]?.id, await pairingIdOf(legacy));
  assert.equal(storage.rows.has("pairing"), false, "the old record is gone");
  assert.deepEqual(storage.rows.get("pairings"), list);
  assert.deepEqual(await pairedComputer(storage), list[0]);
});

test("several computers are kept apart, replaced by id, and forgotten one at a time", async () => {
  const keys = memory();
  const cache = memory();
  const first = makePairing("aG9zdDE=", "Studio");
  const second = makePairing("aG9zdDI=", "Mac", "http://192.168.1.21:8765");
  const savedFirst = await savePairingRecord(first, keys, cache);
  const savedSecond = await savePairingRecord(second, keys, cache);
  assert.deepEqual((await pairedComputers(keys)).map((pair) => pair.hostName), ["Studio", "Mac"]);
  assert.equal((await pairedComputer(keys))?.hostName, "Studio", "the first stays the active computer");

  const s1 = { pairingId: savedFirst.id, sessions: [], requests: [], limits: [], lastSeenMs: 100, syncedAt: 100 };
  const s2 = { pairingId: savedSecond.id, sessions: [], requests: [], limits: [], lastSeenMs: 200, syncedAt: 200 };
  await saveComputerSessions(s1, cache);
  await saveComputerSessions(s2, cache);
  await saveComputerTasks({ projects: [], tasks: [], syncedAt: 100 }, cache);

  const replacedSecond = await savePairingRecord({ ...second, url: "http://192.168.1.22:8765" }, keys, cache);
  assert.equal(replacedSecond.id, savedSecond.id);
  assert.deepEqual((await pairedComputers(keys)).map((pair) => pair.url), [first.url, "http://192.168.1.22:8765"]);
  assert.deepEqual(await cachedComputerSessions(savedFirst.id, cache), s1, "the other computer's session cache stays");
  assert.equal(await cachedComputerSessions(savedSecond.id, cache), null, "the replaced computer's session cache is cleared");
  assert.ok(await cachedComputerTasks(cache), "pairing another computer leaves the active tasks cache");

  const addedAgain = await savePairingRecord({ ...first, url: "http://192.168.1.23:8765" }, keys, cache);
  assert.equal(addedAgain.id, savedFirst.id);
  assert.equal((await pairedComputers(keys)).length, 2, "an existing computer is replaced, not duplicated");
  assert.equal(await cachedComputerSessions(savedFirst.id, cache), null);

  await forgetPairingRecord(savedSecond.id, keys, cache);
  assert.deepEqual((await pairedComputers(keys)).map((pair) => pair.hostName), ["Studio"]);
  await forgetPairingRecord(savedFirst.id, keys, cache);
  assert.deepEqual(await pairedComputers(keys), []);
  assert.equal(await cachedComputerTasks(cache), null, "forgetting the last computer clears the single-computer caches");
});

test("saving another computer through savePairing does not touch the first computer's session cache", async () => {
  const keys = memory();
  const cache = memory();
  const first = await savePairing(makePairing("aG9zdDE=", "Studio"), keys, cache);
  const cacheValue = { pairingId: first.id, sessions: [], requests: [], limits: [], lastSeenMs: 10, syncedAt: 10 };
  await saveComputerSessions(cacheValue, cache);
  await savePairing(makePairing("aG9zdDI=", "Mac", "http://192.168.1.21:8765"), keys, cache);
  assert.deepEqual(await cachedComputerSessions(first.id, cache), cacheValue);
  assert.equal((await pairedComputers(keys)).length, 2);
});

test("the computer's tasks cache is kept and read back", async () => {
  const storage = memory();
  assert.equal(await cachedComputerTasks(storage), null);
  const value = { projects: [{ id: "p1", name: "Work", open: 0, done: 0 }], tasks: [], syncedAt: 100 };
  await saveComputerTasks(value, storage);
  assert.deepEqual(await cachedComputerTasks(storage), value);
});

test("the computer's links and covers caches are kept and read back", async () => {
  const storage = memory();
  assert.equal(await cachedComputerLinks(storage), null);
  assert.equal(await cachedComputerCovers(storage), null);
  const links = {
    links: [{
      id: "l1",
      url: "https://example.com",
      title: "Example",
      description: "",
      image: "",
      siteName: "",
      hasCover: false,
      fetchedMs: 0,
      notes: [],
      tags: [],
      list: "",
      state: /** @type {const} */ ("unread"),
      source: "",
      createdMs: 0,
      updatedMs: 0,
    }],
    syncedAt: 100,
  };
  const covers = { l1: new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" }) };
  await saveComputerLinks(links, storage);
  await saveComputerCovers(covers, storage);
  assert.deepEqual(await cachedComputerLinks(storage), links);
  assert.deepEqual(await cachedComputerCovers(storage), covers);
});

test("forgetting the computer or pairing another drops its cached tasks, links and covers", async () => {
  const keys = memory();
  const cache = memory();
  const value = { projects: [], tasks: [], syncedAt: 100 };
  const links = { links: [], syncedAt: 100 };
  const covers = { l1: new Blob([new Uint8Array([1])], { type: "image/png" }) };
  const record = { url: "http://192.168.1.20:8765", hostKey: "a2V5", hostName: "laptop", phoneId: "p", pairedAt: "2026-12-17" };
  await saveComputerTasks(value, cache);
  await saveComputerLinks(links, cache);
  await saveComputerCovers(covers, cache);
  await forgetPairing(keys, cache);
  assert.equal(await cachedComputerTasks(cache), null);
  assert.equal(await cachedComputerLinks(cache), null);
  assert.equal(await cachedComputerCovers(cache), null);
  await saveComputerTasks(value, cache);
  await saveComputerLinks(links, cache);
  await saveComputerCovers(covers, cache);
  await savePairing(record, keys, cache);
  assert.equal(await cachedComputerTasks(cache), null);
  assert.equal(await cachedComputerLinks(cache), null);
  assert.equal(await cachedComputerCovers(cache), null);
  assert.equal((await pairedComputer(keys))?.hostName, "laptop");
});

test("a computer's sessions cache is kept by id, touched, and its rows are bounded", async () => {
  const storage = memory();
  assert.equal(await cachedComputerSessions("c1", storage), null);
  const summary = {
    key: "claude-s1",
    live: true,
    pid: 1,
    folder: "/p",
    project: "p",
    projectName: "P",
    agent: "claude",
    harness: "",
    session: "s1",
    device: "",
    state: "working",
    title: "T",
    task: "",
    turns: 1,
    outcome: "",
    assistant: false,
    model: "M",
    costUsd: 0,
    contextUsed: 0,
    contextSize: 0,
    activity: "",
    activitySince: 0,
    lastActivity: "",
    startedMs: 0,
    updatedMs: 0,
    endedMs: 0,
    ended: false,
    approval: "ask",
  };
  const limits = [{ agent: "claude", fiveHour: { usedPercent: 44, resetsAt: 1797868800 }, sevenDay: { usedPercent: 24, resetsAt: 1798228800 }, updatedMs: 5 }];
  const value = { pairingId: "c1", sessions: [summary], requests: [], limits, lastSeenMs: 100, syncedAt: 100 };
  await saveComputerSessions(value, storage);
  assert.deepEqual(await cachedComputerSessions("c1", storage), value);
  assert.deepEqual((await cachedComputerSessions("c1", storage))?.limits, limits);
  await touchComputer("c1", 250, storage);
  assert.equal((await cachedComputerSessions("c1", storage))?.lastSeenMs, 250);
  assert.deepEqual((await cachedComputerSessions("c1", storage))?.sessions, [summary]);

  const rows = Array.from({ length: MAX_CACHED_ROWS + 20 }, (_, index) => ({
    id: "r" + String(index),
    kind: "message",
    at: index,
    role: "agent",
    text: "t",
    done: true,
    call: "",
    name: "",
    category: "",
    summary: "",
    status: "",
    input: null,
    result: null,
    patch: [],
    todos: [],
    steps: [],
    state: "",
    subagent: null,
    children: [],
    request: null,
  }));
  /** @type {Record<string, { revision: number, seq: number, rows: import("@carlos/ai").HostRow[], hasMore: boolean, lastRowId: string, syncedAt: number }>} */
  const all = {};
  for (let i = 0; i < MAX_CACHED_SESSIONS + 3; i += 1)
    all["s" + String(i)] = { revision: 1, seq: 1, rows, hasMore: true, lastRowId: "r", syncedAt: 100 + i };
  await saveComputerSessionRows("c1", all, storage);
  const stored = /** @type {NonNullable<Awaited<ReturnType<typeof cachedComputerSessionRows>>>} */ (await cachedComputerSessionRows("c1", storage));
  assert.equal(Object.keys(stored).length, MAX_CACHED_SESSIONS);
  const kept = Object.values(stored)[0];
  assert.equal(kept?.rows.length, MAX_CACHED_ROWS);
  assert.equal(kept?.rows[0]?.id, "r20");
  assert.ok(stored["s" + String(MAX_CACHED_SESSIONS + 2)], "the most recently synced sessions stay");
});

test("the pairing endpoints migrate from the old record and update without clearing caches", async () => {
  const storage = memory();
  const legacy = {
    url: "http://192.168.15.57:8765",
    hostKey: "aG9zdA==",
    hostName: "Studio",
    phoneId: "phone-1",
    pairedAt: "2026-12-10T12:00:00.000Z",
  };
  const saved = await savePairing(legacy, storage);
  assert.deepEqual(saved.endpoints, {
    home: "http://192.168.15.57:8765",
    internet: "",
    lastHomeMs: 0,
    lastInternetMs: 0,
  });
  const updated = await updatePairingEndpoints(saved.id, { internet: "https://pc.trycarlos.dev:8766", lastInternetMs: 500 }, storage);
  assert.equal(updated?.endpoints?.internet, "https://pc.trycarlos.dev:8766");
  assert.equal(updated?.endpoints?.lastInternetMs, 500);
  assert.equal((await pairedComputer(storage))?.endpoints?.lastInternetMs, 500);
  const pairing = {
    url: "http://192.168.15.57:8765",
    hostKey: "a2V5Mg==",
    hostName: "Mac",
    phoneId: "phone-2",
    pairedAt: "2026-12-11T12:00:00.000Z",
    endpoints: { home: "http://192.168.15.51:8765", internet: "https://mac.trycarlos.dev:8766", lastHomeMs: 7, lastInternetMs: 0 },
  };
  const second = await savePairing(pairing, storage);
  assert.deepEqual(second.endpoints, pairing.endpoints);
});
