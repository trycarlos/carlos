import assert from "node:assert/strict";
import test from "node:test";
import {
  HOME_RECENT_MS,
  chooseRoute,
  endpointsOf,
  internetOrigins,
  isConnectFailure,
  localLinkUp,
  originOf,
  publicRoutes,
  registerEndpoints,
  resetRoutes,
  routeFetchFor,
} from "../src/lib/host-routes.js";

/** @param {Partial<import("../src/lib/carlos-keys.js").PairingRecord>} [patch] */
const pairing = (patch = {}) => ({
  id: "c-test",
  url: "http://192.168.15.57:8765",
  hostKey: "aG9zdA==",
  hostName: "Studio",
  phoneId: "phone-1",
  pairedAt: "2026-12-20T10:00:00.000Z",
  endpoints: {
    home: "http://192.168.15.57:8765",
    internet: "https://pc.trycarlos.dev:8766",
    lastHomeMs: 0,
    lastInternetMs: 0,
  },
  ...patch,
});

const response = (text = "{}", status = 200) => new Response(text, { status, headers: { "content-type": "application/json" } });

test("an old pairing record migrates to home and empty internet endpoints", () => {
  const legacy = { url: "http://192.168.1.2:8765" };
  assert.deepEqual(endpointsOf(legacy), { home: "http://192.168.1.2:8765", internet: "", lastHomeMs: 0, lastInternetMs: 0 });
  assert.deepEqual(publicRoutes(pairing({ endpoints: { home: "http://h:1", internet: "https://i:2", lastHomeMs: 10, lastInternetMs: 20 } })), {
    home: "http://h:1",
    internet: "https://i:2",
    last: "internet",
    lastMs: 20,
  });
});

test("the chooser prefers recent home and probes home with a 1 s bound when it is not recent", async () => {
  const now = 10 * HOME_RECENT_MS;
  const endpoints = { home: "http://192.168.1.2:8765", internet: "https://pc.example:8766", lastHomeMs: now - 1000, lastInternetMs: 0 };
  assert.equal(await chooseRoute(endpoints, { now, probe: async () => false }), "home");

  let probes = 0;
  const old = { ...endpoints, lastHomeMs: 0 };
  assert.equal(await chooseRoute(old, { now, probe: async () => { probes += 1; return false; } }), "internet");
  assert.equal(probes, 1);
  assert.equal(await chooseRoute(old, { now, force: true, probe: async () => true }), "home");
  assert.equal(await chooseRoute({ ...old, internet: "" }, { now, probe: async () => false }), "home");
});

test("a request fails over only on a connect failure, never after bytes may have reached the host", async () => {
  resetRoutes();
  const record = pairing({
    endpoints: { home: "http://192.168.15.57:8765", internet: "https://pc.trycarlos.dev:8766", lastHomeMs: 100, lastInternetMs: 0 },
  });
  /** @type {string[]} */
  const calls = [];
  /** @type {Array<{ id: string, patch: Record<string, unknown> }>} */
  const patches = [];
  const fetchRoute = routeFetchFor(record, async (input) => {
    calls.push(String(input));
    if (String(input).startsWith("http://192.168.15.57")) throw new Error("connect ECONNREFUSED 192.168.15.57:8765");
    return response('{"ok":true}');
  }, { now: () => 200, persist: async (id, patch) => { patches.push({ id, patch }); } });
  const answer = await fetchRoute("http://192.168.15.57:8765/v2/sessions", { method: "POST", body: "{}" });
  assert.equal(answer.status, 200);
  assert.deepEqual(calls, ["http://192.168.15.57:8765/v2/sessions", "https://pc.trycarlos.dev:8766/v2/sessions"]);
  assert.deepEqual(patches.at(-1), { id: "c-test", patch: { lastInternetMs: 200 } });

  resetRoutes();
  /** @type {string[]} */
  const calls2 = [];
  const noResend = routeFetchFor(pairing({
    endpoints: { home: "http://192.168.15.57:8765", internet: "https://pc.trycarlos.dev:8766", lastHomeMs: 100, lastInternetMs: 0 },
  }), async (input) => {
    calls2.push(String(input));
    throw new Error("socket hang up after the request was sent");
  }, { now: () => 200, persist: async () => undefined });
  await assert.rejects(() => noResend("http://192.168.15.57:8765/v2/sessions", { method: "POST", body: "{}" }), /socket hang up/);
  assert.equal(calls2.length, 1, "a failure after bytes may have reached the host is not resent on the other route");
  assert.equal(isConnectFailure(new Error("connect ECONNREFUSED")), true);
  assert.equal(isConnectFailure(new Error("socket hang up")), false);
});

