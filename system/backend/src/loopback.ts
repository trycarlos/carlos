/**
 * @file Serve the shell and the apps on loopback: the shell's page and light's client at the root,
 * each installed Light app's bundle on `<id>.apps.localhost`, the camera's and music's streams, and
 * each app's `/.carlos/` assets. Its manifest route (`/.well-known/manifest.webmanifest`) stays in
 * the server: Chromium's developer-mode installer looks there for the shell's Isolated Web App.
 * Only Gallery may POST a request to open a granted original; otherwise only GET and HEAD are
 * answered. With the lock's check given, a request is answered only when what answers it is marked
 * for the lock or identity says unlocked, on arrival and again before the reply.
 */
import { closeSync, existsSync, openSync, readFileSync, readSync, realpathSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { App, bytes, json, stream, text, type Context, type Reply } from "@lightstart/server";
import { mimeOf, extensionOf } from "@lightstart/server/mime";
import { serve, type NodeServer } from "@lightstart/server/node";
import { Static } from "@lightstart/server/static";
import { whileLocked } from "@carlos/models/while-locked.ts";
import { BOUNDARY, type Camera } from "./camera.ts";
import type { Library } from "./library.ts";
import type { LockGate } from "./lock-gate.ts";
import { openOriginal } from "./native-player.ts";
import type { Music } from "./music.ts";
import { conversionFor, playableFor, setPlayable, type Playable, type PlayableStatus } from "./playable.ts";

/** What an app host needs to serve an installed Light app's bundle. */
export interface LightApps {
  /** The state folder where `apps/<id>/<version>/` and `apps/<id>/current` live. */
  dir: string;
  /** A read-only system folder, each `<id>/<version>/` and `<id>/current`; tried first, since a system app is carlOS's own and a copy in the state folder is only one kept from before it was built in. */
  systemDir?: string;
  /** Whether `id` names an installed Light app with a current version on disk. */
  installed: (id: string) => boolean;
}

let lightApps: LightApps | null = null;
let mediaLibrary: Library | null = null;

/** Give the loopback server the Store's app folder and lookup, wired from backend.ts. */
export const setLightApps = (apps: LightApps | null): void => {
  lightApps = apps;
};

/** Give the loopback server the media library whose granted items it streams, wired from backend.ts. */
export const setMediaLibrary = (library: Library | null): void => {
  mediaLibrary = library;
};

export { setPlayable };

const APP_HOST = /^[a-z0-9-]{1,40}$/;

/** The id in `Host: <id>.apps.localhost:<port>`, or "" for any other host. */
const appIdOf = (host: string, port: number): string => {
  const suffix = ".apps.localhost:" + String(port);
  if (!host.endsWith(suffix)) return "";
  const id = host.slice(0, host.length - suffix.length);
  return APP_HOST.test(id) ? id : "";
};

/** A path inside a bundle: no leading "/", no empty, "." or ".." segment, no "\\" or NUL. */
const bundlePathOf = (path: string): string | null => {
  if (path.length === 0 || path.includes("\0") || path.includes("\\") || path.startsWith("/")) return null;
  for (const part of path.split("/")) {
    if (part.length === 0 || part === "." || part === "..") return null;
  }
  return path;
};

const isFile = (path: string): boolean => {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
};

const isDir = (path: string): boolean => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

/** A bundle's current folder: the system folder first, then the state folder. */
const currentFolder = (apps: LightApps, id: string): string | null => {
  if (apps.systemDir !== undefined && apps.systemDir.length > 0) {
    const systemRoot = join(apps.systemDir, id);
    const systemVersion = readTextFile(join(systemRoot, "current")).trim();
    if (bundlePathOf(systemVersion) !== null && isDir(join(systemRoot, systemVersion))) {
      return join(systemRoot, systemVersion);
    }
  }
  const stateRoot = join(apps.dir, "apps", id);
  const stateVersion = readTextFile(join(stateRoot, "current")).trim();
  if (bundlePathOf(stateVersion) !== null && isDir(join(stateRoot, stateVersion))) return join(stateRoot, stateVersion);
  return null;
};

/** The file's real path is inside the folder's real path (symlinks resolved). */
const inside = (folder: string, file: string): boolean => {
  try {
    const root = realpathSync(folder);
    const real = realpathSync(file);
    return real === root || real.startsWith(root + "/");
  } catch {
    return false;
  }
};

const readTextFile = (path: string): string => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
};

