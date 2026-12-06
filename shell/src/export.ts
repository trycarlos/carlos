/**
 * @file Export and import of the person's data: the models' JSON Lines files, as a tar the person
 * keeps in Downloads. It leaves out the browser profile (sites' logins stay on the phone) and the
 * home folders (those are files the person already has). The tar is written and read here rather
 * than through busybox's tar, so the archive's names are checked before anything is restored and
 * the code runs the same under node in a test; with a passphrase it is encrypted with
 * aes-256-gcm, the key made from the passphrase with scrypt (both are in scriptc's node:crypto).
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { asyncMethod, defineService, method, type Service } from "../host/service.ts";
import { restart } from "./session.ts";

/** Every model whose file the export carries, by its file's name in the models' folder. */
export const STORE_FILES = [
  "album",
  "call",
  "contact",
  "conversation",
  "duty",
  "installed",
  "message",
  "photo",
  "project",
  "setting",
  "task",
  "track",
] as const;

/** The names an archive may hold and an import may write: `db/<model>.jsonl`, nothing else. */
export const ARCHIVE_NAMES: readonly string[] = STORE_FILES.map((name) => "db/" + name + ".jsonl");

/** The state folder as `shell/backend.ts` learns it: `--state`, else beside the browser profile. */
export const stateDirOf = (userDataDir: string): string => {
  const at = process.argv.indexOf("--state");
  const given = at >= 0 ? process.argv[at + 1] ?? "" : "";
  return given.length > 0 ? given : dirname(userDataDir);
};

const BLOCK = 512;
const NAME_LIMIT = 100;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const MAGIC = Buffer.from("carlos-export-1\n", "utf8");
const EXPORT_NAME = /^carlos-export-[0-9A-Za-z._-]+\.tar(\.enc)?$/;

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const ascii = (buffer: Buffer, offset: number, length: number, text: string): void => {
  buffer.write(text.slice(0, length), offset, length, "utf8");
};

const octal = (value: number, length: number): string => value.toString(8).padStart(length - 1, "0") + "\0";

const padded = (size: number): number => Math.ceil(size / BLOCK) * BLOCK;

const headerOf = (name: string, size: number): Buffer => {
  const block = Buffer.alloc(BLOCK);
  ascii(block, 0, NAME_LIMIT, name);
  ascii(block, 100, 8, octal(0o644, 8));
  ascii(block, 108, 8, octal(0, 8));
  ascii(block, 116, 8, octal(0, 8));
  ascii(block, 124, 12, octal(size, 12));
  ascii(block, 136, 12, octal(0, 12));
  block.fill(0x20, 148, 156);
  ascii(block, 156, 1, "0");
  ascii(block, 257, 6, "ustar\0");
  ascii(block, 263, 2, "00");
  let sum = 0;
  for (const byte of block) sum += byte;
  ascii(block, 148, 8, sum.toString(8).padStart(6, "0") + "\0 ");
  return block;
};

/** A tar of the named files, each a regular file, with the two zero blocks that end it. */
export const tarOf = (files: readonly { name: string; data: Buffer }[]): Buffer => {
  const blocks: Buffer[] = [];
  for (const file of files) {
    if (Buffer.byteLength(file.name) > NAME_LIMIT) throw new Error("the archive name " + file.name + " is too long");
    blocks.push(headerOf(file.name, file.data.length));
    blocks.push(file.data);
    const pad = padded(file.data.length) - file.data.length;
    if (pad > 0) blocks.push(Buffer.alloc(pad));
  }
  blocks.push(Buffer.alloc(BLOCK * 2));
  return Buffer.concat(blocks);
};

const textAt = (block: Buffer, offset: number, length: number): string => {
  const field = block.subarray(offset, offset + length);
  const end = field.indexOf(0);
  return (end >= 0 ? field.subarray(0, end) : field).toString("utf8");
};

const numberAt = (block: Buffer, offset: number, length: number): number => {
  const text = textAt(block, offset, length).trim();
  if (!/^[0-7]+$/.test(text)) return -1;
  return parseInt(text, 8);
};

/** The regular files an archive holds; a path outside the format, a symbolic link or a cut-short file is refused. */
export const untar = (buffer: Buffer): { name: string; data: Buffer }[] => {
  const files: { name: string; data: Buffer }[] = [];
  let offset = 0;
  while (offset + BLOCK <= buffer.length) {
    const block = buffer.subarray(offset, offset + BLOCK);
    if (block.every((byte) => byte === 0)) break;
    const name = textAt(block, 0, NAME_LIMIT);
    const type = block[156];
    const size = numberAt(block, 124, 12);
    const stored = numberAt(block, 148, 8);
    if (name.length === 0 || type === undefined || (type !== 0 && type !== 0x30)) throw new Error("the archive holds something that is not a file");
    if (size < 0 || stored < 0) throw new Error("the archive has a file with no size");
    let sum = 0;
    for (let index = 0; index < BLOCK; index++) sum += index >= 148 && index < 156 ? 0x20 : (block[index] ?? 0);
    if (sum !== stored) throw new Error("the archive is damaged");
    const start = offset + BLOCK;
    const end = start + size;
    if (end > buffer.length) throw new Error("the archive ends in the middle of " + name);
    files.push({ name, data: Buffer.from(buffer.subarray(start, end)) });
    offset = start + padded(size);
  }
  return files;
};

