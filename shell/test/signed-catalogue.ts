/**
 * @file Signed test catalogues: a throwaway RSA key pair, a catalogue signed with it, and bundle
 * files bound by their sha256, so the end-to-end tests use the Store the way a phone's signed
 * catalogue does. The public key is written to a temp file for the Store's `publicKey`, the
 * signature is the base64 RSA-SHA256 of the exact catalogue bytes served at `CATALOGUE_URL`, and
 * `filesHash` is the sha256 of the bundle's `files.json` body.
 */
import { createHash, createSign, generateKeyPairSync } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** The SHA-256 of `data` as lowercase hex, the digest the catalogue and files.json carry. */
export const sha256 = (data: string | Buffer): string => createHash("sha256").update(data).digest("hex");

export interface BundleFile {
  path: string;
  body: string | Buffer;
}

/** A bundle's files.json body, every file bound by its size and sha256. */
export const filesJsonOf = (version: string, files: BundleFile[]): string =>
  JSON.stringify({
    version,
    files: files.map((file) => ({
      path: file.path,
      size: Buffer.byteLength(file.body),
      sha256: sha256(file.body),
    })),
  });

/** An app record with the catalogue's `filesHash`: the sha256 of the bundle's files.json body. */
export const recordWithFilesHash = (record: Record<string, unknown>, filesJson: string): Record<string, unknown> => ({
  ...record,
  filesHash: sha256(filesJson),
});

export interface SignedCatalogue {
  /** The exact catalogue bytes served at `CATALOGUE_URL`. */
  text: string;
  /** The base64 RSA-SHA256 signature served at `CATALOGUE_URL + ".sig"`. */
  signature: string;
  /** The throwaway public key's PEM file, to pass as the Store's `publicKey`. */
  publicKey: string;
  dispose: () => void;
}

/** Sign a catalogue with a throwaway key pair, and write its public key to a temp file. */
export const signedCatalogue = (catalogue: unknown): SignedCatalogue => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-signed-catalogue-"));
  const publicKey = join(dir, "package.rsa.pub");
  const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
  writeFileSync(publicKey, keys.publicKey.export({ type: "spki", format: "pem" }));
  const text = JSON.stringify(catalogue);
  const signer = createSign("sha256");
  signer.update(text);
  const signature = signer.sign(keys.privateKey).toString("base64");
  return {
    text,
    signature,
    publicKey,
    dispose: () => rmSync(dir, { recursive: true, force: true }),
  };
};