/** A file from an installed Light app's current bundle folder: null when the app, file or current version is missing, the path leaves the bundle, or the file is over `limit` bytes. */
export const readLightBundleFile = (id: string, relative: string, limit: number): string | null => {
  const apps = lightApps;
  if (apps === null || !apps.installed(id)) return null;
  const path = bundlePathOf(relative);
  if (path === null) return null;
  const folder = currentFolder(apps, id);
  if (folder === null) return null;
  const file = join(folder, path);
  try {
    const info = statSync(file);
    if (!info.isFile() || info.size > limit) return null;
  } catch {
    return null;
  }
  if (!inside(folder, file)) return null;
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null;
  }
};

/** One file of an installed Light app, or a 404; `/` is index.html, and so is a route: an address without an extension, or one the frame navigates to. */
const appFile = (c: Context, id: string, apps: LightApps): Reply => {
  if (!apps.installed(id)) return text("not found", 404);
  const folder = currentFolder(apps, id);
  if (folder === null) return text("not found", 404);

  let path = c.path;
  if (path === "/") {
    path = "index.html";
  } else {
    try {
      path = decodeURIComponent(path.slice(1));
    } catch {
      return text("not found", 404);
    }
  }
  const relative = bundlePathOf(path);
  if (relative === null) return text("not found", 404);

  let file = join(folder, relative);
  if (!isFile(file)) {
    // A route is the app's page: one without an extension, or any address the frame navigates to
    // (Gallery's /photo/IMG_….jpg ends in one); a script or a picture that is not there stays a 404.
    if (extensionOf(relative) !== "" && c.header("sec-fetch-mode") !== "navigate") return text("not found", 404);
    file = join(folder, "index.html");
    if (!isFile(file)) return text("not found", 404);
  }
  if (!inside(folder, file)) return text("not found", 404);

  let body: Buffer;
  try {
    body = readFileSync(file);
  } catch {
    return text("not found", 404);
  }
  return bytes(new Uint8Array(body), mimeOf(file))
    .header("cache-control", "no-cache")
    .header("x-content-type-options", "nosniff");
};

/** A shared asset on an app origin: `/.carlos/fonts/*`, `/.carlos/wallpapers/*`, `/.carlos/icons/*` and `/.carlos/runtime/*` from the shell's web folder. */
const assetFile = (c: Context, webDir: string): Reply => {
  let path: string;
  try {
    path = decodeURIComponent(c.path);
  } catch {
    return text("not found", 404);
  }
  const roots: Array<[string, string, string]> = [
    ["/.carlos/fonts/", join(webDir, "assets", "fonts"), "max-age=86400"],
    ["/.carlos/wallpapers/", join(webDir, "assets", "wallpapers"), "max-age=86400"],
    ["/.carlos/icons/", join(webDir, "icons"), "max-age=86400"],
    // A pinned runtime under a versioned path never changes in place, so it is cacheable forever.
    ["/.carlos/runtime/", join(webDir, "assets", "runtime"), "public, max-age=31536000, immutable"],
  ];
  let folder = "";
  let rest = "";
  let cache = "";
  for (const [prefix, root, control] of roots) {
    if (path.startsWith(prefix)) {
      folder = root;
      rest = path.slice(prefix.length);
      cache = control;
      break;
    }
  }
  if (folder.length === 0) return text("not found", 404);
  const relative = bundlePathOf(rest);
  if (relative === null) return text("not found", 404);
  const file = join(folder, relative);
  if (!isFile(file) || !inside(folder, file)) return text("not found", 404);
  let body: Buffer;
  try {
    body = readFileSync(file);
  } catch {
    return text("not found", 404);
  }
  return bytes(new Uint8Array(body), mimeOf(file))
    .header("cache-control", cache)
    .header("x-content-type-options", "nosniff");
};

