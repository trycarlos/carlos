/**
 * @file Pairing by a QR code: the link the host shows and the phone reads, and the Noise IK
 * handshake that follows it. The phone knows the host's static public key from the link before it
 * sends anything, and proves it saw the one-time secret by putting it in the first message's
 * encrypted payload. Only WebCrypto-backed Noise is used, over the caller's MessageChannel.
 */

import { DHLEN, HandshakeState, type KeyPair } from "./noise.ts";
import { decodeBase64, encodeBase64, type Bytes } from "./bytes.ts";
import type { MessageChannel } from "./pair.ts";

const QR_PROLOGUE = new TextEncoder().encode("carlOS qr pair 1");
const LINK_PREFIX = "carlos-pair:1?";
const SECRET_LENGTH = 16;
const MAX_PHONE_NAME = 60;

/** What a pairing link carries: where the host is, its key, the one-time secret and its name. */
export interface PairLink {
  address: string;
  hostKey: Bytes;
  secret: Bytes;
  hostName: string;
}

/** What the phone learns from a successful QR pairing. */
export interface QrPairInitiatorResult {
  remoteStatic: Bytes;
  handshakeHash: Bytes;
  phone: string;
  host: string;
  internet: string;
}

/** What the host learns from a successful QR pairing. */
export interface QrPairResponderResult {
  remoteStatic: Bytes;
  phoneName: string;
  handshakeHash: Bytes;
}

/** The host's decision: the phone gets an id and the host name, or null to refuse. */
export type QrAccept = (
  secret: Bytes,
  phoneName: string,
) => Promise<{ phone: string; host: string; internet?: string } | null>;

