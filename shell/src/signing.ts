/**
 * @file The signature on the game saves and progress carlOS writes. Each file is signed with an
 * HMAC-SHA256 keyed by a per-device secret the backend keeps in its state folder; the game never
 * sees the key. The signature covers the app's id, the file's kind and the exact data text, and is
 * checked in constant time. A file edited by hand in Files fails the check, but is still answered:
 * the person's files are theirs.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The HMAC-SHA256 of the parts, as lowercase hex. Each part is followed by a NUL, so the app id,
 * the kind and the data cannot run into each other; a JSON text never holds a literal NUL.
 * @param {Buffer} key
 * @param {string[]} parts
 * @returns {string}
 */
export const sign = (key: Buffer, parts: string[]): string => {
  const hmac = createHmac("sha256", key);
  for (const part of parts) {
    hmac.update(part, "utf8");
    hmac.update("\u0000", "utf8");
  }
  return hmac.digest("hex");
};

/**
 * Whether `mac` is the signature of the parts under `key`, compared in constant time. A malformed
 * signature is a mismatch, never a throw.
 * @param {Buffer} key
 * @param {string[]} parts
 * @param {string} mac
 * @returns {boolean}
 */
export const verify = (key: Buffer, parts: string[], mac: string): boolean => {
  const given = Buffer.from(mac, "hex");
  const expected = Buffer.from(sign(key, parts), "hex");
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
};
