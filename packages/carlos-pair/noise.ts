/**
 * @file The Noise Protocol Framework, revision 34, for the single suite
 * `25519_AESGCM_SHA256`, and the handshake patterns `XX` and `KK`. It follows sections 4, 5, 7
 * and 12: X25519 through WebCrypto, AES-GCM with the 96-bit nonce of the spec, HMAC and HKDF over
 * SHA-256, and the CipherState, SymmetricState and HandshakeState objects. Only WebCrypto is used,
 * so the page and the host run the same code.
 */

import { concat, decodeBase64, type Bytes } from "./bytes.ts";

/** The size of an X25519 public key and DH output, in bytes. */
export const DHLEN = 32;
/** The size of a SHA-256 output, in bytes. */
export const HASHLEN = 32;
/** The largest nonce value, reserved by the spec. */
const MAX_NONCE = (1n << 64n) - 1n;

/** A local X25519 key pair. The private key may be non-extractable. */
export interface KeyPair {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
}

/** The handshake patterns this package implements. */
export type HandshakePattern = "XX" | "KK" | "IK";

const PROTOCOL_NAMES: Record<HandshakePattern, string> = {
  XX: "Noise_XX_25519_AESGCM_SHA256",
  KK: "Noise_KK_25519_AESGCM_SHA256",
  IK: "Noise_IK_25519_AESGCM_SHA256",
};

interface PatternDefinition {
  initiatorPreMessage: readonly string[];
  responderPreMessage: readonly string[];
  messages: readonly (readonly string[])[];
}

const PATTERNS: Record<HandshakePattern, PatternDefinition> = {
  XX: {
    initiatorPreMessage: [],
    responderPreMessage: [],
    messages: [["e"], ["e", "ee", "s", "es"], ["s", "se"]],
  },
  KK: {
    initiatorPreMessage: ["s"],
    responderPreMessage: ["s"],
    messages: [["e", "es", "ss"], ["e", "ee", "se"]],
  },
  IK: {
    initiatorPreMessage: [],
    responderPreMessage: ["s"],
    messages: [["e", "es", "s", "ss"], ["e", "ee", "se"]],
  },
};

async function sha256(data: Bytes): Promise<Bytes> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return new Uint8Array(digest);
}

async function hmacSha256(key: Bytes, data: Bytes): Promise<Bytes> {
  const cryptoKey = await globalThis.crypto.subtle.importKey(
    "raw",
    key,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await globalThis.crypto.subtle.sign("HMAC", cryptoKey, data);
  return new Uint8Array(signature);
}

async function hkdf(
  chainingKey: Bytes,
  inputKeyMaterial: Bytes,
  outputs: 2 | 3,
): Promise<Bytes[]> {
  const tempKey = await hmacSha256(chainingKey, inputKeyMaterial);
  const output1 = await hmacSha256(tempKey, Uint8Array.of(0x01));
  const output2 = await hmacSha256(tempKey, concat(output1, Uint8Array.of(0x02)));
  if (outputs === 2) return [output1, output2];
  const output3 = await hmacSha256(tempKey, concat(output2, Uint8Array.of(0x03)));
  return [output1, output2, output3];
}

function nonceBytes(nonce: bigint): Bytes {
  return concat(new Uint8Array(4), encodeCounter(nonce));
}

function encodeCounter(value: bigint): Bytes {
  const out = new Uint8Array(8);
  let rest = value;
  for (let index = 7; index >= 0; index--) {
    out[index] = Number(rest & 0xffn);
    rest >>= 8n;
  }
  return out;
}

/** Generates a fresh X25519 key pair. Its private key is non-extractable unless asked otherwise. */
export async function generateKeyPair(extractable = false): Promise<KeyPair> {
  const pair = (await globalThis.crypto.subtle.generateKey({ name: "X25519" }, extractable, [
    "deriveBits",
  ])) as unknown as KeyPair;
  return { publicKey: pair.publicKey, privateKey: pair.privateKey };
}

/** Imports a raw 32-byte X25519 public key. */
export async function importPublicKey(raw: Bytes): Promise<CryptoKey> {
  if (raw.length !== DHLEN) throw new Error("an X25519 public key is 32 bytes");
  return globalThis.crypto.subtle.importKey("raw", raw, { name: "X25519" }, true, []);
}

/** Exports a public key as its raw 32 bytes. */
export async function exportPublicKey(publicKey: CryptoKey): Promise<Bytes> {
  const raw = await globalThis.crypto.subtle.exportKey("raw", publicKey);
  return new Uint8Array(raw);
}

const PKCS8_X25519_PREFIX = new Uint8Array([
  0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x6e, 0x04, 0x22, 0x04, 0x20,
]);

/**
 * Imports a raw 32-byte X25519 private key by wrapping it in the PKCS#8 structure WebCrypto
 * expects. The public key is read from the imported key's JWK `x` field, so a vector's private
 * key is enough to rebuild the whole pair.
 */
export async function importPrivateKey(raw: Bytes): Promise<KeyPair> {
  if (raw.length !== DHLEN) throw new Error("an X25519 private key is 32 bytes");
  const privateKey = await globalThis.crypto.subtle.importKey(
    "pkcs8",
    concat(PKCS8_X25519_PREFIX, raw),
    { name: "X25519" },
    true,
    ["deriveBits"],
  );
  const jwk = await globalThis.crypto.subtle.exportKey("jwk", privateKey);
  if (typeof jwk.x !== "string") throw new Error("X25519 private key has no public part");
  return { privateKey, publicKey: await importPublicKey(decodeBase64(jwk.x)) };
}

async function dh(privateKey: CryptoKey, publicKey: CryptoKey): Promise<Bytes> {
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: "X25519", public: publicKey },
    privateKey,
    256,
  );
  return new Uint8Array(bits);
}

