/**
 * Image's host: Studio's `configureHost` over carlOS's files and library.
 *
 * When carlOS serves API level 6 and granted `files:pictures`, projects are the
 * person's own folder `Pictures/Projects`: `files.read`, `files.write`,
 * `files.stat`, `files.list`, `files.createFolder`, `files.remove` and
 * `files.rename` are wrapped as the `FilesBackend` Studio reads. The library is
 * `library.list` and `media.pick`. Outside carlOS (a tab), or when those are
 * absent or refused, every seam falls back to the in-memory backend seeded with
 * the demo project (`store.js`) and the small memory library.
 */

import { whenCarlos } from "@carlos/host";
import { configureHost, getLibrary } from "@carlos/studio/host/index.js";
import { MemoryFilesBackend, MemoryLibrary } from "@carlos/studio/host/memory.js";
import { guessMime, kindForExt } from "@carlos/studio/host/assets.js";
import { carlosFiles, extOf, granted, objectOf, servedLevel, textOf } from "@carlos/studio/host/carlos.js";
import { seedDemo } from "./store.js";

/** Studio's root is the person's Pictures folder; its projects are in `Pictures/Projects/<slug>`. */
export const ROOT = "Pictures";
export const MEDIA = "Projects";
const LEVEL = 6;

/** @typedef {{ can: (name: string) => boolean, ready: Promise<unknown>, request: (method: string, args?: unknown[]) => Promise<unknown> }} Carlos */

/** @type {{ ready: Promise<void>, pick: (() => Promise<Array<{ uri: string, kind: string, ext: string, name: string }>>) | null } | null} */
let state = null;

/** @type {import("@carlos/studio/host/types.ts").FilesBackend | null} */
let activeBackend = null;

/**
 * The library Studio reads, over `library.list` and `media.pick`, with the
 * memory library's project-local assets beside it.
 * @param {Carlos | null} carlos
 * @param {boolean} live
 * @param {import("@carlos/studio/host/types.ts").FilesBackend} backend
 * @returns {{ library: import("@carlos/studio/host/types.ts").StudioLibrary, pick: (() => Promise<Array<{ uri: string, kind: string, ext: string, name: string }>>) }}
 */
