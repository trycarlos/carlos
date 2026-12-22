/**
 * @file Encrypted v2 sessions over real HTTP: an unknown phone is refused, a paired phone's turn
 * streams the v1 events inside sealed lines, a result releases the call, and a replayed or tampered
 * body answers 400. Also the address check the home-network mode relies on.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  decodeBase64,
  encodeBase64,
  exportPublicKey,
  generateKeyPair,
  sessionInitiator,
  type KeyPair,
  type Session,
} from "@carlos/pair";
import { createHost, isHomeAddress, isLoopback, type Host } from "../server.ts";
import { PairingWindow, PhoneStore } from "../pairing.ts";
import { loadOrCreateHostKey } from "../keys.ts";
import { FakeAgents } from "./fake.ts";
import { EventLines } from "./lines.ts";
import { SessionPhone, openJson, sealJson } from "./phone.ts";

const PHONE_ID = "phone-1";

const TOOLS = [
  {
    name: "set_brightness",
    description: "Set the screen's brightness.",
    inputSchema: { type: "object", properties: { level: { type: "number", minimum: 0, maximum: 100 } }, required: ["level"] },
  },
];

interface Setup {
  host: Host;
  hostKey: KeyPair;
  phoneKey: KeyPair;
  fake: FakeAgents;
  cleanup: () => Promise<void>;
}

const setup = async (known: boolean): Promise<Setup> => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-ai-host-secure-"));
  const hostKey = await loadOrCreateHostKey(dir);
  const phones = new PhoneStore(join(dir, "phones.json"));
  const phoneKey = await generateKeyPair();
  if (known) {
    phones.add({
      id: PHONE_ID,
      name: "Pixel",
      publicKey: encodeBase64(await exportPublicKey(phoneKey.publicKey)),
      pairedAt: new Date().toISOString(),
    });
  }
  const pairing = new PairingWindow({
    hostKey,
    phones,
    hostName: "test-host",
    askCode: () => new Promise<string>(() => undefined),
    say: () => undefined,
  });
  const fake = new FakeAgents();
  const host = await createHost({
    token: "secure-token",
    start: fake.start,
    port: 0,
    v2: { hostKey, phones, pairing },
  });
  const cleanup = async (): Promise<void> => {
    await host.close();
    rmSync(dir, { recursive: true, force: true });
  };
  return { host, hostKey, phoneKey, fake, cleanup };
};

const post = async (host: Host, path: string, body: unknown): Promise<Response> =>
  fetch(host.url + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const openSession = async (state: Setup): Promise<{ channel: SessionPhone; session: Session }> => {
  const channel = new SessionPhone(state.host.url);
  const hostPublic = await exportPublicKey(state.hostKey.publicKey);
  const session = await sessionInitiator(state.phoneKey, hostPublic, channel, PHONE_ID);
  return { channel, session };
};

const readEvent = async (lines: EventLines, session: Session): Promise<Record<string, unknown> | null> => {
  const line = await lines.next();
  if (line === null) return null;
  return openJson(session, String(line["m"]));
};

test("an unknown phone is refused", async () => {
  const state = await setup(false);
  try {
    const channel = new SessionPhone(state.host.url);
    const hostPublic = await exportPublicKey(state.hostKey.publicKey);
    await assert.rejects(
      () => sessionInitiator(state.phoneKey, hostPublic, channel, PHONE_ID),
      /unknown phone/,
    );
  } finally {
    await state.cleanup();
  }
});

test("a paired phone's turn streams the v1 events sealed, and a result releases the call", async () => {
  const state = await setup(true);
  try {
    const { channel, session } = await openSession(state);
    const turnBody = { agent: "claude", text: "Set the brightness to 40 percent.", tools: TOOLS };
    const response = await post(state.host, "/v2/turn", { session: channel.sessionId, m: await sealJson(session, turnBody) });
    assert.equal(response.status, 200);
    const lines = new EventLines(response);

    const events: Record<string, unknown>[] = [];
    while (true) {
      const event = await readEvent(lines, session);
      if (event === null) break;
      events.push(event);
      if (event["type"] === "call") {
        const answered = await post(state.host, "/v2/result", {
          session: channel.sessionId,
          m: await sealJson(session, { id: event["id"], text: "Brightness is 40%.", isError: false }),
        });
        assert.equal(answered.status, 200);
        const body = (await answered.json()) as Record<string, unknown>;
        assert.deepEqual(await openJson(session, String(body["m"])), { ok: true });
      }
    }

    assert.deepEqual(events.map((event) => event["type"]), ["text", "call", "text", "done"]);
    assert.equal(events[0]?.["text"], "looking ");
    assert.equal(events[1]?.["name"], "set_brightness");
    assert.equal(events[2]?.["text"], " Brightness is 40%.");
    assert.equal(events[3]?.["stop"], "end_turn");
    assert.equal(state.fake.sessions[0]?.calls[0]?.result.text, "Brightness is 40%.");
  } finally {
    await state.cleanup();
  }
});

test("/v2/tools replaces the running session's tools, refuses a replay and an unknown session", async () => {
  const state = await setup(true);
  try {
    const { channel, session } = await openSession(state);
    const first = await post(state.host, "/v2/turn", {
      session: channel.sessionId,
      m: await sealJson(session, { agent: "claude", text: "no-call one", tools: TOOLS }),
    });
    assert.equal(first.status, 200);
    const lines = new EventLines(first);
    while ((await readEvent(lines, session)) !== null) {
      // drain the turn
    }

    const more = [...TOOLS, { name: "vibrate", description: "Vibrate.", inputSchema: { type: "object", properties: {} } }];
    const body = { session: channel.sessionId, m: await sealJson(session, { tools: more }) };
    const updated = await post(state.host, "/v2/tools", body);
    assert.equal(updated.status, 200);
    const answer = (await updated.json()) as Record<string, unknown>;
    assert.deepEqual(await openJson(session, String(answer["m"])), { ok: true });
    assert.equal(state.fake.sessions.length, 1, "the running process took the new list");
    assert.equal(state.fake.sessions[0]?.toolUpdates[0]?.length, 2);

    const replayed = await post(state.host, "/v2/tools", body);
    assert.equal(replayed.status, 400);

    const unknown = await post(state.host, "/v2/tools", { session: "no-such", m: encodeBase64(new Uint8Array(48)) });
    assert.equal(unknown.status, 404);
  } finally {
    await state.cleanup();
  }
});

test("a replayed result body answers 400 and does not deliver twice", async () => {
  const state = await setup(true);
  try {
    const { channel, session } = await openSession(state);
    const turnBody = { agent: "claude", text: "Set the brightness.", tools: TOOLS };
    const response = await post(state.host, "/v2/turn", { session: channel.sessionId, m: await sealJson(session, turnBody) });
    assert.equal(response.status, 200);
    const lines = new EventLines(response);

    assert.equal((await readEvent(lines, session))?.["type"], "text");
    const call = await readEvent(lines, session);
    assert.equal(call?.["type"], "call");

    const body = { session: channel.sessionId, m: await sealJson(session, { id: call?.["id"], text: "Done.", isError: false }) };
    const first = await post(state.host, "/v2/result", body);
    assert.equal(first.status, 200);
    const opened = (await first.json()) as Record<string, unknown>;
    assert.deepEqual(await openJson(session, String(opened["m"])), { ok: true });

    const replayed = await post(state.host, "/v2/result", body);
    assert.equal(replayed.status, 400);

    const rest: Record<string, unknown>[] = [];
    while (true) {
      const event = await readEvent(lines, session);
      if (event === null) break;
      rest.push(event);
    }
    assert.deepEqual(rest.map((event) => event["type"]), ["text", "done"]);
    assert.equal(state.fake.sessions[0]?.calls.length, 1);
    assert.equal(state.fake.sessions[0]?.calls[0]?.result.text, "Done.");
  } finally {
    await state.cleanup();
  }
});

test("a tampered body answers 400", async () => {
  const state = await setup(true);
  try {
    const { channel, session } = await openSession(state);
    const sealed = decodeBase64(await sealJson(session, { id: "no-such-call", text: "x", isError: false }));
    sealed[sealed.length - 1] ^= 0xff;
    const response = await post(state.host, "/v2/result", { session: channel.sessionId, m: encodeBase64(sealed) });
    assert.equal(response.status, 400);
  } finally {
    await state.cleanup();
  }
});

test("the address check accepts only loopback", () => {
  assert.equal(isLoopback("127.0.0.1"), true);
  assert.equal(isLoopback("::1"), true);
  assert.equal(isLoopback("::ffff:127.0.0.1"), true);
  assert.equal(isLoopback("192.168.1.20"), false);
  assert.equal(isLoopback("::ffff:192.168.1.20"), false);
  assert.equal(isLoopback(undefined), false);
});

test("pairing accepts loopback, private and IPv4-mapped home addresses only", () => {
  for (const address of [
    "127.0.0.1",
    "127.1.2.3",
    "::1",
    "10.0.0.1",
    "10.255.255.255",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.20",
    "169.254.1.1",
    "fc00::1",
    "fd12:3456::1",
    "fe80::1",
    "febf::1",
    "fe80::1%eth0",
    "::ffff:127.0.0.1",
    "::ffff:10.1.2.3",
    "::ffff:172.16.0.1",
    "::ffff:192.168.1.20",
    "::ffff:169.254.1.1",
    "::ffff:0a00:0001",
    "::ffff:c0a8:0101",
  ]) {
    assert.equal(isHomeAddress(address), true, address);
  }
  for (const address of [
    undefined,
    "",
    "not-an-address",
    "8.8.8.8",
    "203.0.113.5",
    "11.0.0.1",
    "172.15.255.255",
    "172.32.0.1",
    "192.167.1.1",
    "169.253.1.1",
    "2001:db8::1",
    "fbff::1",
    "fec0::1",
    "::ffff:8.8.8.8",
    "::ffff:172.32.0.1",
    "::ffff:0808:0808",
  ]) {
    assert.equal(isHomeAddress(address), false, String(address));
  }
});