/** A Noise CipherState: a key, a 64-bit nonce, and AES-GCM with associated data. */
export class CipherState {
  #key: Bytes | null = null;
  #cipherKey: CryptoKey | null = null;
  #n = 0n;

  /** Sets the key (empty for none) and resets the nonce to zero. */
  async initializeKey(key: Bytes): Promise<void> {
    if (key.length === 0) {
      this.#key = null;
      this.#cipherKey = null;
    } else {
      this.#key = key.slice();
      this.#cipherKey = await globalThis.crypto.subtle.importKey(
        "raw",
        key,
        { name: "AES-GCM" },
        false,
        ["encrypt", "decrypt"],
      );
    }
    this.#n = 0n;
  }

  /** Whether a key has been set. */
  hasKey(): boolean {
    return this.#key !== null;
  }

  /** Sets the nonce, for an explicit counter such as the transport framing uses. */
  setNonce(nonce: bigint): void {
    if (nonce < 0n || nonce > MAX_NONCE) throw new Error("nonce out of range");
    this.#n = nonce;
  }

  /** Encrypts with the current nonce, then increments it. Without a key it returns the plaintext. */
  async encryptWithAd(ad: Bytes, plaintext: Bytes): Promise<Bytes> {
    if (!this.#key || !this.#cipherKey) return plaintext.slice();
    if (this.#n >= MAX_NONCE) throw new Error("nonce exhausted");
    const nonce = nonceBytes(this.#n);
    const ciphertext = await globalThis.crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce, additionalData: ad, tagLength: 128 },
      this.#cipherKey,
      plaintext,
    );
    this.#n++;
    return new Uint8Array(ciphertext);
  }

  /** Decrypts with the current nonce and increments it only on success. */
  async decryptWithAd(ad: Bytes, ciphertext: Bytes): Promise<Bytes> {
    if (!this.#key || !this.#cipherKey) return ciphertext.slice();
    if (this.#n >= MAX_NONCE) throw new Error("nonce exhausted");
    const nonce = nonceBytes(this.#n);
    let plaintext: ArrayBuffer;
    try {
      plaintext = await globalThis.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: nonce, additionalData: ad, tagLength: 128 },
        this.#cipherKey,
        ciphertext,
      );
    } catch {
      throw new Error("decryption failed");
    }
    this.#n++;
    return new Uint8Array(plaintext);
  }

  /** Derives a new key from the old one, as the spec's default REKEY does. */
  async rekey(): Promise<void> {
    if (!this.#cipherKey) return;
    const nonce = nonceBytes(MAX_NONCE);
    const ciphertext = await globalThis.crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce, additionalData: new Uint8Array(0), tagLength: 128 },
      this.#cipherKey,
      new Uint8Array(32),
    );
    const key = new Uint8Array(ciphertext).slice(0, 32);
    this.#key = key;
    this.#cipherKey = await globalThis.crypto.subtle.importKey("raw", key, { name: "AES-GCM" }, false, [
      "encrypt",
      "decrypt",
    ]);
  }
}