/** The bytes of a file from `start` for `length` bytes, without reading the rest. */
const readSlice = (path: string, start: number, length: number): Uint8Array => {
  const fd = openSync(path, "r");
  try {
    const buffer = Buffer.alloc(length);
    const read = readSync(fd, buffer, 0, length, start);
    return buffer.subarray(0, read);
  } finally {
    closeSync(fd);
  }
};

const MEDIA_PATH = "/.carlos/media/";
const MANIFEST_PATH = "/.well-known/manifest.webmanifest";
const CAMERA_PATH = "/camera/stream";
const MUSIC_PATH = "/music/";
/**
 * A reply carries at most this many bytes, so a long video never sits whole in the backend's
 * memory: a media element asks for the next span itself, as a reply may cover less than its range.
 */
const MEDIA_CHUNK = 4 * 1024 * 1024;
/** A file up to this size is answered whole to a request without a range (an image, a short clip). */
const MEDIA_WHOLE = 16 * 1024 * 1024;
const MEDIA_HASH = /^[0-9a-f]{24}$/;
const MEDIA_STREAM_POLL_MS = 250;

/** A status as JSON, never cached. */
const statusReply = (status: PlayableStatus, code: number): Reply =>
json(status, code).header("cache-control", "no-store");

/** The temp file's bytes from `offset` that are written so far, up to `max`; empty when none are. */
const readAvailable = (path: string, offset: number, max: number): Uint8Array => {
  try {
    const size = statSync(path).size;
    if (size <= offset) return new Uint8Array(0);
    return readSlice(path, offset, Math.min(max, size - offset));
  } catch {
    return new Uint8Array(0);
  }
};

/** A copy being written, streamed from its first byte as the tool appends to the temp file. */
const streamCopy = (hash: string, copies: Playable, type: string): Reply =>
  stream(async (out) => {
    let offset = 0;
    while (!out.closed) {
      const current = copies.status(hash);
      if (current.state === "failed") break;
      let file = "";
      if (current.state === "ready") {
        const copy = copies.ready(hash);
        if (copy !== null) file = copy;
      } else if (current.state === "converting") {
        file = copies.partialPath(hash);
      }
      if (file.length > 0) {
        while (!out.closed) {
          const chunk = readAvailable(file, offset, MEDIA_CHUNK);
          if (chunk.length === 0) break;
          await out.write(chunk);
          offset += chunk.length;
        }
      }
      if (out.closed) break;
      const after = copies.status(hash);
      if (after.state === "failed") break;
      if (after.state !== "converting") {
        const copy = copies.ready(hash);
        if (copy !== null) {
          while (!out.closed) {
            const chunk = readAvailable(copy, offset, MEDIA_CHUNK);
            if (chunk.length === 0) break;
            await out.write(chunk);
            offset += chunk.length;
          }
        }
        break;
      }
      await new Promise<void>((resolveNext) => {
        setTimeout(resolveNext, MEDIA_STREAM_POLL_MS);
      });
    }
  }, type).header("cache-control", "no-store");

/** A range starting after the copy's first byte, answered from the temp file if those bytes are written. */
const partialRange = (hash: string, copies: Playable, asked: string, status: PlayableStatus, type: string): Reply => {
  const match = /^bytes=(\d*)-(\d*)$/.exec(asked.trim());
  if (match === null) return text("range not satisfiable", 416);
  const left = match[1] ?? "";
  const right = match[2] ?? "";
  if (left.length === 0) {
    return statusReply(status, 503).header("retry-after", "1");
  }
  const start = Number(left);
  if (!Number.isFinite(start) || start <= 0) {
    return statusReply(status, 503).header("retry-after", "1");
  }
  const temp = copies.partialPath(hash);
  let size = 0;
  try {
    size = statSync(temp).size;
  } catch {
    size = 0;
  }
  if (start >= size) {
    return statusReply(status, 503).header("retry-after", "1");
  }
  let end = right.length === 0 ? size - 1 : Math.min(Number(right), size - 1);
  if (!Number.isFinite(end) || end < start) {
    return text("range not satisfiable", 416).header("content-range", "bytes */" + String(size));
  }
  end = Math.min(end, start + MEDIA_CHUNK - 1);
  return bytes(readSlice(temp, start, end - start + 1), type, 206)
    .header("accept-ranges", "bytes")
    .header("content-range", "bytes " + String(start) + "-" + String(end) + "/" + String(size))
    .header("cache-control", "no-store");
};

