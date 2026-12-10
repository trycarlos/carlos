/**
 * @file What carlOS adds on top of Noise: pairing a phone with the AI host over XX, a session over
 * KK, the six-digit code the person compares, and the transport Channel with an explicit counter.
 * The caller supplies a message channel (`send`/`receive`), so nothing here knows about HTTP.
 */

import {
  CipherState,
  HandshakeState,
  type KeyPair,
} from "./noise.ts";
import { concat, decodeU64, encodeU64, type Bytes } from "./bytes.ts";

export { decodeBase64, encodeBase64 } from "./bytes.ts";

const PAIR_PROLOGUE = new TextEncoder().encode("carlOS pair 1");
const SESSION_PROLOGUE = new TextEncoder().encode("carlOS session 1");
const CODE_LABEL = new TextEncoder().encode("carlOS pair code");
const COMMIT_LABEL = new TextEncoder().encode("carlOS pair commit");
const NONCE_LENGTH = 32;
const MAX_COUNTER = (1n << 64n) - 1n;

/** A bidirectional byte pipe, supplied by the caller: one side's `send` is the other's `receive`. */
export interface MessageChannel {
  send(bytes: Bytes): Promise<void>;
  receive(): Promise<Bytes>;
}

/** The result of pairing: the other side's static key and the six-digit code to compare. */
export interface PairResult {
  remoteStatic: Bytes;
  code: string;
  handshakeHash: Bytes;
}

/** A static key known to the responder, looked up by the phone id the first message carries. */
export type KnownStatics = ReadonlyMap<string, Bytes> | Record<string, Bytes>;

/** A split session: two one-direction Channels and the other side's static key. */
export interface Session {
  /** This side's send direction. The other side's `receive` opens it. */
  send: Channel;
  /** This side's receive direction. The other side's `send` seals it. */
  receive: Channel;
  remoteStatic: Bytes;
  handshakeHash: Bytes;
}

/** SHA-256("carlOS pair commit" || nonce): the host's promise of a nonce it shows only later. */
async function commitmentTo(nonce: Bytes): Promise<Bytes> {
  return new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", concat(COMMIT_LABEL, nonce)));
}

function sameBytes(a: Bytes, b: Bytes): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a[index] ^ b[index];
  return difference === 0;
}

function freshNonce(): Bytes {
  return globalThis.crypto.getRandomValues(new Uint8Array(NONCE_LENGTH));
}

function bytesToId(bytes: Bytes): string {
  return new TextDecoder().decode(bytes);
}

function idToBytes(id: string): Bytes {
  return new TextEncoder().encode(id);
}

function statisticEntries(known: KnownStatics): [string, Bytes][] {
  if (known instanceof Map) return [...known.entries()];
  return Object.entries(known);
}

/**
 * The six-digit code both sides show. It is the first four bytes of
 * SHA-256("carlOS pair code" || handshake hash || phone's nonce || host's nonce), read big-endian,
 * modulo one million, padded to six digits.
 */
export async function pairCode(handshakeHash: Bytes, phoneNonce: Bytes, hostNonce: Bytes): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    concat(concat(CODE_LABEL, handshakeHash), concat(phoneNonce, hostNonce)),
  );
  const bytes = new Uint8Array(digest);
  const value = new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, false) % 1_000_000;
  return String(value).padStart(6, "0");
}

/** Runs the XX handshake as the phone (the initiator) and returns the host's key and code. */
export async function pairInitiator(
  staticKey: KeyPair,
  channel: MessageChannel,
): Promise<PairResult> {
  const handshake = await HandshakeState.create({
    pattern: "XX",
    initiator: true,
    prologue: PAIR_PROLOGUE,
    s: staticKey,
  });
  const first = await handshake.writeMessage(new Uint8Array(0));
  await channel.send(first.message);
  const second = await channel.receive();
  await handshake.readMessage(second);
  const third = await handshake.writeMessage(new Uint8Array(0));
  await channel.send(third.message);
  if (!third.cipherStates) throw new Error("pairing did not finish");
  const handshakeHash = handshake.getHandshakeHash();
  const send = new Channel(third.cipherStates[0]);
  const receive = new Channel(third.cipherStates[1]);
  const commitment = await receive.open(await channel.receive());
  if (commitment.length !== NONCE_LENGTH) throw new Error("the computer's commitment is malformed");
  const phoneNonce = freshNonce();
  await channel.send(await send.seal(phoneNonce));
  const hostNonce = await receive.open(await channel.receive());
  if (hostNonce.length !== NONCE_LENGTH || !sameBytes(await commitmentTo(hostNonce), commitment)) {
    throw new Error("the computer's nonce does not match its commitment");
  }
  return {
    remoteStatic: handshake.getRemoteStatic(),
    code: await pairCode(handshakeHash, phoneNonce, hostNonce),
    handshakeHash,
  };
}

