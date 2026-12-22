/**
 * @file The demo's data and handlers, loaded from `public/demo/` (and the look packages the page's
 * build carries): the demo's worker answers the shell's calls with them and seeds its rows from them.
 * Nothing leaves the browser.
 */
import {
  createDemoHandlers,
  type DemoAlbumSeed,
  type DemoCatalogue,
  type DemoData,
  type DemoPhotoSet,
  type DemoRows,
  type FakeBackend,
} from "./handlers.ts";
import type { App } from "../../../../../backend/contract.ts";

export type Handler = (args: unknown[]) => Promise<unknown>;

export interface DemoLoadOptions {
  /** Where an event a handler sends goes. */
  emit?: (name: string, value: unknown) => void;
  /** The clock the demo reckons its times by (the page's), else this one's. */
  now?: () => number;
}

const appRoot = new URL("../", self.location.href);
const url = (path: string): string => new URL(path.replace(/^\/+/, ""), appRoot).href;

const json = async (path: string): Promise<unknown> => {
  const response = await fetch(url(path));
  if (!response.ok) throw new Error("could not load " + path + ": " + String(response.status));
  return response.json();
};

/** A package the page's build carries, from its folder: an app under /apps/, a lock under /locks/, a home under /homes/. */
const packageAt = async (folder: string, id: string): Promise<App | null> => {
  try {
    return (await json("/" + folder + "/" + id + "/app.json")) as App;
  } catch {
    return null;
  }
};

/** A look the page's build carries, from its folder. */
const lookPackage = async (folder: "locks" | "homes", id: string): Promise<DemoData["locks"][number] | null> =>
  packageAt(folder, id);

const photoSet = async (): Promise<DemoPhotoSet | null> => {
  try {
    const manifest = await json("/demo/photos.json");
    if (!Array.isArray(manifest) || manifest.length === 0) return null;
    const entries = manifest.map((entry) => ({ ...(entry as DemoPhotoSet["entries"][number]) }));
    const urls = new Map(entries.map((entry) => [entry.name, url("/demo/photos/" + entry.name)]));
    return { entries, thumbs: urls, views: urls };
  } catch {
    return null;
  }
};

/** The demo's handlers by their method's name, and the demo itself, over the demo's data. */
const loadDemo = async (options: DemoLoadOptions = {}): Promise<{ handlers: Map<string, Handler>; demo: FakeBackend }> => {
  const emit = options.emit ?? ((): void => undefined);
    const [tasks, conversations, contacts, calls, files, music, catalogue, mustache, glance, homeMustache, terminal, camera, gallery, filesApp, musicApp, phoneApp, messagesApp, peopleApp, lightcode, solitaire, minesweeper, ...studioApps] = await Promise.all([
    json("/demo/tasks.json"),
    json("/demo/conversations.json"),
    json("/demo/contacts.json"),
    json("/demo/calls.json"),
    json("/demo/files.json"),
    json("/demo/music.json"),
    json("/demo/catalogue.json"),
    lookPackage("locks", "lock-mustache"),
    lookPackage("locks", "lock-glance"),
    lookPackage("homes", "home-mustache"),
    packageAt("apps", "terminal"),
    packageAt("apps", "camera"),
    packageAt("apps", "gallery"),
    packageAt("apps", "files"),
    packageAt("apps", "music"),
    packageAt("apps", "phone"),
    packageAt("apps", "messages"),
    packageAt("apps", "people"),
    packageAt("apps", "lightcode"),
    packageAt("apps", "solitaire"),
    packageAt("apps", "minesweeper"),
    ...["video", "image", "carousel", "audio", "posts", "deals", "coach"].map((id) => packageAt("apps", id)),
  ]);
  const locks = [mustache, glance].filter((entry): entry is DemoData["locks"][number] => entry !== null);
  const homes = [homeMustache].filter((entry): entry is DemoData["homes"][number] => entry !== null);
  const systemApps = [terminal, camera, gallery, filesApp, musicApp, phoneApp, messagesApp, peopleApp, lightcode, ...studioApps].filter((entry): entry is App => entry !== null);
  const shippedApps = [solitaire, minesweeper].filter((entry): entry is App => entry !== null);
  const data = {
    tasks,
    conversations,
    contacts,
    calls,
    files,
    music: music as DemoAlbumSeed[] | null,
    catalogue: catalogue as DemoCatalogue,
    locks,
    homes,
    systemApps,
    shippedApps,
  } as DemoData;
  const handlers = new Map<string, Handler>();
  const demo = createDemoHandlers(
    {
      handle: (name, fn) => handlers.set(name, fn),
      emit,
      ready: true,
      running: true,
      gpuInfo: () => ({ renderer: "Web demo", vendor: "Browser" }),
    },
    {
      data,
      mediaUrl: (file) => url("/demo/" + file),
      profilePicture: url("/media/profile.jpg"),
      photos: await photoSet(),
      system: { hostname: "carlos-demo", uptime: 0, kernel: "web demo" },
      now: options.now,
    },
  );
  // The demo asks for no PIN and has no camera, blocklist or keyboard injection; an empty PIN unlocks, a typed one goes to the demo handlers' check, and a change of the secret answers changed and keeps none.
  const pinUnlock = handlers.get("unlock");
  if (pinUnlock === undefined) throw new Error("the demo handlers register no unlock");
  handlers.set("secretKind", () => Promise.resolve({ kind: "none", min: 0, max: 0 }));
  handlers.set("unlock", (args) => (args[0] === "" ? Promise.resolve({ ok: true, wait: 0 }) : pinUnlock(args)));
  handlers.set("changeSecret", () => Promise.resolve({ result: "changed", wait: 0 }));
  handlers.set("cameraUrl", () => Promise.resolve(""));
  handlers.set("blocklist", () => Promise.resolve(""));
  handlers.set("filters", () => Promise.resolve(""));
  handlers.set("setPageScripts", () => Promise.resolve(true));
  handlers.set("setFrameLayers", () => Promise.resolve(true));
  handlers.set("frameIdentities", () => Promise.resolve({ default: "desktop", desktop: { userAgent: "", metadata: {} }, mobile: { userAgent: "", metadata: {} } }));
  handlers.set("setFrameAgent", () => Promise.resolve(true));
  handlers.set("setNotifyHosts", () => Promise.resolve(true));
  handlers.set("insertText", () => Promise.resolve(undefined));
  handlers.set("pressKey", () => Promise.resolve(undefined));
  return { handlers, demo };
};

/** The demo's handlers by their method's name and its rows, its events sent through `emit`, its times by `now`. */
export const loadDemoParts = async (emit: (name: string, value: unknown) => void, now?: () => number): Promise<{ handlers: Map<string, Handler>; rows: DemoRows }> => {
  const loaded = await loadDemo({ emit, now });
  return { handlers: loaded.handlers, rows: loaded.demo.rows() };
};