/** A Noise SymmetricState: a CipherState plus the chaining key and handshake hash. */
export class SymmetricState {
  #cipher = new CipherState();
  #ck = new Uint8Array(HASHLEN);
  #h = new Uint8Array(HASHLEN);

  /** Initializes from the protocol name, padding or hashing it as the spec says. */
  async initializeSymmetric(protocolName: Bytes): Promise<void> {
    if (protocolName.length <= HASHLEN) {
      this.#h = new Uint8Array(HASHLEN);
      this.#h.set(protocolName);
    } else {
      this.#h = await sha256(protocolName);
    }
    this.#ck = this.#h.slice();
    await this.#cipher.initializeKey(new Uint8Array(0));
  }

  /** The underlying cipher state. */
  get cipher(): CipherState {
    return this.#cipher;
  }

  /** Mixes input key material into the chaining key and rekeys the cipher. */
  async mixKey(inputKeyMaterial: Bytes): Promise<void> {
    const [chainingKey, tempKey] = await hkdf(this.#ck, inputKeyMaterial, 2);
    this.#ck = chainingKey;
    await this.#cipher.initializeKey(tempKey);
  }

  /** Mixes data into the handshake hash. */
  async mixHash(data: Bytes): Promise<void> {
    this.#h = await sha256(concat(this.#h, data));
  }

  /** Mixes a pre-shared key's material, as section 9 defines; unused by XX, KK and IK. */
  async mixKeyAndHash(inputKeyMaterial: Bytes): Promise<void> {
    const [chainingKey, tempHash, tempKey] = await hkdf(this.#ck, inputKeyMaterial, 3);
    this.#ck = chainingKey;
    await this.mixHash(tempHash);
    await this.#cipher.initializeKey(tempKey);
  }

  /** The handshake hash, for channel binding once the handshake is complete. */
  getHandshakeHash(): Bytes {
    return this.#h.slice();
  }

  /** Encrypts with the handshake hash as associated data, then mixes the ciphertext in. */
  async encryptAndHash(plaintext: Bytes): Promise<Bytes> {
    const ciphertext = await this.#cipher.encryptWithAd(this.#h, plaintext);
    await this.mixHash(ciphertext);
    return ciphertext;
  }

  /** Decrypts with the handshake hash as associated data, then mixes the ciphertext in. */
  async decryptAndHash(ciphertext: Bytes): Promise<Bytes> {
    const plaintext = await this.#cipher.decryptWithAd(this.#h, ciphertext);
    await this.mixHash(ciphertext);
    return plaintext;
  }

  /** Derives the two transport cipher states, first for initiator to responder. */
  async split(): Promise<[CipherState, CipherState]> {
    const [key1, key2] = await hkdf(this.#ck, new Uint8Array(0), 2);
    const first = new CipherState();
    const second = new CipherState();
    await first.initializeKey(key1);
    await second.initializeKey(key2);
    return [first, second];
  }
}

/** The options for starting a HandshakeState. */
export interface HandshakeOptions {
  pattern: HandshakePattern;
  initiator: boolean;
  prologue: Bytes;
  /** The local static key pair. */
  s?: KeyPair;
  /** A fixed local ephemeral key pair, for replaying test vectors. */
  e?: KeyPair;
  /** A known remote static public key, raw, for patterns that have it as a pre-message. */
  rs?: Bytes;
}

/** What WriteMessage returns: the bytes to send and, on the last message, the split ciphers. */
export interface HandshakeWriteResult {
  message: Bytes;
  cipherStates?: [CipherState, CipherState];
}

/** What ReadMessage returns: the payload and, on the last message, the split ciphers. */
export interface HandshakeReadResult {
  payload: Bytes;
  cipherStates?: [CipherState, CipherState];
}

function rawOrThrow<T>(value: T | undefined | null, what: string): T {
  if (value === undefined || value === null) throw new Error(`missing ${what}`);
  return value;
}

/** A Noise HandshakeState for XX, KK or IK. */
export class HandshakeState {
  #symmetric = new SymmetricState();
  #pattern: HandshakePattern;
  #initiator: boolean;
  #s: KeyPair | undefined;
  #e: KeyPair | undefined;
  #rsRaw: Bytes | undefined;
  #rsKey: CryptoKey | undefined;
  #reKey: CryptoKey | undefined;
  #messages: string[][];
  #index = 0;
  #split: [CipherState, CipherState] | undefined;

  private constructor(options: HandshakeOptions) {
    this.#pattern = options.pattern;
    this.#initiator = options.initiator;
    this.#s = options.s;
    this.#e = options.e;
    this.#messages = PATTERNS[options.pattern].messages.map((message) => [...message]);
    if (options.rs) {
      this.#rsRaw = options.rs.slice();
    }
  }

  /** Starts a handshake, mixing the protocol name, prologue and any pre-message public keys. */
  static async create(options: HandshakeOptions): Promise<HandshakeState> {
    const state = new HandshakeState(options);
    await state.#initialize(options.prologue);
    return state;
  }

  async #initialize(prologue: Bytes): Promise<void> {
    const protocolName = new TextEncoder().encode(PROTOCOL_NAMES[this.#pattern]);
    await this.#symmetric.initializeSymmetric(protocolName);
    await this.#symmetric.mixHash(prologue);
    if (this.#rsRaw) this.#rsKey = await importPublicKey(this.#rsRaw);

    const definition = PATTERNS[this.#pattern];
    for (const token of definition.initiatorPreMessage) {
      const raw = this.#initiator
        ? await exportPublicKey(rawOrThrow(this.#s, "static key").publicKey)
        : rawOrThrow(this.#rsRaw, "remote static key");
      if (token !== "s") throw new Error(`unsupported pre-message token ${token}`);
      await this.#symmetric.mixHash(raw);
    }
    for (const token of definition.responderPreMessage) {
      const raw = this.#initiator
        ? rawOrThrow(this.#rsRaw, "remote static key")
        : await exportPublicKey(rawOrThrow(this.#s, "static key").publicKey);
      if (token !== "s") throw new Error(`unsupported pre-message token ${token}`);
      await this.#symmetric.mixHash(raw);
    }
  }

  /** The other side's static public key, once it is known. */
  getRemoteStatic(): Bytes {
    return rawOrThrow(this.#rsRaw, "remote static key").slice();
  }

  /** The handshake hash, for channel binding after the handshake. */
  getHandshakeHash(): Bytes {
    return this.#symmetric.getHandshakeHash();
  }

  /** Derives the transport cipher states; call after the last message, or use the result there. */
  async split(): Promise<[CipherState, CipherState]> {
    if (!this.#split) this.#split = await this.#symmetric.split();
    return this.#split;
  }

  #remaining(): boolean {
    return this.#index < this.#messages.length;
  }

  async #finish(): Promise<[CipherState, CipherState]> {
    return this.split();
  }

  async #dh(privateKey: CryptoKey, publicKey: CryptoKey): Promise<void> {
    await this.#symmetric.mixKey(await dh(privateKey, publicKey));
  }

  /** Writes the next handshake message, carrying the payload. */
  async writeMessage(payload: Bytes): Promise<HandshakeWriteResult> {
    if (!this.#remaining()) throw new Error("no handshake message left to write");
    const pattern = this.#messages[this.#index++];
    const parts: Bytes[] = [];

    for (const token of pattern) {
      switch (token) {
        case "e": {
          if (!this.#e) this.#e = await generateKeyPair();
          const raw = await exportPublicKey(this.#e.publicKey);
          parts.push(raw);
          await this.#symmetric.mixHash(raw);
          break;
        }
        case "s": {
          const raw = await exportPublicKey(rawOrThrow(this.#s, "static key").publicKey);
          parts.push(await this.#symmetric.encryptAndHash(raw));
          break;
        }
        case "ee": {
          const local = rawOrThrow(this.#e, "ephemeral key");
          const remote = rawOrThrow(this.#reKey, "remote ephemeral key");
          await this.#dh(local.privateKey, remote);
          break;
        }
        case "es": {
          if (this.#initiator) {
            await this.#dh(
              rawOrThrow(this.#e, "ephemeral key").privateKey,
              rawOrThrow(this.#rsKey, "remote static key"),
            );
          } else {
            await this.#dh(
              rawOrThrow(this.#s, "static key").privateKey,
              rawOrThrow(this.#reKey, "remote ephemeral key"),
            );
          }
          break;
        }
        case "se": {
          if (this.#initiator) {
            await this.#dh(
              rawOrThrow(this.#s, "static key").privateKey,
              rawOrThrow(this.#reKey, "remote ephemeral key"),
            );
          } else {
            await this.#dh(
              rawOrThrow(this.#e, "ephemeral key").privateKey,
              rawOrThrow(this.#rsKey, "remote static key"),
            );
          }
          break;
        }
        case "ss": {
          await this.#dh(
            rawOrThrow(this.#s, "static key").privateKey,
            rawOrThrow(this.#rsKey, "remote static key"),
          );
          break;
        }
        default:
          throw new Error(`unsupported handshake token ${token}`);
      }
    }

    parts.push(await this.#symmetric.encryptAndHash(payload));
    const message = concat(...parts);
    if (!this.#remaining()) return { message, cipherStates: await this.#finish() };
    return { message };
  }

  /** Reads the next handshake message, returning its payload. */
  async readMessage(message: Bytes): Promise<HandshakeReadResult> {
    if (!this.#remaining()) throw new Error("no handshake message left to read");
    const pattern = this.#messages[this.#index++];
    let offset = 0;

    for (const token of pattern) {
      switch (token) {
        case "e": {
          if (offset + DHLEN > message.length) throw new Error("message too short");
          const raw = message.slice(offset, offset + DHLEN);
          offset += DHLEN;
          this.#reKey = await importPublicKey(raw);
          await this.#symmetric.mixHash(raw);
          break;
        }
        case "s": {
          const length = this.#symmetric.cipher.hasKey() ? DHLEN + 16 : DHLEN;
          if (offset + length > message.length) throw new Error("message too short");
          const ciphertext = message.slice(offset, offset + length);
          offset += length;
          const raw = await this.#symmetric.decryptAndHash(ciphertext);
          if (raw.length !== DHLEN) throw new Error("invalid static key");
          this.#rsRaw = raw;
          this.#rsKey = await importPublicKey(raw);
          break;
        }
        case "ee": {
          const local = rawOrThrow(this.#e, "ephemeral key");
          const remote = rawOrThrow(this.#reKey, "remote ephemeral key");
          await this.#dh(local.privateKey, remote);
          break;
        }
        case "es": {
          if (this.#initiator) {
            await this.#dh(
              rawOrThrow(this.#e, "ephemeral key").privateKey,
              rawOrThrow(this.#rsKey, "remote static key"),
            );
          } else {
            await this.#dh(
              rawOrThrow(this.#s, "static key").privateKey,
              rawOrThrow(this.#reKey, "remote ephemeral key"),
            );
          }
          break;
        }
        case "se": {
          if (this.#initiator) {
            await this.#dh(
              rawOrThrow(this.#s, "static key").privateKey,
              rawOrThrow(this.#reKey, "remote ephemeral key"),
            );
          } else {
            await this.#dh(
              rawOrThrow(this.#e, "ephemeral key").privateKey,
              rawOrThrow(this.#rsKey, "remote static key"),
            );
          }
          break;
        }
        case "ss": {
          await this.#dh(
            rawOrThrow(this.#s, "static key").privateKey,
            rawOrThrow(this.#rsKey, "remote static key"),
          );
          break;
        }
        default:
          throw new Error(`unsupported handshake token ${token}`);
      }
    }

    const payload = await this.#symmetric.decryptAndHash(message.subarray(offset));
    if (!this.#remaining()) return { payload, cipherStates: await this.#finish() };
    return { payload };
  }
}