/** Encrypt a tar with a key made from the passphrase: magic, salt, IV, tag, then the ciphertext. */
export const encryptArchive = (data: Buffer, passphrase: string): Buffer => {
  const salt = randomBytes(SALT_LENGTH);
  const iv = randomBytes(IV_LENGTH);
  const key = scryptSync(passphrase, salt, 32);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), body]);
};

/** Whether these bytes are an encrypted export, which needs its passphrase before it can be read. */
export const isEncrypted = (data: Buffer): boolean => data.length >= MAGIC.length && data.subarray(0, MAGIC.length).equals(MAGIC);

/** Decrypt an encrypted export; a wrong passphrase or a changed byte throws. */
export const decryptArchive = (data: Buffer, passphrase: string): Buffer => {
  if (!isEncrypted(data)) return data;
  const start = MAGIC.length;
  if (data.length < start + SALT_LENGTH + IV_LENGTH + TAG_LENGTH) throw new Error("the export is incomplete");
  const salt = data.subarray(start, start + SALT_LENGTH);
  const iv = data.subarray(start + SALT_LENGTH, start + SALT_LENGTH + IV_LENGTH);
  const tag = data.subarray(start + SALT_LENGTH + IV_LENGTH, start + SALT_LENGTH + IV_LENGTH + TAG_LENGTH);
  const body = data.subarray(start + SALT_LENGTH + IV_LENGTH + TAG_LENGTH);
  try {
    const decipher = createDecipheriv("aes-256-gcm", scryptSync(passphrase, salt, 32), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]);
  } catch {
    throw new Error("the passphrase is wrong, or the file is damaged");
  }
};

/** A safe export file name: the one carlOS wrote, with no folder in it. */
export const exportNameOf = (name: string): string | null => (EXPORT_NAME.test(name) ? name : null);

export interface ExportOptions {
  /** The folder the models' `db` folder is in. */
  stateDir: string;
  /** The person's Downloads, where an export lands and an import is chosen. */
  downloads: string;
  now?: () => Date;
  /** How the session ends after an import; tests answer without asking logind. */
  restart?: () => Promise<boolean>;
}

export class Export {
  stateDir: string;
  downloads: string;
  private now: () => Date;
  private end: () => Promise<boolean>;

  constructor(options: ExportOptions) {
    this.stateDir = options.stateDir;
    this.downloads = options.downloads;
    this.now = options.now ?? (() => new Date());
    this.end = options.restart ?? (() => restart());
  }

  private storeFile(name: string): string {
    return join(this.stateDir, "db", name + ".jsonl");
  }

  /** Every `carlos-export-*.tar` and `.tar.enc` in Downloads, newest name last. */
  files(): string[] {
    let names: string[];
    try {
      names = readdirSync(this.downloads);
    } catch {
      return [];
    }
    return names.filter((name) => exportNameOf(name) !== null).sort();
  }

  /** Save the person's data into Downloads, encrypted when a passphrase is given; answers the file name. */
  save(passphrase: string): string {
    const files: { name: string; data: Buffer }[] = [];
    for (const model of STORE_FILES) {
      const path = this.storeFile(model);
      if (existsSync(path)) files.push({ name: "db/" + model + ".jsonl", data: readFileSync(path) });
    }
    const tar = tarOf(files);
    const encrypted = passphrase.length > 0;
    const date = this.now().toISOString().slice(0, 10);
    const name = "carlos-export-" + date + ".tar" + (encrypted ? ".enc" : "");
    mkdirSync(this.downloads, { recursive: true });
    writeFileSync(join(this.downloads, name), encrypted ? encryptArchive(tar, passphrase) : tar);
    return name;
  }

  /**
   * Replace the stores with the export's, then end the session so the backend opens them anew. An
   * archive with a name carlOS does not keep (`..`, an absolute path, another file) is refused
   * whole, before anything on disk changes.
   */
  async restore(name: string, passphrase: string): Promise<boolean> {
    const file = exportNameOf(name);
    if (file === null) throw new Error("that is not a carlOS export");
    let raw: Buffer;
    try {
      raw = readFileSync(join(this.downloads, file));
    } catch (error) {
      throw new Error("could not read " + file + ": " + messageOf(error));
    }
    const entries = untar(decryptArchive(raw, passphrase));
    const seen = new Set<string>();
    for (const entry of entries) {
      if (!ARCHIVE_NAMES.includes(entry.name)) throw new Error("the archive holds " + entry.name + ", which carlOS does not keep");
      if (seen.has(entry.name)) throw new Error("the archive holds " + entry.name + " twice");
      seen.add(entry.name);
    }
    const folder = join(this.stateDir, "db");
    mkdirSync(folder, { recursive: true });
    for (const model of STORE_FILES) rmSync(this.storeFile(model), { force: true });
    for (const entry of entries) writeFileSync(join(this.stateDir, entry.name), entry.data);
    return this.end();
  }
}

export const exportService = (exporter: Export): Service =>
  defineService({
    name: "export",
    methods: [
      method("exportData", ["string"], (args) => exporter.save(args.str(0))),
      method("exportFiles", [], () => exporter.files()),
      asyncMethod("importData", ["string", "string"], (args) => exporter.restore(args.str(0), args.str(1))),
    ],
    events: [],
  });
