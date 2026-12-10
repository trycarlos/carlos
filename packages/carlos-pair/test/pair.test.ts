/**
 * @file End-to-end tests for carlOS pairing (XX), sessions (KK) and the transport Channel: codes,
 * a machine in the middle, replay and tamper refusal, unknown phones, and out-of-order counters.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  Channel,
  HandshakeState,
  generateKeyPair,
  pairInitiator,
  pairResponder,
  sessionInitiator,
  sessionResponder,
  exportPublicKey,
} from "../index.ts";
import type { Bytes, KeyPair, MessageChannel, Session } from "../index.ts";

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

  /** Ends the pipe as a dropped connection would: this end's waiting and later receives fail. */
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

const text = (value: string): Bytes => new TextEncoder().encode(value);
const decode = (value: Bytes): string => new TextDecoder().decode(value);

async function sessionPair(phoneId = "phone-1"): Promise<{
  phoneStatic: KeyPair;
  hostStatic: KeyPair;
  initiator: Session;
  responder: Session;
}> {
  const phoneStatic = await generateKeyPair();
  const hostStatic = await generateKeyPair();
  const phonePublic = await exportPublicKey(phoneStatic.publicKey);
  const hostPublic = await exportPublicKey(hostStatic.publicKey);
  const [phone, host] = pipe();
  const [initiator, responder] = await Promise.all([
    sessionInitiator(phoneStatic, hostPublic, phone, phoneId),
    sessionResponder(hostStatic, new Map([[phoneId, phonePublic]]), host),
  ]);
  return { phoneStatic, hostStatic, initiator, responder };
}

describe("pairing", () => {
  it("both sides get the same code and each other's static key", async () => {
    const phoneStatic = await generateKeyPair();
    const hostStatic = await generateKeyPair();
    const [phone, host] = pipe();
    const [phoneResult, hostResult] = await Promise.all([
      pairInitiator(phoneStatic, phone),
      pairResponder(hostStatic, host),
    ]);
    assert.equal(phoneResult.code, hostResult.code);
    assert.match(phoneResult.code, /^\d{6}$/);
    assert.deepEqual(phoneResult.remoteStatic, await exportPublicKey(hostStatic.publicKey));
    assert.deepEqual(hostResult.remoteStatic, await exportPublicKey(phoneStatic.publicKey));
    assert.deepEqual(phoneResult.handshakeHash, hostResult.handshakeHash);
  });

  it("a tampered pairing message fails", async () => {
    const phoneStatic = await generateKeyPair();
    const hostStatic = await generateKeyPair();
    const [phone, host] = pipe();
    let sends = 0;
    const tampered: MessageChannel = {
      send: async (bytes) => {
        sends++;
        const copy = bytes.slice();
        if (sends === 2) copy[copy.length - 1] ^= 0x01;
        await phone.send(copy);
      },
      receive: () => phone.receive(),
    };
    const [phoneResult, hostResult] = await Promise.allSettled([
      pairInitiator(phoneStatic, tampered),
      pairResponder(hostStatic, host).catch((error: unknown) => {
        phone.close();
        throw error;
      }),
    ]);
    assert.equal(hostResult.status, "rejected");
    assert.equal(phoneResult.status, "rejected", "the phone reaches no code when the host refused");
  });

  it("the code takes both sides' nonces, so the same keys pair to another code", async () => {
    const phoneStatic = await generateKeyPair();
    const hostStatic = await generateKeyPair();
    const codes = new Set<string>();
    for (let round = 0; round < 3; round += 1) {
      const [phone, host] = pipe();
      const [phoneResult, hostResult] = await Promise.all([pairInitiator(phoneStatic, phone), pairResponder(hostStatic, host)]);
      assert.equal(phoneResult.code, hostResult.code);
      codes.add(phoneResult.code);
    }
    assert.ok(codes.size > 1, "three pairings of the same keys did not give the same code three times");
  });

  it("refuses a host whose shown nonce is not the one it committed to", async () => {
    const phoneStatic = await generateKeyPair();
    const hostStatic = await generateKeyPair();
    const [phone, host] = pipe();
    const cheatingHost = async (): Promise<void> => {
      const handshake = await HandshakeState.create({ pattern: "XX", initiator: false, prologue: text("carlOS pair 1"), s: hostStatic });
      await handshake.readMessage(await host.receive());
      await host.send((await handshake.writeMessage(new Uint8Array(0))).message);
      const done = await handshake.readMessage(await host.receive());
      if (!done.cipherStates) throw new Error("no split");
      const send = new Channel(done.cipherStates[1]);
      const promised = globalThis.crypto.getRandomValues(new Uint8Array(32));
      const commitment = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", new Uint8Array([...text("carlOS pair commit"), ...promised])));
      await host.send(await send.seal(commitment));
      await host.receive();
      await host.send(await send.seal(globalThis.crypto.getRandomValues(new Uint8Array(32))));
    };
    const [phoneResult] = await Promise.allSettled([pairInitiator(phoneStatic, phone), cheatingHost()]);
    assert.equal(phoneResult.status, "rejected");
    assert.match(String(phoneResult.status === "rejected" ? phoneResult.reason : ""), /commitment/);
  });

  it("a machine in the middle makes the two codes differ", async () => {
    const phoneStatic = await generateKeyPair();
    const hostStatic = await generateKeyPair();
    const mitmPhoneStatic = await generateKeyPair();
    const mitmHostStatic = await generateKeyPair();

    const [phone, mitmPhone] = pipe();
    const [mitmHost, host] = pipe();

    const [phoneResult, , , hostResult] = await Promise.all([
      pairInitiator(phoneStatic, phone),
      pairResponder(mitmPhoneStatic, mitmPhone),
      pairInitiator(mitmHostStatic, mitmHost),
      pairResponder(hostStatic, host),
    ]);

    assert.notEqual(phoneResult.code, hostResult.code);
  });
});

