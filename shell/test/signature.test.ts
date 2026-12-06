import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { describe, it } from "node:test";
import { sha256, verifySignature } from "../src/signature.ts";

/** A throwaway RSA key and its signature, made here and never written anywhere. */
const keyPair = generateKeyPairSync("rsa", { modulusLength: 2048 });
const publicKey = keyPair.publicKey.export({ type: "spki", format: "pem" }).toString();
const privateKey = keyPair.privateKey;
const signText = (text: string): string => sign("sha256", Buffer.from(text, "utf8"), privateKey).toString("base64");

describe("signature", () => {
  it("hashes with SHA-256 as lowercase hex", () => {
    assert.equal(sha256(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    assert.equal(sha256("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    assert.equal(sha256(Buffer.from("abc")), sha256("abc"));
  });

  it("accepts the RSA-SHA256 signature of the same bytes", () => {
    const text = JSON.stringify({ base: "https://example.test/", apps: [] });
    assert.equal(verifySignature(text, signText(text), publicKey), true);
    assert.equal(verifySignature(Buffer.from(text, "utf8"), signText(text), publicKey), true);
  });

  it("refuses a changed body, a changed signature, a wrong key and junk", () => {
    const text = "the catalogue";
    const signature = signText(text);
    const other = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const otherPublic = other.publicKey.export({ type: "spki", format: "pem" }).toString();

    assert.equal(verifySignature(text + " ", signature, publicKey), false);
    const changed = Buffer.from(signature, "base64");
    changed[changed.length - 1] = changed[changed.length - 1]! ^ 0xff;
    assert.equal(verifySignature(text, changed.toString("base64"), publicKey), false);
    assert.equal(verifySignature(text, signature, otherPublic), false);
    assert.equal(verifySignature(text, "", publicKey), false);
    assert.equal(verifySignature(text, "not base64 !!", publicKey), false);
    assert.equal(verifySignature(text, signature, "not a key"), false);
  });
});