/**
 * One library item on an app's own origin, with Range support so videos seek: only a hash the app
 * holds a grant for, through `libraryResolve`, is answered; anything else is a 404. A video or
 * HEIC picture whose format Chromium cannot show is answered from the converted copy; a picture's
 * request waits for its short conversion, and a failed conversion answers 415. A video converts on
 * open only when the setting says so, or at once with `?convert`; with no copy and no job its status
 * is `idle`.
 * @param c
 * @param id
 * @param library
 */
const mediaFile = async (c: Context, id: string, library: Library | null): Promise<Reply> => {
  if (library === null) return text("not found", 404);
  let hash: string;
  try {
    hash = decodeURIComponent(c.path.slice(MEDIA_PATH.length));
  } catch {
    return text("not found", 404);
  }
  if (!MEDIA_HASH.test(hash) || !library.granted(id, hash)) return text("not found", 404);
  let path = library.resolve(hash);
  if (path === null) return text("not found", 404);
  let type = mimeOf(path);
  const source = library.sourceOf(hash);
  const conversion = source !== null ? conversionFor(source) : null;
  const copies = conversion !== null ? playableFor(library) : null;
  const convertAsk = c.query("convert") !== null;
  const picture = source !== null && source.kind !== "video";
  if (c.query("status") !== null || convertAsk) {
    if (copies !== null && copies.ready(hash) === null && !copies.hasFailed(hash)) {
      if (convertAsk || picture || copies.status(hash).onOpen) copies.request(hash);
    }
    return statusReply(copies !== null ? copies.status(hash) : playableFor(library).status(hash), 200);
  }
  if (copies !== null && conversion !== null) {
    let copy = copies.ready(hash);
    if (copy === null) {
      // A copy the tool could not make answers that it cannot be shown, so the page says so at once.
      if (copies.hasFailed(hash)) return statusReply(copies.status(hash), 415);
      const wants = convertAsk || picture || copies.status(hash).onOpen;
      if (wants) copies.request(hash);
      if (conversion.streamable) {
        const status = copies.status(hash);
        if (status.state === "converting" && status.streamable) {
          const asked = c.header("range");
          if (asked !== null) {
            const match = /^bytes=(\d*)-(\d*)$/.exec(asked.trim());
            const left = match === null ? "" : match[1] ?? "";
            if (left.length === 0 || Number(left) > 0) return partialRange(hash, copies, asked, status, conversion.targetMime);
          }
          return streamCopy(hash, copies, conversion.targetMime);
        }
        return statusReply(status, 503).header("retry-after", "1");
      }
      // A picture converts in a second or two and an <img> cannot retry: wait for the copy.
      if (wants) {
        copy = await copies.ensure(hash);
        if (copy === null) return statusReply(copies.status(hash), 415);
      } else {
        return statusReply(copies.status(hash), 503).header("retry-after", "1");
      }
    }
    path = copy;
    type = conversion.targetMime;
  }
  let size: number;
  try {
    size = statSync(path).size;
  } catch {
    return text("not found", 404);
  }
  const asked = c.header("range");
  if (asked === null && size <= MEDIA_WHOLE) {
    return bytes(readSlice(path, 0, size), type)
      .header("accept-ranges", "bytes")
      .header("cache-control", "no-store");
  }
  // A larger file without a range is answered as its first span, as if `bytes=0-` were asked.
  const range = asked ?? "bytes=0-";
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (match === null) return text("range not satisfiable", 416).header("content-range", "bytes */" + String(size));
  const left = match[1] ?? "";
  const right = match[2] ?? "";
  let start: number;
  let end: number;
  if (left.length === 0) {
    const length = right.length === 0 ? 0 : Number(right);
    start = Math.max(0, size - length);
    end = size - 1;
  } else {
    start = Number(left);
    end = right.length === 0 ? size - 1 : Math.min(Number(right), size - 1);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
    return text("range not satisfiable", 416).header("content-range", "bytes */" + String(size));
  }
  end = Math.min(end, start + MEDIA_CHUNK - 1);
  return bytes(readSlice(path, start, end - start + 1), type, 206)
    .header("accept-ranges", "bytes")
    .header("content-range", "bytes " + String(start) + "-" + String(end) + "/" + String(size))
    .header("cache-control", "no-store");
};

