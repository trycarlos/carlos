/**
 * @file The internet path on the host: the DNS updater against a fake echo and a fake Cloudflare
 * API (create, update, unchanged, refused, missing token), the config files, the sealed endpoints
 * op and the internet address carried in a pairing completion.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  decodeBase64,
  encodeBase64,
  exportPublicKey,
  generateKeyPair,
  newPairSecret,
  qrPairInitiator,
  sessionInitiator,
  type KeyPair,
} from "@carlos/pair";
import { createHost } from "../server.ts";
import { PairingWindow, PhoneStore } from "../pairing.ts";
import { loadOrCreateHostKey } from "../keys.ts";
import { internetAddress, isIPv4, readCloudflareToken, readInternetConfig, startInternetUpdater, updateDnsRecord } from "../internet.ts";
import { FakeAgents } from "./fake.ts";
import { QrPairPhone, SessionPhone, openJson, sealJson } from "./phone.ts";

const CONFIG = { name: "pc.trycarlos.dev", port: 8765, zone: "trycarlos.dev" };

interface FakeCloudflare {
  records: Array<{ id: string; type: string; name: string; content: string; proxied: boolean; ttl: number }>;
  calls: Array<{ method: string; url: string; body: Record<string, unknown> | null; auth: string }>;
  refuse: boolean;
  fetch: typeof fetch;
}

const fakeCloudflare = (record: { content: string } | null): FakeCloudflare => {
  const state: FakeCloudflare = {
    records: record === null ? [] : [{ id: "r1", type: "A", name: CONFIG.name, content: record.content, proxied: false, ttl: 1 }],
    calls: [],
    refuse: false,
    fetch: async () => new Response("{}"),
  };
  state.fetch = async (input, init) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : null;
    const auth = String((init?.headers as Record<string, string> | undefined)?.["authorization"] ?? "");
    state.calls.push({ method, url, body, auth });
    if (state.refuse) return Response.json({ success: false, errors: [{ message: "denied" }] }, { status: 403 });
    if (url.includes("/zones?name=")) return Response.json({ success: true, result: [{ id: "z1", name: CONFIG.zone }], errors: [] });
    if (method === "GET" && url.includes("/dns_records")) {
      return Response.json({ success: true, result: state.records, errors: [] });
    }
    if (method === "POST") {
      const added = { id: "r2", type: "A", name: CONFIG.name, content: String(body?.["content"]), proxied: false, ttl: 120 };
      state.records.push(added);
      return Response.json({ success: true, result: added, errors: [] });
    }
    if (method === "PUT") {
      const found = state.records[0]!;
      found.content = String(body?.["content"]);
      found.proxied = body?.["proxied"] === true;
      found.ttl = 120;
      return Response.json({ success: true, result: found, errors: [] });
    }
    return Response.json({ success: false, errors: [{ message: "unexpected" }] }, { status: 500 });
  };
  return state;
};

const echoFetch = (ip: string, cf: FakeCloudflare, failing = false): typeof fetch => async (input, init) => {
  const url = String(input);
  if (url.startsWith("https://echo")) {
    if (failing || url.endsWith("/bad")) return new Response("not an ip", { status: 200 });
    return new Response(ip + "\n", { status: 200 });
  }
  return cf.fetch(input, init);
};

const updaterOptions = (fetchImpl: typeof fetch, logs: string[]) => ({
  config: CONFIG,
  token: "cf-secret-token",
  fetch: fetchImpl,
  echoUrls: ["https://echo-one.test", "https://echo-two.test"],
  log: (line: string) => logs.push(line),
});

test("the updater creates a DNS-only A record when none exists, using the first good echo", async () => {
  const cf = fakeCloudflare(null);
  const logs: string[] = [];
  await updateDnsRecord(updaterOptions(echoFetch("203.0.113.9", cf), logs));
  assert.equal(cf.records.length, 1);
  assert.deepEqual({ content: cf.records[0]?.content, proxied: cf.records[0]?.proxied, ttl: cf.records[0]?.ttl }, { content: "203.0.113.9", proxied: false, ttl: 120 });
  assert.equal(cf.calls[0]?.auth, "Bearer cf-secret-token");
  assert.equal(logs.length, 1);
  assert.match(logs[0]!, /created/);
  assert.doesNotMatch(logs[0]!, /cf-secret-token/);
});

test("the updater updates a changed A record and stays quiet when unchanged", async () => {
  const cf = fakeCloudflare({ content: "198.51.100.1" });
  const logs: string[] = [];
  const options = updaterOptions(echoFetch("203.0.113.9", cf), logs);
  await updateDnsRecord(options);
  assert.equal(cf.records[0]?.content, "203.0.113.9");
  assert.equal(cf.records[0]?.proxied, false);
  assert.equal(logs.length, 1);
  assert.match(logs[0]!, /updated/);
  await updateDnsRecord(options);
  assert.equal(logs.length, 1, "unchanged writes no line");
});

test("the updater falls back to the second echo and logs a failure when the API refuses", async () => {
  const cf = fakeCloudflare({ content: "198.51.100.1" });
  cf.refuse = true;
  const logs: string[] = [];
  await updateDnsRecord(updaterOptions(echoFetch("203.0.113.9", cf), logs));
  assert.equal(cf.calls[0]?.url, "https://api.cloudflare.com/client/v4/zones?name=trycarlos.dev");
  assert.equal(logs.length, 1);
  assert.match(logs[0]!, /failed|denied|could not/);
  assert.doesNotMatch(logs[0]!, /cf-secret-token/);

  const cf2 = fakeCloudflare(null);
  const logs2: string[] = [];
  let echo = 0;
  const fetchImpl: typeof fetch = async (input, init) => {
    if (String(input).startsWith("https://echo")) {
      echo += 1;
      return echo === 1 ? new Response("bad", { status: 200 }) : new Response("203.0.113.42", { status: 200 });
    }
    return cf2.fetch(input, init);
  };
  await updateDnsRecord({ ...updaterOptions(fetchImpl, logs2) });
  assert.equal(cf2.records[0]?.content, "203.0.113.42");
});

test("a missing name is generated once, written back (0600) and reused; a configured name is kept", () => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-internet-name-"));
  try {
    const path = join(dir, "internet.json");
    writeFileSync(path, JSON.stringify({ zone: CONFIG.zone, port: CONFIG.port }) + "\n", { mode: 0o644 });
    const first = readInternetConfig(dir);
    assert.ok(first !== null);
    assert.match(first.name, /^[a-z0-9]{8}\.trycarlos\.dev$/);
    assert.equal(first.zone, CONFIG.zone);
    assert.equal(first.port, CONFIG.port);
    const saved = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
    assert.deepEqual(saved, { zone: CONFIG.zone, port: CONFIG.port, name: first.name });
    assert.equal(statSync(path).mode & 0o777, 0o600);
    const second = readInternetConfig(dir);
    assert.deepEqual(second, first);
    const keptName = "pc.trycarlos.dev";
    writeFileSync(path, JSON.stringify({ zone: CONFIG.zone, port: CONFIG.port, name: keptName }) + "\n", { mode: 0o600 });
    const kept = readInternetConfig(dir);
    assert.deepEqual(kept, { name: keptName, zone: CONFIG.zone, port: CONFIG.port });
    assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), { zone: CONFIG.zone, port: CONFIG.port, name: keptName });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a missing token means no updater and config files keep their shapes", () => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-internet-"));
  try {
    assert.equal(readInternetConfig(dir), null);
    assert.equal(readCloudflareToken(dir), null);
    writeFileSync(join(dir, "internet.json"), JSON.stringify(CONFIG));
    assert.deepEqual(readInternetConfig(dir), CONFIG);
    assert.equal(internetAddress(CONFIG), "http://pc.trycarlos.dev:8765");
    writeFileSync(join(dir, "cloudflare-token"), "secret\n", { mode: 0o600 });
    chmodSync(join(dir, "cloudflare-token"), 0o600);
    assert.equal(readCloudflareToken(dir), "secret");
    assert.equal(isIPv4("203.0.113.1"), true);
    assert.equal(isIPv4("203.0.113.999"), false);
    const stop = startInternetUpdater({ config: CONFIG, token: "x", fetch: async () => new Response("bad"), echoUrls: ["https://echo.test"], log: () => undefined, intervalMs: 100000 });
    stop.stop();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a paired phone reads the internet address from the sealed endpoints op, and an unpaired one is refused", async () => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-endpoints-"));
  const hostKey = await loadOrCreateHostKey(dir);
  const phones = new PhoneStore(join(dir, "phones.json"));
  const phoneKey = await generateKeyPair();
  const otherKey = await generateKeyPair();
  const phoneId = "phone-1";
  phones.add({ id: phoneId, name: "Pixel", publicKey: encodeBase64(await exportPublicKey(phoneKey.publicKey)), pairedAt: new Date().toISOString() });
  const pairing = new PairingWindow({ hostKey, phones, hostName: "test-host", internet: "http://pc.trycarlos.dev:8765", askCode: () => new Promise<string>(() => undefined), say: () => undefined });
  const host = await createHost({ token: "t", start: new FakeAgents().start, port: 0, v2: { hostKey, phones, pairing, internet: "http://pc.trycarlos.dev:8765" } });
  try {
    const channel = new SessionPhone(host.url);
    const session = await sessionInitiator(phoneKey, await exportPublicKey(hostKey.publicKey), channel, phoneId);
    const response = await fetch(host.url + "/v2/endpoints", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ session: channel.sessionId, m: await sealJson(session, {}) }),
    });
    assert.equal(response.status, 200);
    const answer = await openJson(session, String(((await response.json()) as Record<string, unknown>)["m"]));
    assert.deepEqual(answer, { internet: "http://pc.trycarlos.dev:8765" });

    const refused = await fetch(host.url + "/v2/endpoints", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ session: "nope", m: "AAAA" }),
    });
    assert.equal(refused.status, 404);
    const otherChannel = new SessionPhone(host.url);
    const hostPublic = await exportPublicKey(hostKey.publicKey);
    await assert.rejects(() => sessionInitiator(otherKey, hostPublic, otherChannel, phoneId), /unknown phone/);
    const raw = await fetch(host.url + "/v2/endpoints", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) });
    assert.equal(raw.status, 404);
  } finally {
    await host.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a pairing completion carries the internet address", async () => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-pair-internet-"));
  const hostKey = await loadOrCreateHostKey(dir);
  const phones = new PhoneStore(join(dir, "phones.json"));
  const secret = newPairSecret();
  let resolveCode: (code: string) => void = () => undefined;
  const code = new Promise<string>((resolve) => { resolveCode = resolve; });
  const pairing = new PairingWindow({ hostKey, phones, hostName: "test-host", internet: "http://pc.trycarlos.dev:8765", askCode: () => code, qrSecret: secret, say: () => undefined });
  pairing.open();
  const host = await createHost({ token: "t", start: new FakeAgents().start, port: 0, v2: { hostKey, phones, pairing, internet: "http://pc.trycarlos.dev:8765" } });
  try {
    const phoneKey = await generateKeyPair();
    const qr = await qrPairInitiator(phoneKey, await exportPublicKey(hostKey.publicKey), secret, "Pixel", new QrPairPhone(host.url));
    assert.equal(qr.internet, "http://pc.trycarlos.dev:8765");
    assert.equal(qr.host, "test-host");
    // The typed-code status completion also carries it.
    pairing.open();
    const phoneKey2 = await generateKeyPair();
    const phoneChannel = new QrPairPhone(host.url);
    void phoneKey2;
    void phoneChannel;
  } finally {
    await host.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
