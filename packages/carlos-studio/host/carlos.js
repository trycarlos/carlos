/**
 * The one `FilesBackend` over carlOS's `files.*`, and the two answers every
 * creator app asks of the client before it uses them: the API level carlOS
 * serves and whether it granted a permission.
 *
 * Video, Image and Posts share this: each names its own root and media folder,
 * wraps `files.read`, `files.write`, `files.stat`, `files.list` and
 * `files.remove` here, and calls `configureHost` with the result.
 */

import { guessMime } from "./assets.js";

/** @import { FileEntry, FilesBackend } from "./types.ts" */

/** @typedef {{ can: (name: string) => boolean, ready: Promise<unknown>, request: (method: string, args?: unknown[], options?: { timeoutMs?: number }) => Promise<unknown> }} Carlos */

/** How long a file's bytes may take to cross to carlOS and back: a render's MP4 is tens of megabytes, past the rpc's five seconds. */
const BYTES_TIMEOUT_MS = 120_000;
/** A Blob larger than this is written in parts of this size (carlOS takes at most 16 MiB a write). */
const PART_BYTES = 8 * 1024 * 1024;

/** An upload's id: sixteen hex digits. @returns {string} */
const uploadId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((byte) => byte.toString(16).padStart(2, "0")).join("");

/** @param {unknown} value @returns {Record<string, unknown>} */
export const objectOf = (value) => (typeof value === "object" && value !== null && !Array.isArray(value) ? /** @type {Record<string, unknown>} */ (value) : {});

/** @param {unknown} value @returns {string} */
export const textOf = (value) => (typeof value === "string" ? value : "");

/** @param {string} name @returns {string} */
export const extOf = (name) => /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? "bin";

/** @param {Uint8Array} bytes @returns {string} */
export const base64Of = (bytes) => {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text);
};

/** @param {string} value @returns {Uint8Array} */
export const bytesOf = (value) => {
  const text = atob(value);
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) bytes[index] = text.charCodeAt(index);
  return bytes;
};

/** The API level carlOS serves, or 0. @param {Carlos} carlos @returns {Promise<number>} */
export const servedLevel = async (carlos) => {
  try {
    const info = objectOf(await carlos.ready);
    const level = info["served"];
    return typeof level === "number" ? level : 0;
  } catch {
    return 0;
  }
};

/** @param {Carlos} carlos @param {string} name @returns {boolean} */
export const granted = (carlos, name) => {
  try {
    return carlos.can(name);
  } catch {
    return false;
  }
};

/**
 * A `FilesBackend` over carlOS's `files.*`.
 * @param {Carlos} carlos
 * @returns {FilesBackend}
 */
export const carlosFiles = (carlos) => ({
  /** @param {string} path */
  async read(path) {
    try {
      const answer = objectOf(await carlos.request("files.read", [{ path, as: "text" }]));
      return typeof answer["text"] === "string" ? answer["text"] : null;
    } catch {
      return null;
    }
  },
  /** @param {string} path */
  async readBlob(path) {
    try {
      const stat = objectOf(await carlos.request("files.stat", [{ path }]));
      const size = typeof stat["size"] === "number" ? stat["size"] : 0;
      if (size > PART_BYTES) {
        /** @type {BlobPart[]} */
        const parts = [];
        for (let offset = 0; offset < size; offset += PART_BYTES) {
          const answer = objectOf(await carlos.request("files.read", [{ path, as: "bytes", range: { offset, length: PART_BYTES } }], { timeoutMs: BYTES_TIMEOUT_MS }));
          parts.push(/** @type {ArrayBuffer} */ (bytesOf(textOf(answer["data"])).buffer));
        }
        return new Blob(parts, { type: guessMime(extOf(path)) });
      }
      const answer = objectOf(await carlos.request("files.read", [{ path, as: "bytes" }], { timeoutMs: BYTES_TIMEOUT_MS }));
      const data = textOf(answer["data"]);
      if (data === "") return null;
      const bytes = bytesOf(data);
      return new Blob([/** @type {ArrayBuffer} */ (bytes.buffer)], { type: guessMime(extOf(path)) });
    } catch {
      return null;
    }
  },
  /** @param {string} path @param {string | Blob} content */
  async write(path, content) {
    if (typeof content === "string") await carlos.request("files.write", [{ path, text: content }]);
    else if (content.size <= PART_BYTES) await carlos.request("files.write", [{ path, data: base64Of(new Uint8Array(await content.arrayBuffer())) }], { timeoutMs: BYTES_TIMEOUT_MS });
    else {
      const id = uploadId();
      const parts = Math.ceil(content.size / PART_BYTES);
      for (let index = 0; index < parts; index += 1) {
        const slice = content.slice(index * PART_BYTES, (index + 1) * PART_BYTES);
        const data = base64Of(new Uint8Array(await slice.arrayBuffer()));
        await carlos.request("files.write", [{ path, data, part: { id, index, last: index === parts - 1 } }], { timeoutMs: BYTES_TIMEOUT_MS });
      }
    }
  },
  /** @param {string} path */
  async delete(path) {
    await carlos.request("files.remove", [path]);
  },
  /** @param {string} dir @returns {Promise<FileEntry[]>} */
  async list(dir) {
    let answer;
    try {
      answer = objectOf(await carlos.request("files.list", [dir]));
    } catch (error) {
      if (error instanceof Error && error.message.includes("no such folder")) return [];
      throw error;
    }
    const entries = Array.isArray(answer["entries"]) ? answer["entries"] : [];
    return entries.map((value) => {
      const entry = objectOf(value);
      const name = textOf(entry["name"]);
      const folder = entry["kind"] === "folder";
      return {
        path: `${dir.replace(/\/+$/, "")}/${name}`,
        name,
        kind: folder ? /** @type {"dir"} */ ("dir") : /** @type {"file"} */ ("file"),
        size: typeof entry["size"] === "number" ? entry["size"] : 0,
        modified: typeof entry["modified"] === "number" ? entry["modified"] : 0,
      };
    });
  },
  /** @param {string} path */
  async exists(path) {
    try {
      return (await carlos.request("files.stat", [{ path }])) !== null;
    } catch {
      return false;
    }
  },
});
