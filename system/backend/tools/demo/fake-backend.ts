/**
 * @file The Node wrapper around the demo handlers: reads `data/` (JSON, music, photos, the profile
 * picture, the catalogue) and the look packages the page carries, and hands the handlers prepared
 * objects. The handler logic is the page's own (`system/shell/src/lib/backend/demo/handlers.ts`), as a tab's
 * demo uses it, so this file is the only part that touches the filesystem. It also serves carlOS's
 * models and the device on the app's port (serve-models.ts), seeded with the demo's rows.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { hostname, release, tmpdir, uptime } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ChromiumApp } from "../../src/app.ts";
import type { PhotoEntry } from "../../contract.ts";
import { createDemoHandlers, type DemoCatalogue, type DemoData, type DemoPhotoSet, type FakeBackend } from "../../../shell/src/lib/backend/demo/handlers.ts";
import { serveDemoModels } from "./serve-models.ts";
import { setLightApps } from "../../src/loopback.ts";
import { pageDir } from "../page.ts";

export type { FakeBackend } from "../../../shell/src/lib/backend/demo/handlers.ts";

const here = dirname(fileURLToPath(import.meta.url));

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

const mimeOf = (extension: string): string => {
  switch (extension) {
    case ".png":
      return "image/png";
    case ".wav":
      return "audio/wav";
    case ".mp3":
      return "audio/mpeg";
    case ".m4a":
      return "audio/mp4";
    case ".ogg":
      return "audio/ogg";
    default:
      return "image/jpeg";
  }
};

const imageSize = (data: Buffer, extension: string): { width: number; height: number } => {
  if (extension === ".png") {
    if (data.length >= 24 && data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47) {
      return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
    }
    return { width: 0, height: 0 };
  }
  if (data.length >= 4 && data[0] === 0xff && data[1] === 0xd8) {
    let at = 2;
    while (at + 9 < data.length) {
      if (data[at] !== 0xff) {
        at += 1;
        continue;
      }
      const marker = data[at + 1] ?? 0;
      if (marker === 0xff) {
        at += 1;
        continue;
      }
      const isFrame =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isFrame) return { width: data.readUInt16BE(at + 7), height: data.readUInt16BE(at + 5) };
      const length = data.readUInt16BE(at + 2);
      if (length < 2) return { width: 0, height: 0 };
      at += 2 + length;
    }
  }
  return { width: 0, height: 0 };
};

/** The photos in `data/photos/`, or null so the shared gradient set is used. */
const loadPhotos = (dataDir: string, now: () => number): DemoPhotoSet | null => {
  const folder = join(dataDir, "photos");
  const names = existsSync(folder)
    ? readdirSync(folder).filter((name) => /\.(jpe?g|png)$/i.test(name)).sort((left, right) => left.localeCompare(right))
    : [];
  if (names.length === 0) return null;
  const entries: PhotoEntry[] = [];
  const thumbs = new Map<string, string>();
  const views = new Map<string, string>();
  names.forEach((name, index) => {
    const path = join(folder, name);
    const data = readFileSync(path);
    const extension = extname(name).toLowerCase();
    const size = imageSize(data, extension);
    const match = /^IMG_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})/.exec(name);
    // A camera's own name keeps its time; any other file is spread over the last few days so the
    // grid fills rather than stacking on one day.
    const takenAt = match !== null
      ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4]), Number(match[5]), Number(match[6])).getTime()
      : now() - Math.floor(index / 4) * 86400000 - (index % 4) * 3 * 3600000 - 1800000;
    const url = "data:" + mimeOf(extension) + ";base64," + data.toString("base64");
    entries.push({ name, takenAt, width: size.width, height: size.height, camera: "", bytes: data.length });
    thumbs.set(name, url);
    views.set(name, url);
  });
  entries.sort((left, right) => right.takenAt - left.takenAt);
  return { entries, thumbs, views };
};

/** A package the page carries (`system/shell/public/<folder>/<id>/app.json`), or null without one. */
const packageAt = (folder: "locks" | "homes" | "apps", id: string): DemoData["locks"][number] | null => {
  const path = join(here, "..", "..", "..", "shell", "public", folder, id, "app.json");
  return existsSync(path) ? readJson(path) : null;
};

