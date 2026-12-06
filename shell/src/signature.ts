/**
 * @file Signature checking for what carlOS installs: the catalogue and its bundles are signed with
 * carlOS's package key, and this is the one place that decides how a signature is checked. The
 * backend is compiled for the phone by scriptc, whose `node:crypto` signs and verifies RSA PKCS#1
 * v1.5 over SHA-1 and SHA-2 (`crypto.verify` and `createVerify`, scriptc 0.4.2 and up), so the
 * check is `node:crypto`'s: no `openssl` process is needed on the phone.
 */
import { createHash, createVerify } from "node:crypto";

/** The SHA-256 of `data` as lowercase hex: the digest the catalogue lists for a file. */
export const sha256 = (data: string | Buffer): string => createHash("sha256").update(data).digest("hex");

/**
 * Whether `signature` (base64, as `scripts/sign-catalogue` prints it) is the RSA-SHA256 signature
 * of `data` under `publicKeyPem`. A malformed signature or key is a refusal, never a throw.
 */
export const verifySignature = (data: string | Buffer, signature: string, publicKeyPem: string): boolean => {
  try {
    const bytes = Buffer.from(signature.trim(), "base64");
    if (bytes.length === 0) return false;
    const verifier = createVerify("sha256");
    verifier.update(data);
    return verifier.verify(publicKeyPem, bytes);
  } catch {
    return false;
  }
};