describe("sessions", () => {
  it("KK carries a message each way after pairing", async () => {
    const { phoneStatic, hostStatic, initiator, responder } = await sessionPair();
    const phonePublic = await exportPublicKey(phoneStatic.publicKey);
    const hostPublic = await exportPublicKey(hostStatic.publicKey);
    assert.deepEqual(initiator.remoteStatic, hostPublic);
    assert.deepEqual(responder.remoteStatic, phonePublic);
    assert.deepEqual(initiator.handshakeHash, responder.handshakeHash);

    const toHost = await initiator.send.seal(text("hello host"));
    assert.equal(decode(await responder.receive.open(toHost)), "hello host");

    const toPhone = await responder.send.seal(text("hello phone"));
    assert.equal(decode(await initiator.receive.open(toPhone)), "hello phone");
  });

  it("refuses a replayed message and a flipped bit", async () => {
    const { initiator, responder } = await sessionPair();
    const sealed = await initiator.send.seal(text("one"));
    assert.equal(decode(await responder.receive.open(sealed)), "one");
    await assert.rejects(responder.receive.open(sealed), /replayed counter/);

    const second = await initiator.send.seal(text("two"));
    const flipped = second.slice();
    flipped[flipped.length - 1] ^= 0x01;
    await assert.rejects(responder.receive.open(flipped), /decryption failed/);
    assert.equal(decode(await responder.receive.open(second)), "two");
  });

  it("refuses a phone id the responder does not know", async () => {
    const phoneStatic = await generateKeyPair();
    const hostStatic = await generateKeyPair();
    const phonePublic = await exportPublicKey(phoneStatic.publicKey);
    const hostPublic = await exportPublicKey(hostStatic.publicKey);
    const [phone, host] = pipe();

    const initiatorRun = sessionInitiator(phoneStatic, hostPublic, phone, "phone-1").catch(() => null);

    await assert.rejects(
      sessionResponder(hostStatic, new Map([["other-phone", phonePublic]]), host),
      /unknown phone/,
    );
    await host.send(new Uint8Array(0));
    assert.equal(await initiatorRun, null);
  });
});

describe("Channel counters", () => {
  it("counts up, opens out of order within the window, and refuses old counters", async () => {
    const { initiator, responder } = await sessionPair();
    const sent: Bytes[] = [];
    for (let index = 0; index < 100; index++) {
      sent.push(await initiator.send.seal(text(`message ${index}`)));
    }

    assert.deepEqual([...sent[1].subarray(0, 8)], [0, 0, 0, 0, 0, 0, 0, 1]);

    assert.equal(decode(await responder.receive.open(sent[10])), "message 10");
    assert.equal(decode(await responder.receive.open(sent[5])), "message 5");
    assert.equal(decode(await responder.receive.open(sent[9])), "message 9");
    await assert.rejects(responder.receive.open(sent[10]), /replayed counter/);
    await assert.rejects(responder.receive.open(sent[5]), /replayed counter/);

    assert.equal(decode(await responder.receive.open(sent[99])), "message 99");
    await assert.rejects(responder.receive.open(sent[20]), /replayed counter/);
    assert.equal(decode(await responder.receive.open(sent[40])), "message 40");
    assert.equal(decode(await responder.receive.open(sent[98])), "message 98");
  });
});
