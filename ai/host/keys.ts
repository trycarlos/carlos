/**
 * @file The host's own key and its home on disk. The X25519 static key is made at first start and
 * kept in `~/.config/carlos-ai-host/host-key.json` as PKCS#8 base64 (private) and raw base64
 * (public), the directory 0700 and the file 0600. It is never printed.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  decodeBase64,
  encodeBase64,
  exportPublicKey,
  generateKeyPair,
  importPublicKey,
  type KeyPair,
} from "@carlos/pair";

/** The default config directory: `~/.config/carlos-ai-host`. */
export const defaultConfigDir = (): string => join(homedir(), ".config", "carlos-ai-host");

interface HostKeyFile {
  privateKey: string;
  publicKey: string;
}

const isHostKeyFile = (value: unknown): value is HostKeyFile => {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record["privateKey"] === "string" && typeof record["publicKey"] === "string";
};

const importHostKey = async (file: HostKeyFile): Promise<KeyPair> => {
  const privateKey = await globalThis.crypto.subtle.importKey(
    "pkcs8",
    decodeBase64(file.privateKey),
    { name: "X25519" },
    true,
    ["deriveBits"],
  );
  const publicKey = await importPublicKey(decodeBase64(file.publicKey));
  return { privateKey, publicKey };
};

const createHostKey = async (path: string): Promise<KeyPair> => {
  const pair = await generateKeyPair(true);
  const pkcs8 = await globalThis.crypto.subtle.exportKey("pkcs8", pair.privateKey);
  const publicBytes = await exportPublicKey(pair.publicKey);
  const file: HostKeyFile = {
    privateKey: encodeBase64(new Uint8Array(pkcs8)),
    publicKey: encodeBase64(publicBytes),
  };
  writeFileSync(path, JSON.stringify(file) + "\n", { mode: 0o600 });
  chmodSync(path, 0o600);
  return pair;
};

/** Read the host's key, creating it on first start. */
export const loadOrCreateHostKey = async (configDir: string): Promise<KeyPair> => {
  mkdirSync(configDir, { recursive: true, mode: 0o700 });
  chmodSync(configDir, 0o700);
  const path = join(configDir, "host-key.json");
  if (!existsSync(path)) return createHostKey(path);
  chmodSync(path, 0o600);
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!isHostKeyFile(parsed)) throw new Error("the host's key file is malformed");
  return importHostKey(parsed);
};
