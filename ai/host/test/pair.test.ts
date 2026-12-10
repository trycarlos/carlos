/**
 * @file Pairing over real HTTP against the host: the closed window refuses, the right code stores
 * the phone in a temporary config directory, and a wrong or expired one refuses it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  encodeBase64,
  exportPublicKey,
  generateKeyPair,
  pairInitiator,
  type KeyPair,
} from "@carlos/pair";
import { createHost, type Host } from "../server.ts";
import { PairingWindow, PhoneStore } from "../pairing.ts";
import { loadOrCreateHostKey } from "../keys.ts";
import { FakeAgents } from "./fake.ts";
import { PairPhone } from "./phone.ts";

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

interface Setup {
  host: Host;
  phones: PhoneStore;
  hostKey: KeyPair;
  dir: string;
  resolveCode: (code: string) => void;
  cleanup: () => Promise<void>;
}

const setup = async (options?: { open?: boolean; pairingTtlMs?: number; neverCodes?: boolean }): Promise<Setup> => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-ai-host-pair-"));
  const hostKey = await loadOrCreateHostKey(dir);
  const phones = new PhoneStore(join(dir, "phones.json"));
  let resolveCode: (code: string) => void = () => undefined;
  const code = new Promise<string>((resolve) => {
    resolveCode = resolve;
  });
  const pairing = new PairingWindow({
    hostKey,
    phones,
    hostName: "test-host",
    askCode: () => (options?.neverCodes === true ? new Promise<string>(() => undefined) : code),
    pairingTtlMs: options?.pairingTtlMs,
    windowMs: 300_000,
    say: () => undefined,
  });
  if (options?.open !== false) pairing.open();
  const fake = new FakeAgents();
  const host = await createHost({
    token: "pair-token",
    start: fake.start,
    port: 0,
    v2: { hostKey, phones, pairing },
  });
  const cleanup = async (): Promise<void> => {
    await host.close();
    rmSync(dir, { recursive: true, force: true });
  };
  return { host, phones, hostKey, dir, resolveCode, cleanup };
};

const pair = async (host: Host, name: string, phoneKey?: KeyPair): Promise<{ channel: PairPhone; code: string; phoneKey: KeyPair }> => {
  const key = phoneKey ?? (await generateKeyPair());
  const channel = new PairPhone(host.url, name);
  const result = await pairInitiator(key, channel);
  return { channel, code: result.code, phoneKey: key };
};

const status = async (host: Host, pairing: string): Promise<Record<string, unknown>> => {
  const response = await fetch(host.url + "/v2/pair/status", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ pairing }),
  });
  return (await response.json()) as Record<string, unknown>;
};

const waitForState = async (host: Host, pairing: string, wanted: string): Promise<Record<string, unknown>> => {
  for (let i = 0; i < 100; i += 1) {
    const answer = await status(host, pairing);
    if (answer["state"] === wanted) return answer;
    await sleep(10);
  }
  return status(host, pairing);
};

test("the closed window refuses a pairing request with 403", async () => {
  const setupState = await setup({ open: false });
  try {
    const response = await fetch(setupState.host.url + "/v2/pair/1", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ m: encodeBase64(new Uint8Array(32)) }),
    });
    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), { ok: false, message: "not pairing" });
  } finally {
    await setupState.cleanup();
  }
});

test("the right code pairs and stores the phone", async () => {
  const setupState = await setup();
  try {
    const paired = await pair(setupState.host, "Pixel");
    setupState.resolveCode(paired.code);
    const answer = await waitForState(setupState.host, paired.channel.pairingId, "paired");
    assert.equal(answer["state"], "paired");
    assert.equal(answer["host"], "test-host");
    assert.equal(typeof answer["phone"], "string");

    const phones = setupState.phones.list();
    assert.equal(phones.length, 1);
    assert.equal(phones[0]?.name, "Pixel");
    assert.equal(phones[0]?.id, answer["phone"]);
    assert.equal(phones[0]?.publicKey, encodeBase64(await exportPublicKey(paired.phoneKey.publicKey)));
    assert.ok(existsSync(join(setupState.dir, "phones.json")));
  } finally {
    await setupState.cleanup();
  }
});

test("a wrong code refuses the pairing", async () => {
  const setupState = await setup();
  try {
    const paired = await pair(setupState.host, "Pixel");
    setupState.resolveCode(paired.code === "000000" ? "000001" : "000000");
    const answer = await waitForState(setupState.host, paired.channel.pairingId, "refused");
    assert.equal(answer["state"], "refused");
    assert.equal(setupState.phones.list().length, 0);
  } finally {
    await setupState.cleanup();
  }
});

test("a pairing that waits past three minutes is refused", async () => {
  const setupState = await setup({ pairingTtlMs: 30, neverCodes: true });
  try {
    const paired = await pair(setupState.host, "Pixel");
    await sleep(80);
    const answer = await status(setupState.host, paired.channel.pairingId);
    assert.equal(answer["state"], "refused");
    assert.equal(setupState.phones.list().length, 0);
  } finally {
    await setupState.cleanup();
  }
});
