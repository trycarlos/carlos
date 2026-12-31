/**
 * Posts' host: Studio's core, controllers and views over the records this app
 * keeps, with media read from the system library.
 *
 * When carlOS serves API level 6 and granted `files:documents`, the workspace
 * is the person's own `Documents/Posts` folder: `files.read`, `files.write`,
 * `files.stat`, `files.list` and `files.remove` are wrapped as the
 * `FilesBackend` Studio reads, its posts at `Documents/Posts/posts/<slug>.md`
 * and accounts at `Documents/Posts/accounts/`, its `Media` folder beside them.
 * Otherwise (a tab, or refused) the app keeps the records itself, in its
 * `file` model. Media is `media.pick` and `library.list`,
 * whose URLs are shown directly. Instagram is the host's provider: with none,
 * every publishing path answers "not connected".
 */

import { whenCarlos } from "@carlos/host";
import { carryOver } from "@carlos/host/carry-over";
import { configureHost } from "@carlos/studio/host/index.js";
import { MemoryLibrary } from "@carlos/studio/host/memory.js";
import { ModelFilesBackend, fileRow } from "@carlos/studio/host/model-files.js";
import { kindForExt } from "@carlos/studio/host/assets.js";
import { carlosFiles, extOf, granted, objectOf, servedLevel, textOf } from "@carlos/studio/host/carlos.js";
import { registerAddresses } from "@carlos/studio/uri.js";
import { instagramProvider } from "@carlos/instagram";
import seriesUnit from "@carlos/studio/units/series.js";
import planningUnit from "@carlos/studio/units/planning.js";
import insightsUnit from "@carlos/studio/units/insights.js";
import file from "../models/file.js";
import { seedDemo } from "./store.js";

/** The workspace's name in Studio's vocabulary while the app keeps the records itself. */
export const ROOT = "Posts";
export const MEDIA = "media";

const LIVE_ROOT = "Documents/Posts";
const LIVE_MEDIA = "Media";
const LEVEL = 6;

registerAddresses(seriesUnit.addresses ?? {});
registerAddresses(planningUnit.addresses ?? {});
registerAddresses(insightsUnit.addresses ?? {});
registerAddresses({
  fixed: [
    { uri: "social://posts", path: "/social" },
    { uri: "social://calendar", path: "/social/calendar" },
    { uri: "social://accounts", path: "/social/accounts" },
    { uri: "social://account/new", path: "/social/account/new" },
  ],
  parameterized: [
    { scheme: "social://post/", route: "/social/post/", param: "id" },
    { scheme: "social://account/", route: "/social/account/", param: "id" },
  ],
});

/** @typedef {{ can: (name: string) => boolean, ready: Promise<unknown>, request: (method: string, args?: unknown[]) => Promise<unknown> }} Carlos */

/** @type {{ ready: Promise<void>, pick: (() => Promise<Array<{ uri: string, kind: string, ext: string, name: string }>>) | null } | null} */
let state = null;

/**
 * The library Studio reads: the system's rows over `library.list`, and the
 * app's own small content-addressed store beside them for an imported file.
 * @param {Carlos | null} carlos
 * @param {import("@carlos/studio/host/types.ts").FilesBackend} backend
 * @param {string} root
 * @returns {{ library: import("@carlos/studio/host/types.ts").StudioLibrary, pick: () => Promise<Array<{ uri: string, kind: string, ext: string, name: string }>> }}
 */
const libraryFor = (carlos, backend, root) => {
  const memory = new MemoryLibrary(/** @type {import("@carlos/studio/host/memory.js").MemoryFilesBackend} */ (/** @type {unknown} */ (backend)), root);
  /** @type {Map<string, string>} */
  const hashes = new Map();

  /** @param {string} uri @returns {string | null} */
  const hashOfUri = (uri) => {
    const known = hashes.get(uri);
    if (known !== undefined) return known;
    try {
      const fromMemory = memory.libraryHashFromUri(uri);
      if (fromMemory !== null) return fromMemory;
    } catch {
    }
    const match = /\/library\/([a-f0-9]+)\b/i.exec(uri);
    return match ? match[1] : null;
  };

  /** @returns {Promise<import("@carlos/studio/host/types.ts").LibraryItem[]>} */
  const systemItems = async () => {
    if (carlos === null) return [];
    try {
      const answer = objectOf(await carlos.request("library.list", [{ limit: 300 }]));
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
          mimeType: textOf(item["mime"]),
          ...(typeof item["width"] === "number" ? { width: item["width"] } : {}),
          ...(typeof item["height"] === "number" ? { height: item["height"] } : {}),
          ...(typeof item["duration"] === "number" ? { duration: item["duration"] } : {}),
        };
      });
    } catch {
      return [];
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
    async readTranscript() {
      return null;
    },
    importerFor: () => null,
    runImporter: async () => null,
  };

  const pick = async () => {
    if (carlos === null) return [];
    try {
      const answer = objectOf(await carlos.request("media.pick", [{ kinds: ["image", "video"] }]));
      const items = Array.isArray(answer["items"]) ? answer["items"] : [];
      /** @type {Array<{ uri: string, kind: string, ext: string, name: string }>} */
      const out = [];
      for (const value of items) {
        const item = objectOf(value);
        const uri = textOf(item["url"]);
        if (uri === "") continue;
        const name = textOf(item["name"]) || textOf(item["title"]) || "asset";
        const ext = extOf(name);
        out.push({ uri, kind: textOf(item["kind"]) || kindForExt(ext), ext, name });
      }
      return out;
    } catch {
      return [];
    }
  };

  return { library, pick };
};

/** The files Posts keeps itself, starting with what an earlier version left, else the demo. */
export const ownFiles = () =>
  new ModelFilesBackend({
    prepare: async (files) => {
      await carryOver({ database: "posts", store: "files", model: file, toRow: fileRow });
      await seedDemo(files, ROOT);
    },
  });

/** @returns {Promise<void>} */
const connect = async () => {
  const backend = ownFiles();
  const seed = libraryFor(null, backend, ROOT);
  configureHost({ files: backend, root: ROOT, media: MEDIA, config: { title: "Posts", folders: [ROOT] }, library: seed.library, social: { providers: { instagram: instagramProvider() } } });

  const carlos = /** @type {Carlos | null} */ (/** @type {unknown} */ (await whenCarlos()));
  if (carlos === null) return;
  if ((await servedLevel(carlos)) < LEVEL || !granted(carlos, "files:documents")) return;
  const documents = carlosFiles(carlos);
  const live = libraryFor(carlos, documents, LIVE_ROOT);
  configureHost({ files: documents, root: LIVE_ROOT, media: LIVE_MEDIA, config: { title: "Posts", folders: [LIVE_ROOT] }, library: live.library, social: { providers: { instagram: instagramProvider() } } });
  if (state !== null) state.pick = live.pick;
};

/** Configure Posts' host once and seed the demo. @returns {Promise<void>} */
export const connectPosts = () => {
  if (state !== null) return state.ready;
  state = { ready: Promise.resolve(), pick: null };
  state.ready = connect();
  return state.ready;
};

/**
 * Ask the system's library for media. Empty outside carlOS or with no sheet.
 * @returns {Promise<Array<{ uri: string, kind: string, ext: string, name: string }>>}
 */
export const pickLibrary = async () => {
  await connectPosts();
  return state === null || state.pick === null ? [] : await state.pick();
};
