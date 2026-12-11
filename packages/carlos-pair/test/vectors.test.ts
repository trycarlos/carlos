/**
 * @file Replays the official Noise test vectors for `Noise_XX_25519_AESGCM_SHA256`,
 * `Noise_KK_25519_AESGCM_SHA256` and `Noise_IK_25519_AESGCM_SHA256`, checking every handshake
 * ciphertext, the handshake hash and the transport messages after split.
 *
 * The vectors are the psk-free entries for those three protocol names, copied from
 * https://raw.githubusercontent.com/haskell-cryptography/cacophony/master/vectors/cacophony.txt
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  HandshakeState,
  importPrivateKey,
} from "../noise.ts";
import type { CipherState, HandshakePattern } from "../noise.ts";
import type { Bytes } from "../bytes.ts";

interface VectorMessage {
  payload: string;
  ciphertext: string;
}

interface Vector {
  protocol_name: string;
  init_prologue: string;
  init_static: string;
  init_ephemeral: string;
  init_remote_static?: string;
  resp_prologue: string;
  resp_static: string;
  resp_ephemeral: string;
  resp_remote_static?: string;
  handshake_hash: string;
  messages: VectorMessage[];
}

interface VectorFile {
  source: string;
  vectors: Vector[];
}

const file = JSON.parse(
  readFileSync(new URL("./vectors.json", import.meta.url), "utf8"),
) as VectorFile;

const bytes = (hex: string): Bytes => new Uint8Array(Buffer.from(hex, "hex"));
const hex = (value: Bytes): string => Buffer.from(value).toString("hex");

const patternOf = (vector: Vector): HandshakePattern => {
  if (vector.protocol_name.includes("_XX_")) return "XX";
  if (vector.protocol_name.includes("_KK_")) return "KK";
  if (vector.protocol_name.includes("_IK_")) return "IK";
  throw new Error(`unexpected protocol ${vector.protocol_name}`);
};

describe("Noise vectors", () => {
  assert.equal(file.vectors.length, 3);

  for (const vector of file.vectors) {
    it(vector.protocol_name, async () => {
      const pattern = patternOf(vector);
      const prologue = bytes(vector.init_prologue);

      const initStatic = await importPrivateKey(bytes(vector.init_static));
      const respStatic = await importPrivateKey(bytes(vector.resp_static));
      const initEphemeral = await importPrivateKey(bytes(vector.init_ephemeral));
      const respEphemeral = await importPrivateKey(bytes(vector.resp_ephemeral));

      const initiator = await HandshakeState.create({
        pattern,
        initiator: true,
        prologue,
        s: initStatic,
        e: initEphemeral,
        rs: vector.init_remote_static ? bytes(vector.init_remote_static) : undefined,
      });
      const responder = await HandshakeState.create({
        pattern,
        initiator: false,
        prologue,
        s: respStatic,
        e: respEphemeral,
        rs: vector.resp_remote_static ? bytes(vector.resp_remote_static) : undefined,
      });

      const handshakeMessages = pattern === "XX" ? 3 : 2;
      let initiatorSplit: [CipherState, CipherState] | undefined;
      let responderSplit: [CipherState, CipherState] | undefined;

      for (let index = 0; index < handshakeMessages; index++) {
        const expected = vector.messages[index];
        const payload = bytes(expected.payload);

        if (index % 2 === 0) {
          const written = await initiator.writeMessage(payload);
          assert.equal(hex(written.message), expected.ciphertext, `message ${index} ciphertext`);
          if (written.cipherStates) initiatorSplit = written.cipherStates;
          const read = await responder.readMessage(written.message);
          assert.equal(hex(read.payload), expected.payload, `message ${index} payload`);
          if (read.cipherStates) responderSplit = read.cipherStates;
        } else {
          const written = await responder.writeMessage(payload);
          assert.equal(hex(written.message), expected.ciphertext, `message ${index} ciphertext`);
          if (written.cipherStates) responderSplit = written.cipherStates;
          const read = await initiator.readMessage(written.message);
          assert.equal(hex(read.payload), expected.payload, `message ${index} payload`);
          if (read.cipherStates) initiatorSplit = read.cipherStates;
        }
      }

      assert.ok(initiatorSplit, "initiator split");
      assert.ok(responderSplit, "responder split");
      assert.equal(hex(initiator.getHandshakeHash()), vector.handshake_hash, "initiator hash");
      assert.equal(hex(responder.getHandshakeHash()), vector.handshake_hash, "responder hash");

      for (let index = handshakeMessages; index < vector.messages.length; index++) {
        const expected = vector.messages[index];
        const payload = bytes(expected.payload);
        const initiatorSends = index % 2 === 0;
        const sending: CipherState = initiatorSends ? initiatorSplit![0] : responderSplit![1];
        const receiving: CipherState = initiatorSends ? responderSplit![0] : initiatorSplit![1];

        const ciphertext: Bytes = await sending.encryptWithAd(new Uint8Array(0), payload);
        assert.equal(hex(ciphertext), expected.ciphertext, `transport ${index} ciphertext`);
        const opened: Bytes = await receiving.decryptWithAd(new Uint8Array(0), ciphertext);
        assert.equal(hex(opened), expected.payload, `transport ${index} payload`);
      }
    });
  }
});