/** A look package the page carries, or null without one. */
const lookPackage = (folder: "locks" | "homes", id: string): DemoData["locks"][number] | null => packageAt(folder, id);

/**
 * Serve carlOS's own Light apps from the page build's `apps/` on `<id>.apps.localhost`, as
 * backend.ts serves them from the system folder, and answer their origin with it: the in-tab demo's
 * `/apps/<id>/` is relative to a tab's page, and a frame of the IWA can't load it.
 * @param app
 * @param ids
 */
const serveSystemApps = (app: ChromiumApp, ids: string[]): void => {
  const bundles = join(pageDir(), "apps");
  const systemDir = mkdtempSync(join(tmpdir(), "carlos-demo-apps-"));
  const served = new Set<string>();
  for (const id of ids) {
    if (!existsSync(join(bundles, id, "index.html"))) continue;
    mkdirSync(join(systemDir, id));
    symlinkSync(join(bundles, id), join(systemDir, id, "demo"));
    writeFileSync(join(systemDir, id, "current"), "demo");
    served.add(id);
  }
  setLightApps({ dir: join(systemDir, "state"), systemDir, installed: (id) => served.has(id) });
  app.handle("appOrigin", (args: unknown[]) => {
    const id = typeof args[0] === "string" ? args[0] : "";
    if (!served.has(id) || app.serverOrigin.length === 0) return Promise.resolve("");
    return Promise.resolve("http://" + id + ".apps.localhost:" + new URL(app.serverOrigin).port + "/");
  });
};

/**
 * Register every demo handler on `app`, reading the JSON in `options.data` (or the `data/` folder
 * beside this module) and using `options.now` for every relative time, and serve the models and the
 * device on its port, seeded from them. Call it before `app.start()`.
 * @param app
 * @param options
 */
export const installFakeBackend = async (app: ChromiumApp, options: { data?: string; now?: () => number; homeTopics?: boolean; freshPerson?: boolean } = {}): Promise<FakeBackend> => {
  const now = options.now ?? Date.now;
  const dataDir = options.data ?? join(here, "data");
  const repoRoot = join(here, "..", "..", "..", "..");
  const musicFile = join(dataDir, "music.json");
  const data: DemoData = {
    tasks: readJson(join(dataDir, "tasks.json")),
    conversations: readJson(join(dataDir, "conversations.json")),
    contacts: readJson(join(dataDir, "contacts.json")),
    calls: readJson(join(dataDir, "calls.json")),
    files: readJson(join(dataDir, "files.json")),
    music: existsSync(musicFile) ? readJson(musicFile) : [],
    catalogue: readJson<DemoCatalogue>(join(dataDir, "catalogue.json")),
    locks: [lookPackage("locks", "lock-mustache"), lookPackage("locks", "lock-glance")].filter((entry) => entry !== null),
    homes: [lookPackage("homes", "home-mustache")].filter((entry) => entry !== null),
    // carlOS's own Light apps, as the page's demo lists them (system/shell/src/lib/backend/demo/data.ts).
    systemApps: ["terminal", "camera", "gallery", "files", "music"].map((id) => packageAt("apps", id)).filter((entry) => entry !== null),
    // The games carlOS ships, as the page's demo lists them.
    shippedApps: ["solitaire", "minesweeper"].map((id) => packageAt("apps", id)).filter((entry) => entry !== null),
  };
  const profilePath = join(repoRoot, "design", "assets", "profile.jpg");
  const profilePicture = existsSync(profilePath) ? "data:image/jpeg;base64," + readFileSync(profilePath).toString("base64") : null;
  const mediaUrl = (file: string): string => {
    const path = join(dataDir, file);
    if (!existsSync(path)) return "";
    return "data:" + mimeOf(extname(file).toLowerCase()) + ";base64," + readFileSync(path).toString("base64");
  };
  const backend = createDemoHandlers(app, {
    data,
    mediaUrl,
    profilePicture,
    photos: loadPhotos(dataDir, now),
    system: { hostname: hostname(), uptime: uptime(), kernel: release() },
    now,
    homeTopics: options.homeTopics,
    freshPerson: options.freshPerson,
  });
  serveSystemApps(app, data.systemApps.map((entry) => entry.id));
  await serveDemoModels(app, backend.rows(), { onboarded: options.freshPerson !== true });
  return backend;
};