function encodeBase64Url(bytes: Bytes): string {
  return encodeBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function isBase64Url(text: string): boolean {
  return text.length > 0 && /^[A-Za-z0-9_-]+$/.test(text);
}

function isHttpAddress(address: string): boolean {
  try {
    return new URL(address).protocol === "http:";
  } catch {
    return false;
  }
}

/** A fresh 16-byte one-time pairing secret. */
export function newPairSecret(): Bytes {
  return globalThis.crypto.getRandomValues(new Uint8Array(SECRET_LENGTH));
}

/**
 * Builds the link the host shows as a QR code:
 * `carlos-pair:1?a=<address>&k=<host key>&s=<secret>&n=<host name>`, with base64url keys and
 * percent-encoded text, all without padding.
 */
export function pairLink(link: {
  address: string;
  hostKey: Bytes;
  secret: Bytes;
  hostName: string;
}): string {
  if (!isHttpAddress(link.address)) throw new Error("the address must be an http:// URL");
  if (link.hostKey.length !== DHLEN) throw new Error("a host key is 32 bytes");
  if (link.secret.length !== SECRET_LENGTH) throw new Error("a pairing secret is 16 bytes");
  return (
    LINK_PREFIX +
    `a=${encodeURIComponent(link.address)}` +
    `&k=${encodeBase64Url(link.hostKey)}` +
    `&s=${encodeBase64Url(link.secret)}` +
    `&n=${encodeURIComponent(link.hostName)}`
  );
}

/** Reads a pairing link, or null if it is not exactly one this package wrote. */
export function parsePairLink(text: string): PairLink | null {
  if (!text.startsWith(LINK_PREFIX)) return null;
  const query = text.slice(LINK_PREFIX.length);
  if (query.length === 0) return null;

  const fields = new Map<string, string>();
  for (const part of query.split("&")) {
    const equals = part.indexOf("=");
    if (equals <= 0) return null;
    const key = part.slice(0, equals);
    if (fields.has(key)) return null;
    fields.set(key, part.slice(equals + 1));
  }
  if (fields.size !== 4) return null;

  const rawAddress = fields.get("a");
  const rawKey = fields.get("k");
  const rawSecret = fields.get("s");
  const rawName = fields.get("n");
  if (
    rawAddress === undefined ||
    rawKey === undefined ||
    rawSecret === undefined ||
    rawName === undefined
  ) {
    return null;
  }

  let address: string;
  let hostName: string;
  try {
    address = decodeURIComponent(rawAddress);
    hostName = decodeURIComponent(rawName);
  } catch {
    return null;
  }

  if (!isHttpAddress(address)) return null;
  if (!isBase64Url(rawKey) || !isBase64Url(rawSecret)) return null;

  let hostKey: Bytes;
  let secret: Bytes;
  try {
    hostKey = decodeBase64(rawKey);
    secret = decodeBase64(rawSecret);
  } catch {
    return null;
  }
  if (hostKey.length !== DHLEN || secret.length !== SECRET_LENGTH) return null;

  return { address, hostKey, secret, hostName };
}

/**
 * Runs IK as the phone. It knows the host's key from the link, so the host is authenticated before
 * it sends anything; its first payload is the secret followed by the phone's name, which the host
 * reads only if it holds the matching static key.
 */
export async function qrPairInitiator(
  staticKey: KeyPair,
  hostKey: Bytes,
  secret: Bytes,
  phoneName: string,
  channel: MessageChannel,
): Promise<QrPairInitiatorResult> {
  if (hostKey.length !== DHLEN) throw new Error("a host key is 32 bytes");
  if (secret.length !== SECRET_LENGTH) throw new Error("a pairing secret is 16 bytes");
  const name = new TextEncoder().encode(phoneName);
  if (name.length > MAX_PHONE_NAME) throw new Error("the phone name is longer than 60 bytes");

  const handshake = await HandshakeState.create({
    pattern: "IK",
    initiator: true,
    prologue: QR_PROLOGUE,
    s: staticKey,
    rs: hostKey,
  });

  const payload = new Uint8Array(SECRET_LENGTH + name.length);
  payload.set(secret, 0);
  payload.set(name, SECRET_LENGTH);
  const first = await handshake.writeMessage(payload);
  await channel.send(first.message);

  const second = await channel.receive();
  const result = await handshake.readMessage(second);

  let parsed: { phone?: unknown; host?: unknown; internet?: unknown };
  try {
    parsed = JSON.parse(new TextDecoder().decode(result.payload)) as {
      phone?: unknown;
      host?: unknown;
      internet?: unknown;
    };
  } catch {
    throw new Error("the host's reply is not JSON");
  }
  if (typeof parsed.phone !== "string" || typeof parsed.host !== "string") {
    throw new Error("the host's reply is malformed");
  }

  return {
    remoteStatic: handshake.getRemoteStatic(),
    handshakeHash: handshake.getHandshakeHash(),
    phone: parsed.phone,
    host: parsed.host,
    internet: typeof parsed.internet === "string" ? parsed.internet : "",
  };
}

/**
 * Runs IK as the host. It reads the phone's secret and name, asks `accept` once whether to let the
 * phone in, and only then writes its reply. A null answer stops the pairing before any reply, so a
 * phone that did not see the code gets nothing back.
 */
export async function qrPairResponder(
  staticKey: KeyPair,
  accept: QrAccept,
  channel: MessageChannel,
): Promise<QrPairResponderResult> {
  const handshake = await HandshakeState.create({
    pattern: "IK",
    initiator: false,
    prologue: QR_PROLOGUE,
    s: staticKey,
  });

  const first = await channel.receive();
  const result = await handshake.readMessage(first);
  if (result.payload.length < SECRET_LENGTH) throw new Error("the pairing message is malformed");

  const secret = result.payload.slice(0, SECRET_LENGTH);
  const phoneName = new TextDecoder().decode(result.payload.subarray(SECRET_LENGTH));
  const accepted = await accept(secret, phoneName);
  if (!accepted) throw new Error("the pairing was refused");

  const reply = new TextEncoder().encode(
    JSON.stringify({ phone: accepted.phone, host: accepted.host, internet: accepted.internet ?? "" }),
  );
  const second = await handshake.writeMessage(reply);
  await channel.send(second.message);

  return {
    remoteStatic: handshake.getRemoteStatic(),
    phoneName,
    handshakeHash: handshake.getHandshakeHash(),
  };
}