/** Runs the XX handshake as the host (the responder) and returns the phone's key and code. */
export async function pairResponder(
  staticKey: KeyPair,
  channel: MessageChannel,
): Promise<PairResult> {
  const handshake = await HandshakeState.create({
    pattern: "XX",
    initiator: false,
    prologue: PAIR_PROLOGUE,
    s: staticKey,
  });
  const first = await channel.receive();
  const firstResult = await handshake.readMessage(first);
  void firstResult;
  const second = await handshake.writeMessage(new Uint8Array(0));
  await channel.send(second.message);
  const third = await channel.receive();
  const result = await handshake.readMessage(third);
  if (!result.cipherStates) throw new Error("pairing did not finish");
  const handshakeHash = handshake.getHandshakeHash();
  const send = new Channel(result.cipherStates[1]);
  const receive = new Channel(result.cipherStates[0]);
  const hostNonce = freshNonce();
  await channel.send(await send.seal(await commitmentTo(hostNonce)));
  const phoneNonce = await receive.open(await channel.receive());
  if (phoneNonce.length !== NONCE_LENGTH) throw new Error("the phone's nonce is malformed");
  await channel.send(await send.seal(hostNonce));
  return {
    remoteStatic: handshake.getRemoteStatic(),
    code: await pairCode(handshakeHash, phoneNonce, hostNonce),
    handshakeHash,
  };
}

/** Runs the KK handshake as the phone, sending its id in the first message's payload. */
export async function sessionInitiator(
  staticKey: KeyPair,
  remoteStatic: Bytes,
  channel: MessageChannel,
  phoneId: string,
): Promise<Session> {
  const handshake = await HandshakeState.create({
    pattern: "KK",
    initiator: true,
    prologue: SESSION_PROLOGUE,
    s: staticKey,
    rs: remoteStatic,
  });
  const first = await handshake.writeMessage(idToBytes(phoneId));
  await channel.send(first.message);
  const second = await channel.receive();
  const result = await handshake.readMessage(second);
  if (!result.cipherStates) throw new Error("session did not finish");
  const [initiatorToResponder, responderToInitiator] = result.cipherStates;
  return {
    send: new Channel(initiatorToResponder),
    receive: new Channel(responderToInitiator),
    remoteStatic: remoteStatic.slice(),
    handshakeHash: handshake.getHandshakeHash(),
  };
}

/**
 * Runs the KK handshake as the host. The initiator's static key must already be known, so the
 * responder tries each known static against the first message; only the right key authenticates
 * it. It then requires the phone id in the payload to name that same entry. This is why the payload
 * can carry the id even though KK needs the key before it can read the payload.
 */
export async function sessionResponder(
  staticKey: KeyPair,
  knownStatics: KnownStatics,
  channel: MessageChannel,
): Promise<Session> {
  const first = await channel.receive();
  let accepted:
    | { id: string; publicKey: Bytes; handshake: HandshakeState }
    | undefined;

  for (const [id, publicKey] of statisticEntries(knownStatics)) {
    const handshake = await HandshakeState.create({
      pattern: "KK",
      initiator: false,
      prologue: SESSION_PROLOGUE,
      s: staticKey,
      rs: publicKey,
    });
    try {
      const result = await handshake.readMessage(first);
      if (bytesToId(result.payload) !== id) continue;
      accepted = { id, publicKey, handshake };
      break;
    } catch {
      continue;
    }
  }

  if (!accepted) throw new Error("unknown phone");
  const second = await accepted.handshake.writeMessage(new Uint8Array(0));
  await channel.send(second.message);
  const cipherStates = second.cipherStates ?? (await accepted.handshake.split());
  const [initiatorToResponder, responderToInitiator] = cipherStates;
  return {
    send: new Channel(responderToInitiator),
    receive: new Channel(initiatorToResponder),
    remoteStatic: accepted.publicKey.slice(),
    handshakeHash: accepted.handshake.getHandshakeHash(),
  };
}

/**
 * One direction of transport: each message is an 8-byte big-endian counter followed by the AES-GCM
 * ciphertext, with the counter as the nonce. `seal` numbers messages from zero; `open` refuses a
 * counter already seen within a 64-message sliding window and anything that fails authentication.
 */
export class Channel {
  #cipher: CipherState;
  #sendCounter = 0n;
  #highest: bigint | undefined;
  #window = 0n;

  constructor(cipher: CipherState) {
    this.#cipher = cipher;
  }

  #hasSeen(counter: bigint): boolean {
    if (this.#highest === undefined) return false;
    if (counter > this.#highest) return false;
    const distance = this.#highest - counter;
    if (distance >= 64n) return true;
    return ((this.#window >> distance) & 1n) === 1n;
  }

  #remember(counter: bigint): void {
    const mask = (1n << 64n) - 1n;
    if (this.#highest === undefined) {
      this.#highest = counter;
      this.#window = 1n;
      return;
    }
    if (counter > this.#highest) {
      const distance = counter - this.#highest;
      this.#window = distance >= 64n ? 1n : ((this.#window << distance) | 1n) & mask;
      this.#highest = counter;
      return;
    }
    this.#window |= 1n << (this.#highest - counter);
    this.#window &= mask;
  }

  /** Seals a plaintext with the next counter. */
  async seal(plaintext: Bytes): Promise<Bytes> {
    if (this.#sendCounter >= MAX_COUNTER) throw new Error("counter exhausted");
    const counter = this.#sendCounter++;
    this.#cipher.setNonce(counter);
    const ciphertext = await this.#cipher.encryptWithAd(new Uint8Array(0), plaintext);
    return concat(encodeU64(counter), ciphertext);
  }

  /** Opens a sealed message, refusing a replayed counter or a bad tag. */
  async open(message: Bytes): Promise<Bytes> {
    if (message.length < 8) throw new Error("message too short");
    const counter = decodeU64(message.subarray(0, 8));
    if (this.#hasSeen(counter)) throw new Error("replayed counter");
    this.#cipher.setNonce(counter);
    const plaintext = await this.#cipher.decryptWithAd(new Uint8Array(0), message.subarray(8));
    this.#remember(counter);
    return plaintext;
  }
}
