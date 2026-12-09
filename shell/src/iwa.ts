/**
 * @file Serve the shell as an Isolated Web App: its page and light's client at the root of a
 * loopback origin, where Chromium's developer-mode installer looks for the manifest at
 * `/.well-known/manifest.webmanifest`. Also serve each installed Light app's bundle on
 * `<id>.apps.localhost`. Only GET and HEAD are answered.
 */
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { join } from "node:path";
import { App, bytes, stream, text, type Context, type Reply } from "@lightstart/server";
import { mimeOf, extensionOf } from "@lightstart/server/mime";
import { serve, type NodeServer } from "@lightstart/server/node";
import { Static } from "@lightstart/server/static";
import { BOUNDARY, type Camera } from "./camera.ts";
import type { Music } from "./music.ts";

/** What an app host needs to serve an installed Light app's bundle. */
export interface LightApps {
  /** The state folder where `apps/<id>/<version>/` and `apps/<id>/current` live. */
  dir: string;
  /** A read-only system folder, each `<id>/<version>/` and `<id>/current`; tried after the state folder. */
  systemDir?: string;
  /** Whether `id` names an installed Light app with a current version on disk. */
  installed: (id: string) => boolean;
}

let lightApps: LightApps | null = null;

/** Give the loopback server the Store's app folder and lookup, wired from backend.ts. */
export const setLightApps = (apps: LightApps | null): void => {
  lightApps = apps;
};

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

/** A bundle's current folder: the state folder first, then the system folder. */
const currentFolder = (apps: LightApps, id: string): string | null => {
  const stateRoot = join(apps.dir, "apps", id);
  const stateVersion = readTextFile(join(stateRoot, "current")).trim();
  if (bundlePathOf(stateVersion) !== null && isDir(join(stateRoot, stateVersion))) {
    return join(stateRoot, stateVersion);
  }
  if (apps.systemDir !== undefined && apps.systemDir.length > 0) {
    const systemRoot = join(apps.systemDir, id);
    const systemVersion = readTextFile(join(systemRoot, "current")).trim();
    if (bundlePathOf(systemVersion) !== null && isDir(join(systemRoot, systemVersion))) {
      return join(systemRoot, systemVersion);
    }
  }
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
    // (Photos' /photo/IMG_….jpg ends in one); a script or a picture that is not there stays a 404.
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

/** A shared asset on an app origin: `/.carlos/fonts/*`, `/.carlos/wallpapers/*` and `/.carlos/icons/*` from the shell's web folder. */
const assetFile = (c: Context, webDir: string): Reply => {
  let path: string;
  try {
    path = decodeURIComponent(c.path);
  } catch {
    return text("not found", 404);
  }
  const roots: Array<[string, string]> = [
    ["/.carlos/fonts/", join(webDir, "assets", "fonts")],
    ["/.carlos/wallpapers/", join(webDir, "assets", "wallpapers")],
    ["/.carlos/icons/", join(webDir, "icons")],
  ];
  let folder = "";
  let rest = "";
  for (const [prefix, root] of roots) {
    if (path.startsWith(prefix)) {
      folder = root;
      rest = path.slice(prefix.length);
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
    .header("cache-control", "max-age=86400")
    .header("x-content-type-options", "nosniff");
};

/** The handle `createIwaServer` answers: the origin to install from and a way to stop. */
export class IwaServer {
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

export const createIwaServer = (webDir: string, lightDir: string, port: number, listening: (server: IwaServer) => void, camera?: Camera, music?: Music, apps?: LightApps): IwaServer => {
  const manifest = (): Reply => {
    const file = join(webDir, "manifest.webmanifest");
    if (!existsSync(file)) return text("not found", 404);
    const body = new Uint8Array(readFileSync(file));
    return bytes(body, "application/manifest+json; charset=utf-8").header("cache-control", "no-store");
  };
  const handle = new IwaServer();
  const app = new App()
    .onRequest((c) => {
      const host = c.header("host") ?? "";
      if (c.method !== "GET" && c.method !== "HEAD") return text("not found", 404);
      if (host.startsWith("127.0.0.1:")) return null;
      const id = appIdOf(host, handle.port);
      if (id.length > 0) {
        if (c.path.startsWith("/.carlos/")) return assetFile(c, webDir);
        const served = apps !== undefined ? apps : lightApps;
        if (served !== null) return appFile(c, id, served);
      }
      return text("not found", 404);
    })
    .get("/.well-known/manifest.webmanifest", manifest)
    .get("/camera/stream", (c) => (camera !== undefined ? viewfinder(c, camera) : text("not found", 404)))
    .get("/music/:id", (c) => (music !== undefined ? track(c, music) : text("not found", 404)))
    .plugin(new Static({ root: lightDir, prefix: "/light", cacheControl: "no-store" }))
    .plugin(new Static({ root: webDir, prefix: "", cacheControl: "no-store" }));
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