/** The handle `createLoopbackServer` answers: the origin to install from and a way to stop. */
export class LoopbackServer {
  port: number;
  node: NodeServer | null;
  closed: boolean;

  constructor() {
    this.port = 0;
    this.node = null;
    this.closed = false;
  }

  /** The root URL the dev-mode installer is given; the manifest must live under it. */
  url(): string {
    return "http://127.0.0.1:" + String(this.port) + "/";
  }

  close(): void {
    this.closed = true;
    if (this.node !== null) this.node.close();
  }
}

/**
 * Serve `webDir` at the root and light's files under `light/`, with the manifest at the
 * well-known path the installer fetches, on `port` (0: one the system picks). `listening` runs
 * once the port is known.
 * @param webDir
 * @param lightDir
 * @param listening
 */
/**
 * The camera's viewfinder as one long reply, a JPEG per part (`multipart/x-mixed-replace`, which an
 * `<img>` shows as it comes). Only the shell's own Camera page asks for it: the request must come
 * from this origin and carry the camera's key, so a site in a tab cannot turn the camera on.
 * @param c
 * @param camera
 */
const viewfinder = (c: Context, camera: Camera): Reply => {
  if (c.query("k") !== camera.token || !c.sameOrigin()) return text("not found", 404);
  const head = (length: number): string => "--" + BOUNDARY + "\r\nContent-Type: image/jpeg\r\nContent-Length: " + String(length) + "\r\n\r\n";
  return stream(async (out) => {
    camera.attach();
    try {
      let seq = 0;
      while (!out.closed) {
        const frame = await camera.next(seq);
        if (frame === null) continue;
        seq = frame.seq;
        await out.write(head(frame.jpeg.length));
        await out.write(frame.jpeg);
        await out.write("\r\n");
      }
    } finally {
      camera.detach();
    }
  }, "multipart/x-mixed-replace; boundary=" + BOUNDARY).header("cache-control", "no-store");
};

/**
 * A track's bytes for the page's <audio>, with Range support so seeking works. The track's key is
 * in the URL, and the path is resolved and checked against Music before anything is read: a page
 * that guessed an id and the key still cannot leave the folder. The keyed URL is cross-origin to
 * the isolated-app page, so it is the key, not same-origin, that guards it.
 * @param c
 * @param music
 */
const track = async (c: Context, music: Music): Promise<Reply> => {
  if (c.query("k") !== music.token) return text("not found", 404);
  const path = await music.file(c.param("id") ?? "");
  if (path === null) return text("not found", 404);
  const size = statSync(path).size;
  const type = music.typeOf(path);
  const range = c.header("range");
  if (range === null) {
    return bytes(music.read(path, 0, size), type)
      .header("accept-ranges", "bytes")
      .header("cache-control", "no-store");
  }
  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (match === null) return text("range not satisfiable", 416).header("content-range", "bytes */" + String(size));
  const left = match[1] ?? "";
  const right = match[2] ?? "";
  let start: number;
  let end: number;
  if (left.length === 0) {
    const length = right.length === 0 ? 0 : Number(right);
    start = Math.max(0, size - length);
    end = size - 1;
  } else {
    start = Number(left);
    end = right.length === 0 ? size - 1 : Math.min(Number(right), size - 1);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
    return text("range not satisfiable", 416).header("content-range", "bytes */" + String(size));
  }
  return bytes(music.read(path, start, end - start + 1), type, 206)
    .header("accept-ranges", "bytes")
    .header("content-range", "bytes " + String(start) + "-" + String(end) + "/" + String(size))
    .header("cache-control", "no-store");
};