test("a request on a recent home success stays home, and learned internet origins are http or https", async () => {
  resetRoutes();
  let now = 1_000_000;
  const record = pairing({
    endpoints: { home: "http://192.168.15.57:8765", internet: "https://pc.trycarlos.dev:8766", lastHomeMs: now, lastInternetMs: 0 },
  });
  /** @type {string[]} */
  const calls = [];
  const fetchRoute = routeFetchFor(record, async (input) => {
    calls.push(String(input));
    return response();
  }, { now: () => now, persist: async () => undefined });
  await fetchRoute("http://192.168.15.57:8765/v2/tasks", { method: "POST", body: "{}" });
  assert.deepEqual(calls, ["http://192.168.15.57:8765/v2/tasks"]);
  assert.deepEqual(internetOrigins([
    pairing(),
    pairing({ id: "c2", endpoints: { home: "http://h", internet: "ftp://no.example:21", lastHomeMs: 0, lastInternetMs: 0 } }),
  ]), ["https://pc.trycarlos.dev:8766"]);
  assert.equal(originOf("http://localhost:3000/x"), "http://localhost:3000");
  assert.equal(originOf("ftp://x"), "");
});

/** @param {() => boolean} done @returns {Promise<void>} */
const settle = async (done) => {
  for (let i = 0; i < 200; i += 1) {
    if (done()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error("the route did not settle in time");
};

const internet = "http://k7q2xh9m.trycarlos.dev:8766";

test("a pairing with no internet learns it on the first home success, whatever the hour", async () => {
  resetRoutes();
  const record = pairing({
    endpoints: { home: "http://192.168.15.57:8765", internet: "", lastHomeMs: 0, lastInternetMs: 0 },
  });
  /** @type {Array<{ id: string, patch: Record<string, unknown> }>} */
  const patches = [];
  /** @type {import("../src/lib/carlos-keys.js").PairingRecord[]} */
  const registered = [];
  /** @type {string[]} */
  const logs = [];
  let learns = 0;
  const fetchRoute = routeFetchFor(record, async (input) => {
    assert.equal(String(input), "http://192.168.15.57:8765/v2/sessions");
    return response();
  }, {
    now: () => 1000,
    learn: async () => {
      learns += 1;
      return internet;
    },
    persist: async (id, patch) => {
      patches.push({ id, patch });
    },
    register: async (saved) => {
      registered.push(saved);
    },
    log: (text) => logs.push(text),
  });
  await fetchRoute("http://192.168.15.57:8765/v2/sessions", { method: "POST", body: "{}" });
  await settle(() => patches.some((entry) => "internet" in entry.patch));
  assert.equal(learns, 1);
  assert.deepEqual(patches.find((entry) => "internet" in entry.patch), { id: "c-test", patch: { internet } });
  assert.equal(registered.length, 1);
  assert.equal(registered[0]?.endpoints?.internet, internet);
  assert.deepEqual(logs, []);
});

test("a failed learn retries on the next home success and logs only once", async () => {
  resetRoutes();
  const record = pairing({
    endpoints: { home: "http://192.168.15.57:8765", internet: "", lastHomeMs: 0, lastInternetMs: 0 },
  });
  /** @type {Array<{ id: string, patch: Record<string, unknown> }>} */
  const patches = [];
  /** @type {string[]} */
  const logs = [];
  let learns = 0;
  let fail = true;
  const fetchRoute = routeFetchFor(record, async () => response(), {
    now: () => 1000,
    learn: async () => {
      learns += 1;
      if (fail) throw new Error("the endpoints op failed");
      return internet;
    },
    persist: async (id, patch) => {
      patches.push({ id, patch });
    },
    register: async () => undefined,
    log: (text) => logs.push(text),
  });
  await fetchRoute("http://192.168.15.57:8765/v2/sessions", { method: "POST", body: "{}" });
  await settle(() => learns === 1 && logs.length === 1);
  await fetchRoute("http://192.168.15.57:8765/v2/sessions", { method: "POST", body: "{}" });
  await settle(() => learns === 2);
  assert.equal(logs.length, 1, "the same failure is logged once, not on every retry");
  fail = false;
  await fetchRoute("http://192.168.15.57:8765/v2/sessions", { method: "POST", body: "{}" });
  await settle(() => patches.some((entry) => "internet" in entry.patch));
  assert.equal(learns, 3, "retry happened on the very next success, not after an hour");
  assert.deepEqual(patches.find((entry) => "internet" in entry.patch), { id: "c-test", patch: { internet } });
  assert.equal(logs.length, 1);
});

test("one learn serves every controller routing the same pairing, and they all use the learned address", async () => {
  resetRoutes();
  const record = pairing({
    endpoints: { home: "http://192.168.15.57:8765", internet: "", lastHomeMs: 0, lastInternetMs: 0 },
  });
  let clock = 1000;
  let learns = 0;
  let release = () => {};
  const gate = new Promise((resolve) => {
    release = () => resolve(undefined);
  });
  /** @type {Array<{ id: string, patch: Record<string, unknown> }>} */
  const patches = [];
  /** @type {string[]} */
  const sessionsCalls = [];
  /** @type {string[]} */
  const tasksCalls = [];
  const options = {
    now: () => clock,
    learn: async () => {
      learns += 1;
      await gate;
      return internet;
    },
    persist: async (/** @type {string} */ id, /** @type {Record<string, unknown>} */ patch) => {
      patches.push({ id, patch });
    },
    register: async () => undefined,
  };
  const sessions = routeFetchFor(record, async (input) => {
    sessionsCalls.push(String(input));
    if (String(input).startsWith(internet)) return response();
    if (String(input).includes("/v2/pair/status")) throw new Error("connect ECONNREFUSED");
    return response();
  }, options);
  const tasks = routeFetchFor(record, async (input) => {
    tasksCalls.push(String(input));
    if (String(input).startsWith(internet)) return response();
    if (String(input).includes("/v2/pair/status")) throw new Error("connect ECONNREFUSED");
    return response();
  }, options);
  await Promise.all([
    sessions("http://192.168.15.57:8765/v2/sessions", { method: "POST", body: "{}" }),
    tasks("http://192.168.15.57:8765/v2/tasks", { method: "POST", body: "{}" }),
  ]);
  await settle(() => learns === 1);
  assert.equal(learns, 1, "two controllers asking together share one endpoints query");
  release();
  await settle(() => patches.some((entry) => "internet" in entry.patch));
  assert.equal(learns, 1);

  clock += HOME_RECENT_MS + 1;
  await tasks("http://192.168.15.57:8765/v2/tasks", { method: "POST", body: "{}" });
  assert.ok(tasksCalls.includes(`${internet}/v2/tasks`), "the other controller routes through the learned internet address");
  assert.equal(learns, 1, "the known internet address is not learned again within the hour");
  await sessions("http://192.168.15.57:8765/v2/sessions", { method: "POST", body: "{}" });
  assert.ok(sessionsCalls.includes(`${internet}/v2/sessions`));
});

test("registering one computer's internet origin keeps the others the backend already allows", async () => {
  resetRoutes();
  /** @type {string[][]} */
  const sent = [];
  const send = async (/** @type {string[]} */ origins) => {
    sent.push([...origins].sort());
  };
  const pc = pairing({ id: "c-pc", endpoints: { home: "http://192.168.15.57:8765", internet: "http://pc.trycarlos.dev:8765", lastHomeMs: 0, lastInternetMs: 0 } });
  const mac = pairing({ id: "c-mac", url: "http://192.168.15.51:8765", endpoints: { home: "http://192.168.15.51:8765", internet: "http://mac.trycarlos.dev:8766", lastHomeMs: 0, lastInternetMs: 0 } });
  await registerEndpoints([pc], send);
  await registerEndpoints([mac], send);
  await registerEndpoints([pc], send);
  assert.deepEqual(sent[sent.length - 1], ["http://mac.trycarlos.dev:8766", "http://pc.trycarlos.dev:8765"]);
  resetRoutes();
});

test("off any local link the internet address is used at once, and a hanging home probe gives up", async () => {
  const endpoints = { home: "http://192.168.15.57:8765", internet: "http://pc.trycarlos.dev:8765", lastHomeMs: Date.now(), lastInternetMs: 0 };
  let probed = 0;
  const route = await chooseRoute(endpoints, { now: Date.now(), onWifi: false, probe: async () => { probed++; return true; } });
  assert.equal(route, "internet");
  assert.equal(probed, 0);
  assert.equal(localLinkUp({ interfaces: [{ kind: "wwan", state: "routable" }] }), false);
  assert.equal(localLinkUp({ interfaces: [{ kind: "wireless", state: "routable" }] }), true);
  assert.equal(localLinkUp({ interfaces: [{ kind: "wired", state: "up" }] }), true);
  assert.equal(localLinkUp(null), undefined);

  resetRoutes();
  /** @type {string[]} */
  const asked = [];
  const hangingHome = async (/** @type {any} */ input) => {
    const url = typeof input === "string" ? input : input.url;
    asked.push(url);
    if (url.startsWith("http://192.168.15.57")) return new Promise(() => {});
    return new Response("{}", { status: 200 });
  };
  const old = { home: "http://192.168.15.57:8765", internet: "http://pc.trycarlos.dev:8765", lastHomeMs: 0, lastInternetMs: 0 };
  const started = Date.now();
  const fetchRoute = routeFetchFor(pairing({ endpoints: old }), hangingHome, { persist: async () => {}, register: async () => {} });
  const answer = await fetchRoute("http://192.168.15.57:8765/v2/sessions", { method: "POST", body: "{}" });
  assert.equal(answer.status, 200);
  assert.ok(Date.now() - started < 4000, "the probe gave up on its own timer");
  assert.ok(asked.some((u) => u.startsWith("http://pc.trycarlos.dev:8765/v2/sessions")));
  resetRoutes();
});
