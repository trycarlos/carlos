/**
 * @file Tests for pairing by a QR code: the link format and its refusals, a full IK pairing over an
 * in-memory pipe, a refused secret, a wrong host key, and that the secret travels encrypted.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  exportPublicKey,
  generateKeyPair,
  newPairSecret,
  pairLink,
  parsePairLink,
  qrPairInitiator,
  qrPairResponder,
} from "../index.ts";
import type { Bytes, MessageChannel } from "../index.ts";

class PipeEnd implements MessageChannel {
  peer!: PipeEnd;
  #inbox: Bytes[] = [];
  #waiters: { resolve: (bytes: Bytes) => void; reject: (error: Error) => void }[] = [];
  #closed = false;

  async send(bytes: Bytes): Promise<void> {
    const waiter = this.peer.#waiters.shift();
    if (waiter) waiter.resolve(bytes);
    else this.peer.#inbox.push(bytes);
  }

  receive(): Promise<Bytes> {
    const ready = this.#inbox.shift();
    if (ready) return Promise.resolve(ready);
    if (this.#closed) return Promise.reject(new Error("closed"));
    return new Promise((resolve, reject) => this.#waiters.push({ resolve, reject }));
  }

  close(): void {
    this.#closed = true;
    for (const waiter of this.#waiters.splice(0)) waiter.reject(new Error("closed"));
  }
}

function pipe(): [PipeEnd, PipeEnd] {
  const left = new PipeEnd();
  const right = new PipeEnd();
  left.peer = right;
  right.peer = left;
  return [left, right];
}

function contains(haystack: Bytes, needle: Bytes): boolean {
  outer: for (let offset = 0; offset + needle.length <= haystack.length; offset++) {
    for (let index = 0; index < needle.length; index++) {
      if (haystack[offset + index] !== needle[index]) continue outer;
    }
    return true;
  }
  return false;
}

const ADDRESS = "http://192.168.1.20:7777/pair";

describe("pairing link", () => {
  it("round trips the address, host key, secret and host name", async () => {
    const hostStatic = await generateKeyPair();
    const hostKey = await exportPublicKey(hostStatic.publicKey);
    const secret = newPairSecret();
    const text = pairLink({ address: ADDRESS, hostKey, secret, hostName: "The workshop" });
    assert.ok(text.startsWith(`carlos-pair:1?a=${encodeURIComponent(ADDRESS)}&k=`));
    assert.ok(text.endsWith("&n=The%20workshop"));
    const parsed = parsePairLink(text);
    assert.ok(parsed);
    assert.equal(parsed.address, ADDRESS);
    assert.deepEqual(parsed.hostKey, hostKey);
    assert.deepEqual(parsed.secret, secret);
    assert.equal(parsed.hostName, "The workshop");
  });

  it("refuses malformed links", async () => {
    const hostStatic = await generateKeyPair();
    const hostKey = await exportPublicKey(hostStatic.publicKey);
    const secret = newPairSecret();
    const valid = pairLink({ address: ADDRESS, hostKey, secret, hostName: "host" });

    const malformed = [
      "",
      "https://example.com",
      "carlos-pair:2?" + valid.slice("carlos-pair:1?".length),
      valid.replace(/^carlos-pair:1\?/, "carlos-pair:1"),
      valid + "&x=1",
      valid.replace(/k=[^&]+/, "k=AAAA"),
      valid.replace(/k=[^&]+/, "k=" + valid.split("&k=")[1].split("&s=")[0] + "="),
      valid.replace(/s=[^&]+/, "s=AAAA"),
      valid.replace("a=http%3A%2F%2F", "a=https%3A%2F%2F"),
      valid.replace("a=http%3A%2F%2F", "a=ftp%3A%2F%2F"),
    ];
    for (const text of malformed) {
      assert.equal(parsePairLink(text), null, text);
    }
  });
});

describe("pairing by a QR code", () => {
  it("both sides learn each other's static key and the reply JSON arrives", async () => {
    const phoneStatic = await generateKeyPair();
    const hostStatic = await generateKeyPair();
    const phonePublic = await exportPublicKey(phoneStatic.publicKey);
    const hostPublic = await exportPublicKey(hostStatic.publicKey);
    const secret = newPairSecret();
    const [phone, host] = pipe();

    let accepted = 0;
    const [phoneResult, hostResult] = await Promise.all([
      qrPairInitiator(phoneStatic, hostPublic, secret, "Alan's phone", phone),
      qrPairResponder(
        hostStatic,
        async (gotSecret, phoneName) => {
          accepted++;
          assert.deepEqual(gotSecret, secret);
          assert.equal(phoneName, "Alan's phone");
          return { phone: "phone-1", host: "workshop" };
        },
        host,
      ),
    ]);

    assert.equal(accepted, 1);
    assert.deepEqual(phoneResult.remoteStatic, hostPublic);
    assert.deepEqual(hostResult.remoteStatic, phonePublic);
    assert.deepEqual(phoneResult.handshakeHash, hostResult.handshakeHash);
    assert.equal(phoneResult.phone, "phone-1");
    assert.equal(phoneResult.host, "workshop");
    assert.equal(hostResult.phoneName, "Alan's phone");
  });

  it("a wrong secret is refused, so the phone gets no answer", async () => {
    const phoneStatic = await generateKeyPair();
    const hostStatic = await generateKeyPair();
    const hostPublic = await exportPublicKey(hostStatic.publicKey);
    const secret = newPairSecret();
    const [phone, host] = pipe();

    const initiatorRun = qrPairInitiator(phoneStatic, hostPublic, secret, "phone", phone);
    const responderRun = qrPairResponder(hostStatic, async () => null, host).catch(
      (error: unknown) => {
        phone.close();
        throw error;
      },
    );

    const [initiatorResult, responderResult] = await Promise.allSettled([
      initiatorRun,
      responderRun,
    ]);
    assert.equal(responderResult.status, "rejected");
    assert.match(String(responderResult.status === "rejected" ? responderResult.reason : ""), /refused/);
    assert.equal(initiatorResult.status, "rejected");
  });

  it("a phone that does not have the host's real key cannot complete", async () => {
    const phoneStatic = await generateKeyPair();
    const hostStatic = await generateKeyPair();
    const wrongHostStatic = await generateKeyPair();
    const wrongHostPublic = await exportPublicKey(wrongHostStatic.publicKey);
    const secret = newPairSecret();
    const [phone, host] = pipe();

    let accepted = 0;
    const initiatorRun = qrPairInitiator(phoneStatic, wrongHostPublic, secret, "phone", phone);
    const responderRun = qrPairResponder(
      hostStatic,
      async () => {
        accepted++;
        return { phone: "phone-1", host: "workshop" };
      },
      host,
    ).catch((error: unknown) => {
      phone.close();
      throw error;
    });

    const [initiatorResult, responderResult] = await Promise.allSettled([
      initiatorRun,
      responderRun,
    ]);
    assert.equal(responderResult.status, "rejected");
    assert.equal(initiatorResult.status, "rejected");
    assert.equal(accepted, 0);
  });

  it("the secret does not appear in clear in the first message", async () => {
    const phoneStatic = await generateKeyPair();
    const hostStatic = await generateKeyPair();
    const hostPublic = await exportPublicKey(hostStatic.publicKey);
    const secret = newPairSecret();
    const [phone, host] = pipe();

    const sent: Bytes[] = [];
    const recording: MessageChannel = {
      send: async (bytes) => {
        sent.push(bytes.slice());
        await phone.send(bytes);
      },
      receive: () => phone.receive(),
    };

    await Promise.all([
      qrPairInitiator(phoneStatic, hostPublic, secret, "phone", recording),
      qrPairResponder(hostStatic, async () => ({ phone: "phone-1", host: "workshop" }), host),
    ]);

    assert.ok(sent.length >= 1);
    assert.equal(contains(sent[0], secret), false);
  });
});