export const createLoopbackServer = (webDir: string, lightDir: string, port: number, listening: (server: LoopbackServer) => void, camera?: Camera, music?: Music, apps?: LightApps, gate: LockGate | null = null): LoopbackServer => {
  // The locked page needs the shell manifest and bundled assets.
  const manifest = whileLocked((): Reply => {
    const file = join(webDir, "manifest.webmanifest");
    if (!existsSync(file)) return text("not found", 404);
    const body = new Uint8Array(readFileSync(file));
    return bytes(body, "application/manifest+json; charset=utf-8").header("cache-control", "no-store");
  });
  const lightPrefix = "/light";
  const lightFiles = whileLocked(new Static({ root: lightDir, prefix: lightPrefix, cacheControl: "no-store" }));
  const webFiles = whileLocked(new Static({ root: webDir, prefix: "", cacheControl: "no-store" }));
  // Routes without a declaration require an unlocked session.
  const answeredBy = (c: Context): object | undefined => {
    if (!(c.header("host") ?? "").startsWith("127.0.0.1:")) return undefined;
    if (c.path === MANIFEST_PATH) return manifest;
    if (c.path === CAMERA_PATH || c.path.startsWith(MUSIC_PATH) || c.path.startsWith(MEDIA_PATH)) return undefined;
    return c.path.startsWith(lightPrefix + "/") ? lightFiles : webFiles;
  };
  const handle = new LoopbackServer();
  const media = (c: Context): Promise<Reply> => {
    const host = c.header("host") ?? "";
    const id = host.startsWith("127.0.0.1:") ? "" : appIdOf(host, handle.port);
    if (id.length === 0) return Promise.resolve(text("not found", 404));
    return mediaFile(c, id, mediaLibrary);
  };
  const app = new App()
    .onRequest((c) => {
      if (gate !== null && !gate.admits(answeredBy(c))) return text("locked", 403);
      const host = c.header("host") ?? "";
      if (c.method === "POST" && c.path.startsWith(MEDIA_PATH)) {
        const served = apps !== undefined ? apps : lightApps;
        if (appIdOf(host, handle.port) !== "gallery" || served === null || !served.installed("gallery") ||
            c.header("origin") !== "http://" + host || !c.sameOrigin() || c.header("x-carlos-player") !== "open") {
          return text("forbidden", 403);
        }
        const hash = c.path.slice(MEDIA_PATH.length);
        if (!MEDIA_HASH.test(hash) || mediaLibrary === null || !mediaLibrary.granted("gallery", hash)) return text("not found", 404);
        const source = mediaLibrary.sourceOf(hash);
        if (source === null || source.kind !== "video") return text("not found", 404);
        return json({ mode: openOriginal(source.path, basename(source.path)) }, 200).header("cache-control", "no-store");
      }
      if (c.method !== "GET" && c.method !== "HEAD") return text("not found", 404);
      if (host.startsWith("127.0.0.1:")) return null;
      const id = appIdOf(host, handle.port);
      if (id.length > 0) {
        if (c.path.startsWith(MEDIA_PATH)) return null;
        if (c.path.startsWith("/.carlos/")) return assetFile(c, webDir);
        const served = apps !== undefined ? apps : lightApps;
        if (served !== null) return appFile(c, id, served);
      }
      return text("not found", 404);
    })
    // The session can lock while the handler awaits a result.
    .use(async (c, next) => {
      const reply = await next();
      return gate === null || gate.admits(answeredBy(c)) ? reply : text("locked", 403);
    })
    .on("GET", MEDIA_PATH + ":hash", media)
    .on("HEAD", MEDIA_PATH + ":hash", media)
    .get(MANIFEST_PATH, manifest)
    .get(CAMERA_PATH, (c) => (camera !== undefined ? viewfinder(c, camera) : text("not found", 404)))
    .get(MUSIC_PATH + ":id", (c) => (music !== undefined ? track(c, music) : text("not found", 404)))
    .plugin(lightFiles)
    .plugin(webFiles);
  // The developer-mode install remembers the origin it came from: a port that changed between
  // boots would leave the installed app pointing at nothing, so it is fixed (0 picks one).
  serve(app, { port, host: "127.0.0.1" }).then(
    (node) => {
      handle.node = node;
      handle.port = node.port;
      if (handle.closed) node.close();
      else listening(handle);
    },
    (error: Error) => {
      process.stderr.write("carlos-shell: the IWA server failed: " + error.message + "\n");
    },
  );
  return handle;
};