const libraryFor = (carlos, live, backend) => {
  const memory = new MemoryLibrary(/** @type {MemoryFilesBackend} */ (backend), ROOT);
  /** @type {Map<string, string>} */
  const hashes = new Map();

  /** @param {string} uri @returns {string | null} */
  const hashOfUri = (uri) => {
    const known = hashes.get(uri);
    if (known !== undefined) return known;
    const fromMemory = memory.libraryHashFromUri(uri);
    if (fromMemory !== null) return fromMemory;
    const match = /\/library\/([a-f0-9]+)\b/i.exec(uri) ?? /\/media\/_library\/([a-f0-9]+)\b/i.exec(uri);
    return match ? match[1] : null;
  };

  /** @returns {Promise<import("@carlos/studio/host/types.ts").LibraryItem[]>} */
  const systemItems = async () => {
    if (carlos === null || !live) return [];
    try {
      const answer = objectOf(await carlos.request("library.list", [{ limit: 200 }]));
      const items = Array.isArray(answer["items"]) ? answer["items"] : [];
      return items.map((value) => {
        const item = objectOf(value);
        const hash = textOf(item["hash"]);
        const url = textOf(item["url"]);
        const name = textOf(item["name"]) || textOf(item["title"]) || hash;
        const ext = extOf(name);
        hashes.set(url, hash);
        return {
          uri: url,
          hash,
          name,
          title: textOf(item["title"]) || name,
          kind: textOf(item["kind"]) || kindForExt(ext),
          ext,
          size: typeof item["size"] === "number" ? item["size"] : 0,
          mimeType: textOf(item["mime"]) || guessMime(ext),
          ...(typeof item["width"] === "number" ? { width: item["width"] } : {}),
          ...(typeof item["height"] === "number" ? { height: item["height"] } : {}),
          ...(typeof item["duration"] === "number" ? { duration: item["duration"] } : {}),
        };
      });
    } catch {
      return [];
    }
  };

  /** Copy a picked system asset into the project's media so the project keeps its own bytes. */
  const copyIntoProject = async (/** @type {Record<string, unknown>} */ item) => {
    const url = textOf(item["url"]);
    const name = textOf(item["name"]) || textOf(item["title"]) || "asset";
    if (url === "") return null;
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const ext = extOf(name);
      const file = new File([blob], name.includes(".") ? name : `${name}.${ext}`, { type: blob.type || guessMime(ext) });
      const uri = await memory.importToLibrary(file);
      return { uri, kind: kindForExt(ext), ext, name };
    } catch {
      return null;
    }
  };

  const library = {
    importToLibrary: (/** @type {Blob & { name?: string }} */ file) => memory.importToLibrary(file),
    removeFromLibrary: (/** @type {string} */ hashOrUri) => memory.removeFromLibrary(hashOrUri),
    async mediaItems() {
      const [system, local] = await Promise.all([systemItems(), memory.mediaItems()]);
      return [...system, ...local];
    },
    libraryHashFromUri: hashOfUri,
    async readTranscript(/** @type {string} */ hashOrUri) {
      const hash = hashOfUri(hashOrUri) ?? hashOrUri;
      if (carlos !== null && live && granted(carlos, "library:all")) {
        try {
          const answer = await carlos.request("library.transcript", [{ hash }]);
          if (answer !== null && typeof answer === "object") return answer;
        } catch {
          // fall through to the memory library
        }
      }
      return await memory.readTranscript(hashOrUri);
    },
    importerFor: () => null,
    runImporter: async () => null,
  };

  const pick = async () => {
    if (carlos === null || !live) return [];
    try {
      const answer = objectOf(await carlos.request("media.pick", [{ kinds: ["image"] }]));
      const items = Array.isArray(answer["items"]) ? answer["items"] : [];
      /** @type {Array<{ uri: string, kind: string, ext: string, name: string }>} */
      const out = [];
      for (const value of items) {
        const copied = await copyIntoProject(objectOf(value));
        if (copied !== null) out.push(copied);
      }
      return out;
    } catch {
      return [];
    }
  };

  return { library, pick };
};

/**
 * Configure Studio's host at once over memory, then seed it and, when carlOS
 * offers its files, replace the backend. Answers when the demo is seeded, so
 * the app starts only once a project can be read.
 * @returns {Promise<void>}
 */
const connect = async () => {
  const memory = new MemoryFilesBackend();
  activeBackend = memory;
  const seed = libraryFor(null, false, memory);
  configureHost({ files: memory, root: ROOT, media: MEDIA, config: { title: "Image", folders: [ROOT] }, library: seed.library });
  try {
    await seedDemo(memory, ROOT);
  } catch (error) {
    console.warn("image: the demo project could not be loaded", error);
  }

  const carlos = /** @type {Carlos | null} */ (/** @type {unknown} */ (await whenCarlos()));
  if (carlos === null) return;
  if ((await servedLevel(carlos)) < LEVEL || !granted(carlos, "files:pictures")) return;
  const backend = carlosFiles(carlos);
  activeBackend = backend;
  const live = libraryFor(carlos, true, backend);
  configureHost({ files: backend, root: ROOT, media: MEDIA, config: { title: "Image", folders: [ROOT] }, library: live.library });
  if (state !== null) state.pick = live.pick;
};

/** Configure Studio's host once; answers when the demo is seeded. @returns {Promise<void>} */
export const connectImage = () => {
  if (state !== null) return state.ready;
  state = { ready: Promise.resolve(), pick: null };
  state.ready = connect();
  return state.ready;
};

/**
 * Ask the system's media picker and copy what is picked into the open project.
 * Empty outside carlOS or when it has no picker.
 * @returns {Promise<Array<{ uri: string, kind: string, ext: string, name: string }>>}
 */
export const pickLibrary = async () => {
  await connectImage();
  return state?.pick === null || state === null ? [] : await state.pick();
};

/** The library Studio currently reads, for a caller that needs it directly. */
export const currentLibrary = () => getLibrary();

/** The files backend Studio is writing to, for a caller that needs it (tests, mostly). */
export const currentBackend = () => activeBackend;
