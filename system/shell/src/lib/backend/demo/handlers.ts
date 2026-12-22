/**
 * @file The fake backend the shot and demo tools drive the shell with: every handler `shot.ts` used
 * to register inline, moved here and fed from the JSON files in `data/`. The values follow the
 * shapes in `contract.ts`; nothing new is invented and nothing leaves the machine. A caller may
 * trigger an incoming call or an SMS later through the returned helpers.
 */
import type {
  About,
  ActivityDay,
  App,
  Approval,
  BluetoothAppConnectResult,
  BluetoothAppDevice,
  BluetoothAppFound,
  BluetoothAppResult,
  BluetoothAppReadResult,
  BluetoothAppService,
  BluetoothDevice,
  BluetoothResult,
  BluetoothState,
  BluetoothStateResult,
  CallAudio,
  CallInfo,
  CallLogEntry,
  CallsState,
  Cameras,
  CaptureState,
  Catalogue,
  CatalogueDefault,
  Change,
  Contact,
  Conversation,
  Display,
  Duty,
  Entry,
  FileRead,
  FileStat,
  HeartDevice,
  HeartOwnedDevice,
  HeartResult,
  ImportResult,
  ImportSearchAnswer,
  ImportSearchItem,
  Installed,
  LibraryChange,
  LibraryItem,
  LibraryItemDetail,
  LibraryList,
  LibraryTranscript,
  Listing,
  LoginOffer,
  Message,
  MobileApns,
  MusicAlbum,
  MusicCover,
  PhotoEntry,
  PhotoThumb,
  Place,
  Project,
  SavedLogin,
  SecretKind,
  SecretRules,
  SecurityState,
  Storage,
  SpeechModelState,
  Task,
  TerminalStatus,
  TranscribeJob,
  TranscribeState,
  Updates,
  WifiNetworks,
  WorkoutFigure,
  WorkoutKind,
  WorkoutSample,
  WorkoutState,
} from "../../../../../backend/contract.ts";
import { demoHotspotPassword } from "./device.ts";

/** The catalogue file as `light carlos:catalogue` writes it: the apps and a fresh machine's defaults. */
export interface DemoCatalogue {
  base: string;
  apps: App[];
  defaults: CatalogueDefault[];
}

/** A demo login with its made-up password, which stays here and never in a SavedLogin. */
interface DemoLogin extends SavedLogin {
  password: string;
}

/** A conversation's messages as `conversations.json` keeps them: each offset in minutes before now. */
interface MessageSeed {
  offset: number;
  mine: boolean;
  read: boolean;
  text: string;
}

interface ConversationSeed {
  number: string;
  messages: MessageSeed[];
}

/** A recent call as `calls.json` keeps it: an offset in minutes before now. */
interface CallSeed {
  number: string;
  direction: "in" | "out";
  missed: boolean;
  offset: number;
  seconds: number;
}

interface ProjectSeed {
  id: string;
  name: string;
  color: string;
  lock: Project["lock"];
}

/** A task as `tasks.json` keeps it: a due date as days from today. */
interface TaskSeed {
  title: string;
  project?: string | null;
  dueInDays?: number | null;
  time?: string | null;
  today?: boolean;
  done?: boolean;
}

interface DutySeed {
  title: string;
  time: string | null;
  days: number[];
  streak: number;
  doneToday: boolean;
}

interface TasksFile {
  projects: ProjectSeed[];
  tasks: TaskSeed[];
  duties: DutySeed[];
}

/** A file entry as `files.json` keeps it: its modification as minutes before now. */
interface FileEntrySeed {
  name: string;
  kind: "folder" | "file";
  size: number;
  type: string;
  offset: number;
}

interface ListingSeed {
  path: string;
  entries: FileEntrySeed[];
}

interface FilesFile {
  storage: Storage;
  places: Place[];
  listings: ListingSeed[];
}

/** A track as `music.json` keeps it: its file under `data/`, its tags and its length. */
interface DemoTrackSeed {
  file: string;
  title: string;
  track: number;
  duration: number;
}

/** An album as `music.json` keeps it. */
export interface DemoAlbumSeed {
  id: string;
  name: string;
  artist: string;
  year: number;
  cover: string;
  tracks: DemoTrackSeed[];
}

/** What a caller may do after a handler has been installed. */
/** A row as a model takes it. */
export type DemoRow = Record<string, unknown>;

/** The demo's rows as carlOS's models keep them, for whoever keeps the models to seed its stores with. */
export interface DemoRows {
  projects: DemoRow[];
  tasks: DemoRow[];
  duties: DemoRow[];
  contacts: DemoRow[];
  persons: DemoRow[];
  records: DemoRow[];
  calls: DemoRow[];
  conversations: DemoRow[];
  messages: DemoRow[];
  photos: DemoRow[];
  albums: DemoRow[];
  tracks: DemoRow[];
  installed: DemoRow[];
}

export interface FakeBackend {
  /** Ring an incoming call from a contact (its id or number); null when there is no such contact. */
  emitIncomingCall(contactId: string): CallInfo | null;
  /** The demo's rows, as the stores are seeded with them. */
  rows(): DemoRows;
}

/** The data the handlers work on, already parsed from the JSON files beside this module. */
export interface DemoData {
  tasks: TasksFile;
  conversations: ConversationSeed[];
  contacts: Contact[];
  calls: CallSeed[];
  files: FilesFile;
  music: DemoAlbumSeed[] | null;
  catalogue: DemoCatalogue;
  locks: App[];
  homes: App[];
  /** The apps carlOS ships: the system Light apps the demo lists as installed. */
  systemApps: App[];
  /** Apps from the catalogue the demo has installed already, served from the page's build like the system's (Solitaire, to play in a tab). */
  shippedApps: App[];
}

/** A prepared set of photos: real files already turned into URLs, or the gradients when null. */
export interface DemoPhotoSet {
  entries: PhotoEntry[];
  thumbs: Map<string, string>;
  views: Map<string, string>;
}

/** The environment-specific pieces the handlers need; the Node wrapper and the page fill them. */
export interface DemoEnv {
  data: DemoData;
  /** Resolve a file under `data/` to a URL the page can load (data URL in Node, relative in the demo). */
  mediaUrl: (file: string) => string;
  profilePicture: string | null;
  /** Real photos, or null to draw the gradients. */
  photos: DemoPhotoSet | null;
  system: { hostname: string; uptime: number; kernel: string };
  now?: () => number;
  homeTopics?: boolean;
  /** Start as a person with no name and no picture, so setup can be shown from empty. */
  freshPerson?: boolean;
}

/** The handful of things the handlers need from a backend, which both wrappers provide. */
export interface DemoApp {
  handle(name: string, fn: (args: unknown[]) => Promise<unknown>): void;
  emit(name: string, value: unknown): void;
  ready?: boolean;
  running?: boolean;
  gpuInfo?: () => Promise<unknown> | unknown;
  camera?: { frame: { jpeg: Uint8Array } | null } | undefined;
}

/** The argument picker the real `str` helper provides, kept here so this module has no app import. */
const str = (args: unknown[], index: number): string => {
  const value = args[index];
  return typeof value === "string" ? value : "";
};

const bytesToBase64 = (bytes: Uint8Array): string => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
};

const pad = (value: number): string => String(value).padStart(2, "0");

const dateText = (ms: number): string => {
  const date = new Date(ms);
  return String(date.getFullYear()) + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
};

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

const digitsOf = (value: string): string => value.replace(/[^0-9]/g, "");


const PHOTO_PALETTES = [
  ["#8fb8e8", "#f6d3c0", "#5a6a86", "#fff3cf"],
  ["#f7b267", "#f4845f", "#2b2d42", "#ffe0a3"],
  ["#1d3557", "#457b9d", "#0b132b", "#f1faee"],
  ["#0b132b", "#3a506b", "#1c2541", "#f5d491"],
  ["#2b9348", "#55a630", "#1b4332", "#d8f3dc"],
  ["#b5179e", "#f72585", "#3a0ca3", "#ffd6ff"],
];

const photoSvg = (index: number, tall: boolean): string => {
  const [top, middle, ridge, sun] = PHOTO_PALETTES[index % PHOTO_PALETTES.length] ?? PHOTO_PALETTES[0]!;
  const width = tall ? 900 : 300;
  const height = tall ? 1200 : 300;
  const body =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + String(width) + '" height="' + String(height) +
    '" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="' + top + '"/><stop offset="0.7" stop-color="' + middle + '"/></linearGradient></defs>' +
    '<rect width="300" height="400" fill="url(#g)"/>' +
    '<circle cx="' + String(60 + (index * 37) % 180) + '" cy="' + String(90 + (index * 23) % 80) + '" r="' + String(18 + (index % 3) * 6) + '" fill="' + sun + '" opacity="0.85"/>' +
    '<path d="M0 250 L70 ' + String(190 + (index % 4) * 10) + ' L140 250 L210 ' + String(200 + (index % 5) * 8) + ' L300 260 L300 400 L0 400Z" fill="' + ridge + '" opacity="0.75"/>' +
    '<path d="M0 300 L80 ' + String(260 + (index % 3) * 10) + ' L160 305 L240 ' + String(265 + (index % 4) * 9) + ' L300 300 L300 400 L0 400Z" fill="' + ridge + '" opacity="0.95"/>' +
    '</svg>';
  return "data:image/svg+xml," + encodeURIComponent(body);
};

/** The gradient photos the tool has always made, with their times relative to `now`. */
const gradientPhotos = (now: () => number): { entries: PhotoEntry[]; thumbs: Map<string, string>; views: Map<string, string> } => {
  const current = new Date(now());
  const day = (offset: number, hours: number, minutes: number): number =>
    new Date(current.getFullYear(), current.getMonth(), current.getDate() - offset, hours, minutes).getTime();
  const seeds: Array<[number, number, number, number, number, string]> = [
    [0, 14, 32, 3264, 2448, "Ultrawide · 8 MP"],
    [0, 14, 30, 3264, 2448, "Ultrawide · 8 MP"],
    [0, 14, 27, 4032, 3024, "Wide · 12 MP"],
    [0, 14, 24, 3264, 2448, "Ultrawide · 8 MP"],
    [0, 14, 20, 4032, 3024, "Wide · 12 MP"],
    [1, 18, 12, 4032, 3024, "Wide · 12 MP"],
    [1, 18, 8, 3264, 2448, "Ultrawide · 8 MP"],
    [1, 18, 3, 4032, 3024, ""],
    [1, 17, 58, 3264, 2448, "Ultrawide · 8 MP"],
    [3, 11, 42, 3264, 2448, "Ultrawide · 8 MP"],
    [3, 11, 36, 4032, 3024, "Wide · 12 MP"],
    [3, 11, 30, 3264, 2448, "Ultrawide · 8 MP"],
    [3, 11, 24, 4032, 3024, ""],
  ];
  const entries = seeds.map(([offset, hours, minutes, width, height, camera], index) => {
    const takenAt = day(offset, hours, minutes);
    const at = new Date(takenAt);
    const name = "IMG_" + String(at.getFullYear()) + pad(at.getMonth() + 1) + pad(at.getDate()) + "_" + pad(at.getHours()) + pad(at.getMinutes()) + pad(index) + ".jpg";
    return { name, takenAt, width, height, camera, bytes: 2400000 + index * 137000 };
  });
  return {
    entries,
    thumbs: new Map(entries.map((entry, index) => [entry.name, photoSvg(index, false)])),
    views: new Map(entries.map((entry, index) => [entry.name, photoSvg(index, true)])),
  };
};

/**
 * Register every demo handler on `app` from already-parsed data. Both the Node wrapper and the
 * browser bridge call this; nothing here touches the filesystem or a Node built-in.
 * @param app
 * @param env
 */
export const createDemoHandlers = (app: DemoApp, env: DemoEnv): FakeBackend => {
  const now = env.now ?? Date.now;
  const minutesAgo = (minutes: number): number => now() - minutes * 60000;
  let serial = 0;
  const nextId = (prefix: string): string => prefix + String(++serial);

  app.handle("systemInfo", () => Promise.resolve({ ...env.system }));
  app.handle("saveReport", () => Promise.resolve("carlos-report-demo.txt"));
  app.handle("safeMode", () => Promise.resolve({ on: false, crashes: 0 }));
  app.handle("resetSettings", () => Promise.resolve(true));
  app.handle("eraseEverything", () => Promise.resolve(true));
  app.handle("exportData", () => Promise.resolve("carlos-export-demo.tar"));
  app.handle("exportFiles", () => Promise.resolve([]));
  app.handle("importData", () => Promise.resolve(true));
  app.handle("framePermission", () => Promise.resolve(undefined));
  app.handle("printPage", (args: unknown[]) => {
    const title = str(args, 1).replace(/[\u0000-\u001f\u007f\/\\:*?"<>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80).trim() || "page";
    return Promise.resolve("/home/demo/Documents/" + title + ".pdf");
  });
  app.handle("openAppPage", () => Promise.resolve(false));
  app.handle("sendAppPage", () => Promise.resolve(false));
  let locationEnabled = true;
  let locationUsers = 0;
  let locationPowered = false;
  let locationMode: "gps" | "place" = "gps";
  let locationPlace: { name: string; latitude: number; longitude: number } | null = null;
  app.handle("locationInUse", (args: unknown[]) => {
    const on = Array.isArray(args) && args[0] === true;
    locationUsers = Math.max(0, locationUsers + (on ? 1 : -1));
    locationPowered = locationEnabled && locationMode === "gps" && locationUsers > 0;
    return Promise.resolve(undefined);
  });
  app.handle("locateOnce", () => {
    if (!locationEnabled) return Promise.resolve(null);
    if (locationMode === "place") {
      return Promise.resolve(locationPlace === null ? null : { latitude: locationPlace.latitude, longitude: locationPlace.longitude });
    }
    locationPowered = true;
    return Promise.resolve({ latitude: -22.9, longitude: -43.2 });
  });
  app.handle("setLocation", (args: unknown[]) => {
    locationEnabled = Array.isArray(args) && args[0] === true;
    locationPowered = locationEnabled && locationMode === "gps" && locationUsers > 0;
    return Promise.resolve(undefined);
  });
  app.handle("setLocationSource", (args: unknown[]) => {
    const input = Array.isArray(args) && typeof args[0] === "object" && args[0] !== null ? args[0] as Record<string, unknown> : {};
    locationMode = input["source"] === "place" ? "place" : "gps";
    const place = input["place"];
    if (locationMode === "place" && typeof place === "object" && place !== null) {
      const p = place as Record<string, unknown>;
      const name = typeof p["name"] === "string" ? p["name"] : "";
      const latitude = Number(p["latitude"]);
      const longitude = Number(p["longitude"]);
      locationPlace = name.length > 0 && Number.isFinite(latitude) && Number.isFinite(longitude) ? { name, latitude, longitude } : null;
    } else {
      locationPlace = null;
    }
    locationPowered = locationEnabled && locationMode === "gps" && locationUsers > 0;
    return Promise.resolve(undefined);
  });
  app.handle("locationStatus", () => Promise.resolve({ enabled: locationEnabled, source: true, on: locationPowered, mode: locationMode }));

  // A workout that runs along a short loop by the Aterro do Flamengo, its sample every second.
  const workoutLoop: Array<[number, number]> = [
    [-22.9279, -43.1735],
    [-22.9282, -43.1729],
    [-22.9286, -43.1722],
    [-22.9291, -43.1716],
    [-22.9297, -43.1711],
    [-22.9303, -43.1708],
    [-22.9310, -43.1707],
    [-22.9317, -43.1709],
    [-22.9323, -43.1713],
    [-22.9328, -43.1719],
    [-22.9332, -43.1727],
    [-22.9334, -43.1736],
    [-22.9333, -43.1745],
    [-22.9330, -43.1753],
    [-22.9325, -43.1759],
    [-22.9319, -43.1763],
    [-22.9312, -43.1764],
    [-22.9305, -43.1763],
    [-22.9299, -43.1760],
    [-22.9294, -43.1756],
    [-22.9290, -43.1751],
    [-22.9286, -43.1745],
    [-22.9282, -43.1740],
    [-22.9279, -43.1735],
  ];
  const workoutKinds: WorkoutKind[] = ["run", "walk", "ride", "strength", "other"];
  let demoWorkout: WorkoutState | null = null;
  let demoSamples: WorkoutSample[] = [];
  let demoSampleIndex = 0;
  let demoSampleTimer: ReturnType<typeof setInterval> | null = null;
  let demoWorkoutSerial = 0;
  let demoWorkoutUpdate = 0;
  let demoWorkoutAnnounce = 0;
  const workoutView = (): WorkoutState | null => demoWorkout === null ? null : {
    ...demoWorkout,
    figures: demoWorkout.figures.map((figure) => ({ ...figure })),
    gps: { ...demoWorkout.gps },
  };
  const stopDemoSamples = (): void => {
    if (demoSampleTimer === null) return;
    clearInterval(demoSampleTimer);
    demoSampleTimer = null;
  };
  const startDemoSamples = (): void => {
    stopDemoSamples();
    demoSampleTimer = setInterval(() => {
      if (demoWorkout === null || demoWorkout.state !== "recording") return;
      const point = workoutLoop[demoSampleIndex % workoutLoop.length] ?? workoutLoop[0]!;
      demoSampleIndex += 1;
      const sample: WorkoutSample = { at: now(), lat: point[0], lon: point[1], alt: 3, accuracy: 5, speed: 2.9, heading: 90 };
      demoSamples.push(sample);
      app.emit("workoutSample", { id: demoWorkout.id, ...sample });
    }, 1000);
    if (typeof demoSampleTimer.unref === "function") demoSampleTimer.unref();
  };
  app.handle("workoutStart", (args: unknown[]) => {
    const appId = str(args, 0) || "fitness";
    const kind = str(args, 1) as WorkoutKind;
    const gps = args[2] === true;
    if (demoWorkout !== null) throw new Error("a workout is already running in " + demoWorkout.app);
    if (!workoutKinds.includes(kind)) throw new Error("kind must be run, walk, ride, strength or other");
    demoWorkoutSerial += 1;
    demoWorkout = {
      id: "demo-workout-" + String(demoWorkoutSerial),
      app: appId,
      kind,
      state: "recording",
      startedAt: now(),
      title: "",
      figures: [],
      gps: { on: gps, fix: false, accuracy: 0 },
    };
    demoSamples = [];
    demoSampleIndex = 0;
    demoWorkoutUpdate = 0;
    demoWorkoutAnnounce = 0;
    if (gps) startDemoSamples();
    app.emit("workout", workoutView());
    return Promise.resolve({ id: demoWorkout.id });
  });
  const otherApp = (appId: string, id: string): void => {
    if (demoWorkout !== null && demoWorkout.app !== appId) throw new Error(appId + " has no workout " + id);
  };
  app.handle("workoutUpdate", (args: unknown[]) => {
    const appId = str(args, 0);
    const id = str(args, 1);
    otherApp(appId, id);
    const current = demoWorkout;
    if (current === null || current.id !== id) return Promise.resolve(false);
    const at = now();
    if (at - demoWorkoutUpdate < 1000) return Promise.resolve(false);
    demoWorkoutUpdate = at;
    current.title = str(args, 2).trim().slice(0, 60);
    const figures: WorkoutFigure[] = [];
    if (Array.isArray(args[3])) {
      for (const item of args[3] as unknown[]) {
        if (figures.length >= 4) break;
        const record = recordOf(item);
        if (record === null) continue;
        figures.push({ label: str([record["label"]], 0).trim().slice(0, 40), value: str([record["value"]], 0).trim().slice(0, 40) });
      }
    }
    current.figures = figures;
    app.emit("workout", workoutView());
    return Promise.resolve(true);
  });
  app.handle("workoutControl", (args: unknown[]) => {
    const appId = str(args, 0);
    const id = str(args, 1);
    const action = str(args, 2);
    const from = str(args, 3);
    otherApp(appId, id);
    const current = demoWorkout;
    if (current === null || current.id !== id) return Promise.resolve(false);
    if (action === "pause") current.state = "paused";
    else if (action === "resume") current.state = "recording";
    else if (action === "end") {
      stopDemoSamples();
      demoWorkout = null;
    }
    app.emit("workout", workoutView());
    if (from !== "app") app.emit("workoutControl", { id, action, from });
    return Promise.resolve(true);
  });
  app.handle("workoutSamples", (args: unknown[]) => {
    const appId = str(args, 0);
    const id = str(args, 1);
    otherApp(appId, id);
    const since = typeof args[2] === "number" ? args[2] : 0;
    return Promise.resolve(demoSamples.filter((sample) => sample.at > since).slice(0, 5000).map((sample) => ({ ...sample })));
  });
  app.handle("workoutAnnounce", (args: unknown[]) => {
    const appId = str(args, 0);
    const id = str(args, 1);
    otherApp(appId, id);
    const at = now();
    if (demoWorkout === null || demoWorkout.id !== id) return Promise.resolve(false);
    if (at - demoWorkoutAnnounce < 30000) return Promise.resolve(false);
    demoWorkoutAnnounce = at;
    app.emit("workoutAnnounce", { id, text: str(args, 2).trim().slice(0, 80) });
    return Promise.resolve(true);
  });
  app.handle("workoutState", () => Promise.resolve(workoutView()));

  // The day's steps: 6,240 by hour, and days that fall off as they go back.
  const demoByHour: number[] = [0, 0, 0, 0, 0, 0, 40, 210, 780, 420, 160, 380, 620, 540, 310, 260, 430, 690, 750, 410, 150, 90, 0, 0];
  app.handle("activityToday", () => Promise.resolve({ available: true, steps: demoByHour.reduce((sum, value) => sum + value, 0), activeMinutes: 74, byHour: [...demoByHour] }));
  app.handle("activityDays", (args: unknown[]) => {
    const from = str(args, 0);
    const to = str(args, 1);
    const pattern = /^\d{4}-\d{2}-\d{2}$/;
    if (!pattern.test(from) || !pattern.test(to)) throw new Error("from and to must be YYYY-MM-DD");
    const start = Date.parse(from + "T00:00:00Z");
    const end = Date.parse(to + "T00:00:00Z");
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) throw new Error("from must be before to");
    const count = Math.round((end - start) / 86400000) + 1;
    if (count > 366) throw new Error("at most 366 days");
    const days: ActivityDay[] = [];
    for (let at = start; at <= end; at += 86400000) {
      const index = Math.round((end - at) / 86400000);
      const byHour = demoByHour.map((value) => Math.max(0, value - index * 7));
      const steps = byHour.reduce((sum, value) => sum + value, 0);
      days.push({ date: new Date(at).toISOString().slice(0, 10), steps, activeMinutes: Math.max(0, 74 - index), byHour });
    }
    return Promise.resolve(days);
  });

  // Two Bluetooth heart-rate straps: a Polar H10 with a battery, and an Amazfit Bip without one.
  const demoHeartFound: HeartDevice[] = [
    { id: "C8:1F:2A:3B:4C:5D", name: "Polar H10", rssi: -58, battery: 82, paired: false },
    { id: "E7:2B:4C:6D:8E:0F", name: "Amazfit Bip", rssi: -72, battery: -1, paired: true },
  ];
  const demoHeartOwners: Record<string, string> = {};
  const demoHeartConnected: Record<string, boolean> = {};
  const demoHeartTimers: Record<string, ReturnType<typeof setInterval>> = {};
  const stopDemoHeart = (id: string): void => {
    const timer = demoHeartTimers[id];
    if (timer !== undefined) {
      clearInterval(timer);
      delete demoHeartTimers[id];
    }
  };
  const demoHeartList = (): HeartDevice[] => demoHeartFound.map((device) => ({ ...device }));
  app.handle("heartScan", () => {
    app.emit("heartDevices", demoHeartList());
    return Promise.resolve(demoHeartList());
  });
  app.handle("heartConnect", (args: unknown[]) => {
    const appId = str(args, 0) || "fitness";
    const id = str(args, 1).toUpperCase();
    const owner = demoHeartOwners[id];
    if (owner !== undefined && owner !== appId) return Promise.resolve({ ok: false, reason: id + " belongs to " + owner } satisfies HeartResult);
    const found = demoHeartFound.find((device) => device.id.toUpperCase() === id);
    if (found === undefined) return Promise.resolve({ ok: false, reason: "the device was not found" } satisfies HeartResult);
    demoHeartOwners[id] = appId;
    demoHeartConnected[id] = true;
    stopDemoHeart(id);
    const emitRate = (): void => {
      const at = now();
      const bpm = 150 + (Math.round(at / 1000) % 5) - 2;
      app.emit("heartRate", { device: id, app: appId, at, bpm, rr: [60 / bpm], contact: true });
    };
    emitRate();
    if (found.name === "Polar H10") {
      const timer = setInterval(emitRate, 1000);
      if (typeof timer.unref === "function") timer.unref();
      demoHeartTimers[id] = timer;
    }
    return Promise.resolve({ ok: true, reason: "" } satisfies HeartResult);
  });
  app.handle("heartDisconnect", (args: unknown[]) => {
    const id = str(args, 0).toUpperCase();
    stopDemoHeart(id);
    demoHeartConnected[id] = false;
    return Promise.resolve(true);
  });
  app.handle("heartForget", (args: unknown[]) => {
    const appId = str(args, 0) || "fitness";
    const id = str(args, 1).toUpperCase();
    const owner = demoHeartOwners[id];
    if (owner !== undefined && owner !== appId) return Promise.resolve(false);
    stopDemoHeart(id);
    demoHeartConnected[id] = false;
    delete demoHeartOwners[id];
    return Promise.resolve(true);
  });
  app.handle("heartDevices", (args: unknown[]) => {
    const appId = str(args, 0) || "fitness";
    const list: HeartOwnedDevice[] = [];
    for (const device of demoHeartFound) {
      if (demoHeartOwners[device.id.toUpperCase()] !== appId) continue;
      list.push({ ...device, connected: demoHeartConnected[device.id.toUpperCase()] === true });
    }
    return Promise.resolve(list);
  });
  // Bluetooth for apps: one granted Kitchen Scale, with the Weight Scale service (0x181D) and its
  // Weight Measurement characteristic (0x2A9D), which notifies a new weight every second.
  const demoWeightService = "0000181d-0000-1000-8000-00805f9b34fb";
  const demoWeightCharacteristic = "00002a9d-0000-1000-8000-00805f9b34fb";
  const demoBatteryService = "0000180f-0000-1000-8000-00805f9b34fb";
  const demoWeightValues = ["ABQ3", "AB43", "AHg3", "ANg2"];
  const demoAppGrants: Record<string, BluetoothAppDevice[]> = {
    fitness: [{ id: "C4:7A:19:3B:52:0E", name: "Kitchen Scale", connected: false, services: [demoWeightService, demoBatteryService] }],
  };
  const demoAppNotifyTimers: Record<string, ReturnType<typeof setInterval>> = {};
  const demoAppGrant = (appId: string, id: string): BluetoothAppDevice | undefined => {
    const key = id.trim().toUpperCase();
    return (demoAppGrants[appId] ?? []).find((device) => device.id.toUpperCase() === key);
  };
  const demoAppServices = (device: BluetoothAppDevice): BluetoothAppService[] => {
    const services: BluetoothAppService[] = [
      { uuid: demoWeightService, characteristics: [{ uuid: demoWeightCharacteristic, properties: ["read", "notify"] }] },
      { uuid: demoBatteryService, characteristics: [] },
    ];
    return services.filter((service) => device.services.includes(service.uuid));
  };
  const stopDemoAppNotify = (appId: string, id: string): void => {
    const key = appId + "|" + id.toUpperCase();
    const timer = demoAppNotifyTimers[key];
    if (timer !== undefined) {
      clearInterval(timer);
      delete demoAppNotifyTimers[key];
    }
  };
  app.handle("bluetoothAppDevices", (args: unknown[]) => {
    const appId = str(args, 0);
    return Promise.resolve((demoAppGrants[appId] ?? []).map((device) => ({ ...device, services: device.services.slice() })));
  });
  app.handle("bluetoothAppGrant", (args: unknown[]) => {
    const appId = str(args, 0);
    const id = str(args, 1).trim();
    const name = str(args, 2).trim() || id;
    if (id.length > 0) {
      const list = demoAppGrants[appId] ?? [];
      const existing = list.find((device) => device.id.toUpperCase() === id.toUpperCase());
      const services: string[] = existing === undefined ? [] : existing.services.slice();
      const raw = args[3];
      if (Array.isArray(raw)) {
        for (const item of raw) {
          if (typeof item !== "string" || item.length === 0) continue;
          const uuid = demoFullUuid(item);
          if (uuid.length > 0 && !services.includes(uuid)) services.push(uuid);
        }
      }
      if (existing === undefined) list.push({ id, name, connected: false, services });
      else {
        existing.name = name;
        existing.services = services;
      }
      demoAppGrants[appId] = list;
    }
    return Promise.resolve((demoAppGrants[appId] ?? []).map((device) => ({ ...device, services: device.services.slice() })));
  });
  app.handle("bluetoothAppForget", (args: unknown[]) => {
    const appId = str(args, 0);
    const id = str(args, 1);
    const list = demoAppGrants[appId] ?? [];
    const at = list.findIndex((device) => device.id.toUpperCase() === id.trim().toUpperCase());
    if (at < 0) return Promise.resolve(false);
    stopDemoAppNotify(appId, id);
    list.splice(at, 1);
    return Promise.resolve(true);
  });
  app.handle("bluetoothAppConnect", (args: unknown[]) => {
    const appId = str(args, 0);
    const device = demoAppGrant(appId, str(args, 1));
    if (device === undefined) return Promise.resolve({ ok: false, reason: "the device was not granted to this app", services: [] } satisfies BluetoothAppConnectResult);
    device.connected = true;
    return Promise.resolve({ ok: true, reason: "", services: demoAppServices(device) } satisfies BluetoothAppConnectResult);
  });
  app.handle("bluetoothAppDisconnect", (args: unknown[]) => {
    const appId = str(args, 0);
    const id = str(args, 1);
    const device = demoAppGrant(appId, id);
    if (device !== undefined) device.connected = false;
    stopDemoAppNotify(appId, id);
    return Promise.resolve({ ok: true, reason: "" } satisfies BluetoothAppResult);
  });
  app.handle("bluetoothAppRead", (args: unknown[]) => {
    const appId = str(args, 0);
    const device = demoAppGrant(appId, str(args, 1));
    if (device === undefined) return Promise.resolve({ ok: false, reason: "the device was not granted to this app", value: "" } satisfies BluetoothAppReadResult);
    return Promise.resolve({ ok: true, reason: "", value: demoWeightValues[0] ?? "" } satisfies BluetoothAppReadResult);
  });
  app.handle("bluetoothAppWrite", (args: unknown[]) => {
    const appId = str(args, 0);
    const device = demoAppGrant(appId, str(args, 1));
    if (device === undefined) return Promise.resolve({ ok: false, reason: "the device was not granted to this app" } satisfies BluetoothAppResult);
    return Promise.resolve({ ok: true, reason: "" } satisfies BluetoothAppResult);
  });
  app.handle("bluetoothAppNotify", (args: unknown[]) => {
    const appId = str(args, 0);
    const id = str(args, 1);
    const device = demoAppGrant(appId, id);
    if (device === undefined) return Promise.resolve({ ok: false, reason: "the device was not granted to this app" } satisfies BluetoothAppResult);
    stopDemoAppNotify(appId, id);
    if (args[4] === true) {
      let step = 0;
      const timer = setInterval(() => {
        const value = demoWeightValues[step % demoWeightValues.length] ?? "";
        step += 1;
        app.emit("bluetoothAppValue", { app: appId, device: device.id, service: demoWeightService, characteristic: demoWeightCharacteristic, value });
      }, 1000);
      if (typeof timer.unref === "function") timer.unref();
      demoAppNotifyTimers[appId + "|" + id.toUpperCase()] = timer;
    }
    return Promise.resolve({ ok: true, reason: "" } satisfies BluetoothAppResult);
  });
  // The picker's scan: the granted Kitchen Scale, a heart-rate strap and an unnamed beacon, kept
  // only while they advertise one of the services asked for (all of them when none is).
  const demoHeartService = "0000180d-0000-1000-8000-00805f9b34fb";
  const demoBeaconService = "0000feaa-0000-1000-8000-00805f9b34fb";
  const demoAppFound: BluetoothAppFound[] = [
    { id: "C4:7A:19:3B:52:0E", name: "Kitchen Scale", rssi: -52, uuids: [demoWeightService], paired: true },
    { id: "C8:1F:2A:3B:4C:5D", name: "Polar H10", rssi: -58, uuids: [demoHeartService], paired: false },
    { id: "74:9A:9C:03:C2:82", name: "", rssi: -80, uuids: [demoBeaconService], paired: false },
  ];
  const demoFullUuid = (value: string): string => {
    const text = value.trim().toLowerCase().replace(/[{}-]/g, "");
    if (text.length === 4) return "0000" + text + "-0000-1000-8000-00805f9b34fb";
    if (text.length === 8) return text + "-0000-1000-8000-00805f9b34fb";
    return value.trim().toLowerCase();
  };
  const demoScanServices = (args: unknown[]): string[] => {
    const value = args[0];
    const list: string[] = [];
    if (!Array.isArray(value)) return list;
    for (const item of value) if (typeof item === "string" && item.length > 0) list.push(demoFullUuid(item));
    return list;
  };
  app.handle("bluetoothAppScan", (args: unknown[]) => {
    const services = demoScanServices(args);
    const found = demoAppFound.filter((device) => services.length === 0 || device.uuids.some((uuid) => services.includes(uuid)));
    const list = found.map((device) => ({ ...device, uuids: device.uuids.slice() }));
    app.emit("bluetoothAppFound", list);
    return Promise.resolve(list);
  });
  app.handle("bluetoothAppScanStop", () => Promise.resolve(false));
  // The system's Bluetooth: two paired devices, two found while scanning, and a passkey to confirm
  // before the found one pairs.
  let demoBluetoothPowered = true;
  let demoBluetoothName = "carlOS";
  let demoBluetoothScanning = false;
  let demoBluetoothScanTimer: ReturnType<typeof setTimeout> | null = null;
  let demoBluetoothAsks = 0;
  const demoBluetoothPaired: BluetoothDevice[] = [
    { id: "AC:80:0A:12:34:56", name: "Sony WH-1000XM4", kind: "headset", paired: true, connected: true, battery: 80, rssi: null },
    { id: "D4:3A:2C:5B:6E:90", name: "Keychron K2", kind: "keyboard", paired: true, connected: false, battery: -1, rssi: null },
  ];
  const demoBluetoothFound: BluetoothDevice[] = [
    { id: "F1:2A:3B:4C:5D:6E", name: "JBL Flip 6", kind: "speaker", paired: false, connected: false, battery: -1, rssi: -61 },
    { id: "9B:8C:7D:6E:5F:40", name: "Galaxy Watch", kind: "watch", paired: false, connected: false, battery: 64, rssi: -74 },
    { id: "74:9A:9C:03:C2:82", name: "74-9A-9C-03-C2-82", kind: "other", paired: false, connected: false, battery: -1, rssi: -80 },
    { id: "5E:11:22:33:44:55", name: "5E:11:22:33:44:55", kind: "other", paired: false, connected: false, battery: -1, rssi: -85 },
    { id: "A1:B2:C3:D4:E5:F6", name: "A1-B2-C3-D4-E5-F6", kind: "other", paired: false, connected: false, battery: -1, rssi: -90 },
  ];
  const demoBluetoothPending = new Map<string, { resolve: (result: BluetoothResult) => void; timer: ReturnType<typeof setTimeout>; id: string }>();
  const demoBluetoothAll = (): BluetoothDevice[] => {
    const list = demoBluetoothPaired.map((device) => ({ ...device }));
    if (!demoBluetoothScanning) return list;
    for (const device of demoBluetoothFound) {
      if (list.some((entry) => entry.id === device.id)) continue;
      list.push({ ...device });
    }
    return list;
  };
  const demoBluetoothState = (): BluetoothState => ({ available: true, present: true, powered: demoBluetoothPowered, name: demoBluetoothName, scanning: demoBluetoothScanning, devices: demoBluetoothAll(), reason: "" });
  const emitDemoBluetooth = (): void => app.emit("bluetoothState", demoBluetoothState());
  const stopDemoBluetoothScan = (): void => {
    if (demoBluetoothScanTimer !== null) {
      clearTimeout(demoBluetoothScanTimer);
      demoBluetoothScanTimer = null;
    }
    demoBluetoothScanning = false;
  };
  const demoBluetoothDevice = (id: string): BluetoothDevice | undefined => {
    const key = id.trim().toUpperCase();
    return [...demoBluetoothPaired, ...demoBluetoothFound].find((device) => device.id.toUpperCase() === key);
  };
  app.handle("bluetoothState", () => Promise.resolve(demoBluetoothState()));
  app.handle("bluetoothSetPowered", (args: unknown[]) => {
    demoBluetoothPowered = args[0] === true;
    if (!demoBluetoothPowered) stopDemoBluetoothScan();
    emitDemoBluetooth();
    return Promise.resolve({ ok: true, reason: "", state: demoBluetoothState() } satisfies BluetoothStateResult);
  });
  app.handle("bluetoothSetName", (args: unknown[]) => {
    const name = str(args, 0).trim();
    if (name.length > 0) demoBluetoothName = name;
    emitDemoBluetooth();
    return Promise.resolve({ ok: name.length > 0, reason: name.length > 0 ? "" : "a name is needed", state: demoBluetoothState() } satisfies BluetoothStateResult);
  });
  app.handle("bluetoothScan", (args: unknown[]) => {
    const on = args[0] === true;
    stopDemoBluetoothScan();
    demoBluetoothScanning = on;
    if (on) {
      const timer = setTimeout(() => {
        demoBluetoothScanTimer = null;
        demoBluetoothScanning = false;
        emitDemoBluetooth();
      }, 30000);
      if (typeof timer.unref === "function") timer.unref();
      demoBluetoothScanTimer = timer;
    }
    emitDemoBluetooth();
    return Promise.resolve({ ok: true, reason: "", state: demoBluetoothState() } satisfies BluetoothStateResult);
  });
  app.handle("bluetoothPair", (args: unknown[]) => {
    const device = demoBluetoothDevice(str(args, 0));
    if (device === undefined) return Promise.resolve({ ok: false, reason: "the device was not found" } satisfies BluetoothResult);
    if (device.paired) return Promise.resolve({ ok: true, reason: "" } satisfies BluetoothResult);
    demoBluetoothAsks += 1;
    const askId = "bt-" + String(demoBluetoothAsks);
    return new Promise<BluetoothResult>((resolve) => {
      const timer = setTimeout(() => {
        demoBluetoothPending.delete(askId);
        resolve({ ok: false, reason: "the passkey was not confirmed" });
      }, 30000);
      if (typeof timer.unref === "function") timer.unref();
      demoBluetoothPending.set(askId, { resolve, timer, id: device.id });
      app.emit("bluetoothAsk", { askId, device: device.id, name: device.name, kind: "confirm", passkey: 123456 });
    });
  });
  app.handle("bluetoothAnswer", (args: unknown[]) => {
    const askId = str(args, 0);
    const accept = args[1] === true;
    const pending = demoBluetoothPending.get(askId);
    if (pending === undefined) return Promise.resolve(undefined);
    demoBluetoothPending.delete(askId);
    clearTimeout(pending.timer);
    const device = demoBluetoothFound.find((entry) => entry.id === pending.id);
    if (device !== undefined && accept) {
      demoBluetoothPaired.push({ ...device, paired: true, connected: true, rssi: null });
    }
    emitDemoBluetooth();
    pending.resolve(accept ? { ok: true, reason: "" } : { ok: false, reason: "the passkey did not match" });
    return Promise.resolve(undefined);
  });
  app.handle("bluetoothConnect", (args: unknown[]) => {
    const device = demoBluetoothDevice(str(args, 0));
    if (device === undefined) return Promise.resolve({ ok: false, reason: "the device was not found" } satisfies BluetoothResult);
    device.connected = true;
    emitDemoBluetooth();
    return Promise.resolve({ ok: true, reason: "" } satisfies BluetoothResult);
  });
  app.handle("bluetoothDisconnect", (args: unknown[]) => {
    const device = demoBluetoothDevice(str(args, 0));
    if (device === undefined) return Promise.resolve({ ok: false, reason: "the device was not found" } satisfies BluetoothResult);
    device.connected = false;
    emitDemoBluetooth();
    return Promise.resolve({ ok: true, reason: "" } satisfies BluetoothResult);
  });
  app.handle("bluetoothForget", (args: unknown[]) => {
    const key = str(args, 0).trim().toUpperCase();
    const at = demoBluetoothPaired.findIndex((device) => device.id.toUpperCase() === key);
    if (at < 0) return Promise.resolve({ ok: false, reason: "the device was not found" } satisfies BluetoothResult);
    demoBluetoothPaired.splice(at, 1);
    emitDemoBluetooth();
    return Promise.resolve({ ok: true, reason: "" } satisfies BluetoothResult);
  });
  let demoZone = "America/Sao_Paulo";
  const zoneState = () => ({ zone: demoZone, networkCountry: "BR", networkOffset: -180, countryZones: ["America/Noronha", "America/Belem", "America/Fortaleza", "America/Recife", "America/Araguaina", "America/Maceio", "America/Bahia", "America/Sao_Paulo", "America/Campo_Grande", "America/Cuiaba", "America/Santarem", "America/Porto_Velho", "America/Boa_Vista", "America/Manaus", "America/Eirunepe", "America/Rio_Branco"], state: "idle" as const, message: "" });
  app.handle("timeZone", () => Promise.resolve(zoneState()));
  app.handle("timeZones", () => Promise.resolve([
    { zone: "America/Sao_Paulo", countries: ["BR"] },
    { zone: "America/Manaus", countries: ["BR"] },
    { zone: "Europe/Lisbon", countries: ["PT"] },
    { zone: "Europe/London", countries: ["GB", "GG", "IM", "JE"] },
    { zone: "America/New_York", countries: ["US"] },
    { zone: "UTC", countries: [] },
  ]));
  app.handle("setTimeZone", (args: unknown[]) => {
    demoZone = str(args, 0) || demoZone;
    return Promise.resolve(zoneState());
  });
  // carlOS's own logins, in memory: two made-up GitHub ones, and the same answers the real store gives.
  const demoLoginOrigin = (origin: string): string => {
    const value = origin.toLowerCase();
    if (!/^(https:\/\/[a-z0-9._-]+|http:\/\/(?:localhost|127\.0\.0\.1))(?::([0-9]{1,5}))?$/.test(value)) {
      throw new Error("origin must be https://host or http://localhost, with a port");
    }
    return value;
  };
  const demoLoginUsername = (username: string): string => {
    if (username.length > 256) throw new Error("username must be at most 256 characters");
    if (username.includes("\0")) throw new Error("username must not contain NUL");
    return username;
  };
  const demoLoginPassword = (password: string): string => {
    if (password.length < 1 || password.length > 512) throw new Error("password must be 1 to 512 characters");
    if (password.includes("\0")) throw new Error("password must not contain NUL");
    return password;
  };
  const demoLoginSaved = (login: DemoLogin): SavedLogin => ({
    id: login.id,
    origin: login.origin,
    username: login.username,
    created: login.created,
    used: login.used,
  });
  let demoLogins: DemoLogin[] = [
    { id: "login-github-ana", origin: "https://github.com", username: "ana@example.com", password: "demo-paper-lantern", created: minutesAgo(120), used: 0 },
    { id: "login-github-work", origin: "https://github.com", username: "ana-work", password: "demo-orange-kettle", created: minutesAgo(30), used: 0 },
  ];
  let demoNever: string[] = [];
  app.handle("logins", (args: unknown[]) => {
    const wanted = str(args, 0).toLowerCase();
    const list = demoLogins.filter((login) => wanted.length === 0 || login.origin === wanted).map(demoLoginSaved);
    list.sort((a, b) => (a.origin < b.origin ? -1 : a.origin > b.origin ? 1 : a.username < b.username ? -1 : a.username > b.username ? 1 : 0));
    return Promise.resolve(list);
  });
  app.handle("loginPassword", (args: unknown[]) => {
    const id = str(args, 0);
    const login = demoLogins.find((entry) => entry.id === id);
    if (login === undefined) return Promise.resolve(null);
    login.used = now();
    return Promise.resolve(login.password);
  });
  app.handle("saveLogin", (args: unknown[]) => {
    const origin = demoLoginOrigin(str(args, 0));
    const username = demoLoginUsername(str(args, 1));
    const password = demoLoginPassword(str(args, 2));
    const existing = demoLogins.find((login) => login.origin === origin && login.username === username);
    if (existing !== undefined) {
      existing.password = password;
      return Promise.resolve(demoLoginSaved(existing));
    }
    const login: DemoLogin = { id: nextId("login-"), origin, username, password, created: now(), used: 0 };
    demoLogins.push(login);
    return Promise.resolve(demoLoginSaved(login));
  });
  app.handle("offerLogin", (args: unknown[]) => {
    const origin = demoLoginOrigin(str(args, 0));
    const username = demoLoginUsername(str(args, 1));
    const password = demoLoginPassword(str(args, 2));
    if (demoNever.includes(origin)) return Promise.resolve({ ask: "none" } satisfies LoginOffer);
    const existing = demoLogins.find((login) => login.origin === origin && login.username === username);
    if (existing !== undefined && existing.password === password) return Promise.resolve({ ask: "none" } satisfies LoginOffer);
    if (existing !== undefined) return Promise.resolve({ ask: "update", id: existing.id } satisfies LoginOffer);
    if (username.length > 0) {
      const unnamed = demoLogins.find((login) => login.origin === origin && login.username.length === 0 && login.password === password);
      if (unnamed !== undefined) {
        unnamed.username = username;
        return Promise.resolve({ ask: "none" } satisfies LoginOffer);
      }
    }
    return Promise.resolve({ ask: "save" } satisfies LoginOffer);
  });
  app.handle("removeLogin", (args: unknown[]) => {
    const id = str(args, 0);
    const at = demoLogins.findIndex((login) => login.id === id);
    if (at < 0) return Promise.resolve(false);
    demoLogins = demoLogins.filter((login) => login.id !== id);
    return Promise.resolve(true);
  });
  app.handle("neverSaveLogins", () => Promise.resolve([...demoNever]));
  app.handle("setNeverSaveLogin", (args: unknown[]) => {
    const origin = demoLoginOrigin(str(args, 0));
    const never = args[1] === true;
    const at = demoNever.indexOf(origin);
    if (never && at < 0) demoNever = [...demoNever, origin];
    else if (!never && at >= 0) demoNever = demoNever.filter((entry) => entry !== origin);
    return Promise.resolve([...demoNever]);
  });
  let person = env.freshPerson === true
    ? { name: "", picture: null as string | null }
    : { name: "Jane Doe", picture: env.profilePicture };
  app.handle("me", () => Promise.resolve({ ...person }));
  app.handle("setMe", (args: unknown[]) => {
    const input = recordOf(args[0]);
    const name = typeof input["name"] === "string" ? input["name"].trim().slice(0, 80) : "";
    const picture = typeof input["picture"] === "string" && input["picture"].length > 0 ? input["picture"] : null;
    person = { name, picture };
    return Promise.resolve({ ...person });
  });
  // The owner's secret with made-up values, kept in memory as identity keeps its record: a PIN set
  // under the earlier rule of 4 to 12 digits, which 2468 opens. A change is checked as identity
  // checks it, the new secret's fit before the current one, so the sheet can be tried without a phone.
  const demoRules: SecretRules = { pin: [6, 12], password: [8, 128] };
  let demoSecret: SecretKind = { kind: "pin", min: 4, max: 12 };
  let demoSecretText = "2468";
  app.handle("secretKind", () => Promise.resolve({ ...demoSecret }));
  app.handle("secretRules", () => Promise.resolve({ pin: [...demoRules.pin], password: [...demoRules.password] }));
  app.handle("unlock", (args: unknown[]) => Promise.resolve({ ok: str(args, 0) === demoSecretText, wait: 0 }));
  app.handle("lock", () => Promise.resolve(undefined));
  app.handle("changeSecret", (args: unknown[]) => {
    const kind = args[0];
    const next = str(args, 2);
    const answer = (result: Change["result"]): Promise<Change> => Promise.resolve({ result, wait: 0 });
    let secret: SecretKind = { kind: "none", min: 0, max: 0 };
    if (kind === "pin" || kind === "password") {
      const [min, max] = demoRules[kind];
      const size = new TextEncoder().encode(next).length;
      const fits = kind === "pin" ? /^[0-9]*$/.test(next) : [...next].every((char) => char >= " " && char !== "\x7f");
      if (!fits || size < min || size > max) return answer("unfit");
      secret = { kind, min, max };
    } else if (kind !== "none" || next !== "") return answer("unfit");
    if (str(args, 1) !== demoSecretText) return answer("wrong");
    demoSecret = secret;
    demoSecretText = next;
    return answer("changed");
  });
  // The demo has no pending requests to approve.
  app.handle("pending", () => Promise.resolve(null));
  app.handle("request", (args: unknown[]) => Promise.resolve({ number: 1, requester: "app", operation: str(args, 0) } satisfies Approval));
  app.handle("approve", () => Promise.resolve({ ok: false, wait: 0 }));
  app.handle("deny", () => Promise.resolve(undefined));

  // Tasks: `tasks.json`'s projects, tasks and duties, as the stores are seeded with them.
  const tasksFile = env.data.tasks;
  const today = dateText(now());
  let taskClock = 0;
  const stamp = (): number => 1764000000000 + ++taskClock;
  const projects: Project[] = tasksFile.projects.map((project) => ({ ...project, created: stamp() }));
  const validProject = (value: unknown): string | null =>
    typeof value === "string" && projects.some((project) => project.id === value) ? value : null;
  const dueOfDays = (days: number | null | undefined): string | null =>
    typeof days === "number" ? dateText(now() + days * 86400000) : null;
  const tasks: Task[] = tasksFile.tasks.map((seed) => ({
    id: nextId("task-"),
    title: seed.title,
    project: validProject(seed.project),
    due: dueOfDays(seed.dueInDays),
    time: seed.time ?? null,
    today: seed.today === true,
    done: seed.done === true,
    doneAt: seed.done === true ? stamp() : null,
    created: stamp(),
  }));
  const duties: Duty[] = tasksFile.duties.map((seed) => ({
    id: nextId("duty-"),
    title: seed.title,
    days: [...seed.days],
    time: seed.time,
    doneOn: seed.doneToday ? today : null,
    streak: seed.streak,
    created: stamp(),
  }));

  // Messages: `conversations.json`'s threads in memory; a sent message joins its own thread.
  const conversationSeeds = env.data.conversations;
  const messageOf = (number: string, seed: MessageSeed): Message => ({
    id: nextId("msg-"),
    number,
    text: seed.text,
    at: minutesAgo(seed.offset),
    mine: seed.mine,
    state: seed.mine ? "sent" : "received",
    read: seed.read,
  });
  const conversationsState = conversationSeeds.map((seed) => ({
    number: seed.number,
    messages: [...seed.messages].sort((left, right) => right.offset - left.offset).map((message) => messageOf(seed.number, message)),
  }));
  const conversationList = (): Conversation[] =>
    conversationsState
      .map((thread) => {
        const ordered = [...thread.messages].sort((left, right) => left.at - right.at);
        const last = ordered[ordered.length - 1];
        return {
          number: thread.number,
          last: last !== undefined ? last.text.split("\n")[0] ?? "" : "",
          at: last !== undefined ? last.at : 0,
          unread: thread.messages.filter((message) => !message.mine && !message.read).length,
          provider: "sms",
          handle: callHandle(thread.number),
          person: contactFor(thread.number)?.id ?? "",
        };
      })
      .sort((left, right) => right.at - left.at);


  app.handle("messagesAvailable", () => Promise.resolve(true));

  // Phone: the people in `contacts.json`, the calls in `calls.json`, and a live call on top.
  const contactsSeed = env.data.contacts;
  const contacts: Contact[] = contactsSeed.map((contact) => ({ ...contact, numbers: contact.numbers.map((number) => ({ ...number })) }));
  const contactFor = (value: string): Contact | undefined => {
    const digits = digitsOf(value);
    const found = contacts.find((contact) => contact.id === value);
    if (found !== undefined) return found;
    return contacts.find((contact) =>
      contact.numbers.some((entry) => {
        const other = digitsOf(entry.number);
        return other === digits || (digits.length >= 8 && other.length >= 8 && digits.slice(-8) === other.slice(-8));
      }),
    );
  };
  const contactName = (number: string): string => contactFor(number)?.name ?? "";
  const callHandle = (number: string): string => "tel:" + number.replace(/[ ()\-]/g, "");
  // People: each contact as a person and one phone record, as the People service keeps them.
  const persons: DemoRow[] = contacts.map((contact) => ({
    id: contact.id,
    name: contact.name,
    sortName: contact.name,
    picture: "",
    favorite: contact.favorite === true,
    birthday: "",
    notes: "",
    me: false,
    createdAt: 0,
    updatedAt: 0,
  }));
  const records: DemoRow[] = contacts.map((contact) => ({
    id: contact.id + "-tel",
    source: "phone",
    sourceId: contact.id,
    person: contact.id,
    name: contact.name,
    handles: contact.numbers.map((number) => ({ kind: "tel", value: number.number, label: number.kind })),
    emails: [],
    picture: "",
    birthday: "",
    notes: "",
    etag: "",
    updatedAt: 0,
  }));
  const callSeeds = env.data.calls;
  let phoneLog: CallLogEntry[] = callSeeds
    .map((seed) => ({
      id: nextId("call-"),
      provider: "modem",
      handle: callHandle(seed.number),
      person: "",
      number: seed.number,
      name: contactName(seed.number),
      direction: seed.direction,
      missed: seed.missed,
      at: minutesAgo(seed.offset),
      seconds: seed.seconds,
    }))
    .sort((left, right) => right.at - left.at);
  let phoneAudio: CallAudio = { available: true, speaker: true, muted: false };
  let phoneCall: CallInfo | null = null;

  app.handle("calls", () => Promise.resolve({ current: phoneCall, log: phoneLog.map((entry) => ({ ...entry })), audio: { ...phoneAudio } } satisfies CallsState));
  app.handle("dial", (args: unknown[]) => {
    const number = str(args, 0);
    phoneCall = { id: "call-live", provider: "modem", person: "", number, name: contactName(number), direction: "out", state: "dialing", startedAt: now(), answeredAt: 0 };
    app.emit("call", phoneCall);
    return Promise.resolve({ ...phoneCall });
  });
  app.handle("answer", () => {
    if (phoneCall !== null) {
      phoneCall = { ...phoneCall, state: "active", answeredAt: now() };
      app.emit("call", phoneCall);
    }
    return Promise.resolve(undefined);
  });
  app.handle("hangup", () => {
    if (phoneCall !== null) {
      const ended: CallInfo = { ...phoneCall, state: "ended" };
      phoneCall = null;
      app.emit("call", ended);
    }
    return Promise.resolve(undefined);
  });
  app.handle("sendTones", () => Promise.resolve(undefined));
  app.handle("setCallAudio", (args: unknown[]) => {
    phoneAudio = { ...phoneAudio, speaker: args[0] === true, muted: args[1] === true };
    return Promise.resolve({ ...phoneAudio });
  });

  app.handle("gpuInfo", () => Promise.resolve(app.gpuInfo !== undefined ? app.gpuInfo() : { renderer: "demo", vendor: "demo" }));

  // Files: the tree in `files.json`, with the same in-memory edits.
  const filesFile = env.data.files;
  const places: Place[] = filesFile.places.map((place) => ({ ...place }));
  const listings = new Map<string, Listing>();
  for (const seed of filesFile.listings) {
    const entries: Entry[] = seed.entries.map((entry) => ({
      name: entry.name,
      kind: entry.kind,
      size: entry.size,
      modified: minutesAgo(entry.offset),
      type: entry.type,
    }));
    listings.set(seed.path, { path: seed.path, entries });
  }
  const listingOf = (path: string): Listing => {
    const listing = listings.get(path);
    if (listing === undefined) throw new Error("no such folder");
    return listing;
  };
  const parentOf = (path: string): string => {
    const at = path.lastIndexOf("/");
    return at < 0 ? "" : path.slice(0, at);
  };
  const childOf = (path: string): string => {
    const at = path.lastIndexOf("/");
    return at < 0 ? path : path.slice(at + 1);
  };
  const base64Of = (bytes: Uint8Array): string => {
    let text = "";
    for (const byte of bytes) text += String.fromCharCode(byte);
    return btoa(text);
  };
  const bytesOf = (data: string): Uint8Array => {
    const text = atob(data);
    const bytes = new Uint8Array(text.length);
    for (let index = 0; index < text.length; index += 1) bytes[index] = text.charCodeAt(index);
    return bytes;
  };
  // A file's contents the tree keeps; the demo project lives under Videos/Projects/demo.
  const fileContents = new Map<string, Uint8Array>();
  const putText = (path: string, text: string): void => {
    fileContents.set(path, new TextEncoder().encode(text));
  };
  putText("Videos/Projects/demo/project.json", JSON.stringify({ format: "studio/0.1", title: "Demo project", tracks: [] }, null, 2) + "\n");
  putText("Videos/Projects/demo/notes.md", "# Demo project\n");
  const entryOf = (path: string): Entry | undefined => {
    const listing = listings.get(parentOf(path));
    return listing === undefined ? undefined : listing.entries.find((entry) => entry.name === childOf(path));
  };
  const ensureDir = (path: string): void => {
    if (path.length === 0 || listings.has(path)) return;
    ensureDir(parentOf(path));
    listingOf(parentOf(path)).entries.push({ name: childOf(path), kind: "folder", size: 0, modified: now(), type: "Folder" });
    listings.set(path, { path, entries: [] });
  };
  const readFile = (path: string, as: string): FileRead => {
    const entry = entryOf(path);
    if (entry === undefined || entry.kind !== "file") throw new Error("no such file");
    const bytes = fileContents.get(path) ?? new Uint8Array();
    if (as === "bytes") return { data: base64Of(bytes) };
    if (as === "text") return { text: new TextDecoder().decode(bytes) };
    throw new Error("invalid read");
  };
  const writeFile = (path: string, text: string | null, data: string | null): boolean => {
    let bytes: Uint8Array;
    if (text !== null) bytes = new TextEncoder().encode(text);
    else if (data !== null) bytes = bytesOf(data);
    else throw new Error("nothing to write");
    ensureDir(parentOf(path));
    const listing = listingOf(parentOf(path));
    const entry = listing.entries.find((item) => item.name === childOf(path));
    if (entry === undefined) listing.entries.push({ name: childOf(path), kind: "file", size: bytes.length, modified: now(), type: "File" });
    else {
      entry.kind = "file";
      entry.size = bytes.length;
      entry.modified = now();
    }
    fileContents.set(path, bytes);
    return true;
  };
  const stat = (path: string): FileStat | null => {
    const entry = entryOf(path);
    if (entry === undefined) return path.length === 0 ? { kind: "folder", size: 0, mtime: now() } : null;
    return { kind: entry.kind, size: entry.kind === "folder" ? 0 : (fileContents.get(path)?.length ?? entry.size), mtime: entry.modified };
  };
  const makeDir = (path: string): Listing => {
    const parent = parentOf(path);
    const listing = listingOf(parent);
    if (!listing.entries.some((entry) => entry.name === childOf(path))) listing.entries.push({ name: childOf(path), kind: "folder", size: 0, modified: now(), type: "Folder" });
    listings.set(path, { path, entries: [] });
    return listing;
  };
  const rename = (path: string, name: string): Listing => {
    const parent = parentOf(path);
    const listing = listingOf(parent);
    const entry = listing.entries.find((item) => item.name === childOf(path));
    if (entry !== undefined) entry.name = name;
    return listing;
  };
  const remove = (path: string): Listing => {
    const parent = parentOf(path);
    const listing = listingOf(parent);
    listing.entries = listing.entries.filter((item) => item.name !== childOf(path));
    listings.delete(path);
    return listing;
  };

  app.handle("places", () => Promise.resolve(places));
  app.handle("listDir", (args: unknown[]) => {
    try {
      return Promise.resolve(listingOf(str(args, 0)));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("makeDir", (args: unknown[]) => {
    try {
      return Promise.resolve(makeDir(str(args, 0)));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("rename", (args: unknown[]) => {
    try {
      return Promise.resolve(rename(str(args, 0), str(args, 1)));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("remove", (args: unknown[]) => {
    try {
      return Promise.resolve(remove(str(args, 0)));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("readFile", (args: unknown[]) => {
    try {
      return Promise.resolve(readFile(str(args, 0), str(args, 1)));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("writeFile", (args: unknown[]) => {
    try {
      const text = typeof args[1] === "string" ? args[1] : null;
      const data = typeof args[2] === "string" ? args[2] : null;
      return Promise.resolve(writeFile(str(args, 0), text, data));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("stat", (args: unknown[]) => {
    try {
      return Promise.resolve(stat(str(args, 0)));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  const freeName = (listing: Listing, name: string): string => {
    if (!listing.entries.some((entry) => entry.name === name)) return name;
    const dot = name.lastIndexOf(".");
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : "";
    for (let count = 2; ; count++) {
      const candidate = stem + " (" + String(count) + ")" + extension;
      if (!listing.entries.some((entry) => entry.name === candidate)) return candidate;
    }
  };
  // A folder's listings below it go with it under its new path, each a copy when copied.
  const carry = (from: string, to: string, copy: boolean): void => {
    for (const [path, listing] of [...listings]) {
      if (path !== from && !path.startsWith(from + "/")) continue;
      const moved = to + path.slice(from.length);
      listings.set(moved, copy ? { path: moved, entries: listing.entries.map((entry) => ({ ...entry })) } : { ...listing, path: moved });
      if (!copy) listings.delete(path);
    }
  };
  const transfer = (paths: string[], folder: string, copy: boolean): Listing => {
    const target = listingOf(folder);
    for (const path of paths) {
      if (folder === path || folder.startsWith(path + "/")) throw new Error("cannot " + (copy ? "copy" : "move") + " a folder into itself");
      if (!copy && parentOf(path) === folder) continue;
      const source = listingOf(parentOf(path));
      const entry = source.entries.find((item) => item.name === childOf(path));
      if (entry === undefined) throw new Error("no such file");
      const name = freeName(target, entry.name);
      target.entries.push({ ...entry, name });
      if (!copy) source.entries = source.entries.filter((item) => item !== entry);
      if (entry.kind === "folder") carry(path, folder === "" ? name : folder + "/" + name, copy);
    }
    return target;
  };
  const strings = (args: unknown[], index: number): string[] => {
    const value = args[index];
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  };
  app.handle("move", (args: unknown[]) => {
    try {
      return Promise.resolve(transfer(strings(args, 0), str(args, 1), false));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("copy", (args: unknown[]) => {
    try {
      return Promise.resolve(transfer(strings(args, 0), str(args, 1), true));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("storage", () => Promise.resolve({ ...filesFile.storage }));
  const gameSaves = new Map<string, string>();
  const gameProgress = new Map<string, string>();
  const gameId = (args: unknown[]): string => {
    const id = str(args, 0);
    if (!/^[a-z0-9-]{1,40}$/.test(id)) throw new Error("invalid game");
    return id;
  };
  const keep = (store: Map<string, string>, args: unknown[]): boolean => {
    const id = gameId(args);
    const data = str(args, 1);
    if (data.length > 256 * 1024) throw new Error("the save is longer than " + String(256 * 1024) + " characters");
    store.set(id, data);
    return true;
  };
  app.handle("saveGame", (args: unknown[]) => {
    try {
      return Promise.resolve(keep(gameSaves, args));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("loadGame", (args: unknown[]) => {
    try {
      const text = gameSaves.get(gameId(args));
      return Promise.resolve(text === undefined ? null : { data: JSON.parse(text) as unknown, intact: true });
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("saveProgress", (args: unknown[]) => {
    try {
      return Promise.resolve(keep(gameProgress, args));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("loadProgress", (args: unknown[]) => {
    try {
      const text = gameProgress.get(gameId(args));
      return Promise.resolve(text === undefined ? null : { data: JSON.parse(text) as unknown, intact: true });
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });

  // Two cameras, as on the phone: the switch is live and the chip names the one in use.
  const cameras: Cameras = { current: "ultrawide", cameras: [{ id: "ultrawide", label: "Ultrawide · 8 MP" }, { id: "macro", label: "Macro · 5 MP" }] };
  app.handle("cameras", () => Promise.resolve(cameras));
  app.handle("selectCamera", (args: unknown[]) => {
    cameras.current = str(args, 0);
    return Promise.resolve(cameras);
  });
  // A photo is only named here: the shot tool never writes the person's Pictures.
  let shotNumber = 0;
  app.handle("takePhoto", () => {
    const frame = app.camera !== undefined ? app.camera.frame : null;
    return Promise.resolve({
      path: "Pictures/IMG_shot_" + String(++shotNumber) + ".jpg",
      preview: frame !== null ? "data:image/jpeg;base64," + bytesToBase64(frame.jpeg) : "",
    });
  });
  // A scan needs a camera a tab does not have: start and stop do nothing, no frame ever comes.
  app.handle("scanStart", () => Promise.resolve(undefined));
  app.handle("scanFrame", () => Promise.resolve(null));
  app.handle("scanStop", () => Promise.resolve(undefined));

  // The screen: a screenshot is named, a recording counts its seconds and writes nothing.
  const captureStamp = (ms: number): string => {
    const date = new Date(ms);
    return (
      String(date.getFullYear()) + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + " " +
      pad(date.getHours()) + "." + pad(date.getMinutes()) + "." + pad(date.getSeconds())
    );
  };
  const captureAudio = ["none", "mic", "system"];
  let demoCapture: CaptureState | null = null;
  let demoCaptureTimer: ReturnType<typeof setInterval> | null = null;
  let demoCaptureSerial = 0;
  const stopDemoCapture = (): void => {
    if (demoCaptureTimer === null) return;
    clearInterval(demoCaptureTimer);
    demoCaptureTimer = null;
  };
  const captureView = (): CaptureState | null => demoCapture === null ? null : { ...demoCapture };
  app.handle("captureAvailable", () => Promise.resolve({ screenshot: true, recording: true }));
  app.handle("captureScreenshot", (args: unknown[]) => {
    const output = recordOf(args[0])["output"];
    const path = typeof output === "string" && output.length > 0 ? output : "Pictures/Screenshots/Screenshot " + captureStamp(now()) + ".png";
    return Promise.resolve({ path });
  });
  app.handle("captureStart", (args: unknown[]) => {
    if (demoCapture !== null) throw new Error("a screen recording is already running");
    const options = recordOf(args[0]);
    const audio = typeof options["audio"] === "string" && captureAudio.includes(options["audio"]) ? options["audio"] as CaptureState["audio"] : "none";
    const output = options["output"];
    demoCaptureSerial += 1;
    const startedAt = now();
    demoCapture = {
      id: "demo-capture-" + String(demoCaptureSerial),
      path: typeof output === "string" && output.length > 0 ? output : "Videos/Screen recordings/Screen recording " + captureStamp(startedAt) + ".mp4",
      audio,
      startedAt,
      seconds: 0,
      state: "recording",
    };
    app.emit("capture", captureView());
    stopDemoCapture();
    demoCaptureTimer = setInterval(() => {
      if (demoCapture === null || demoCapture.state !== "recording") return;
      demoCapture.seconds = Math.max(0, Math.round((now() - demoCapture.startedAt) / 1000));
      app.emit("capture", captureView());
    }, 1000);
    if (typeof demoCaptureTimer.unref === "function") demoCaptureTimer.unref();
    return Promise.resolve({ id: demoCapture.id });
  });
  app.handle("captureStop", () => {
    const capture = demoCapture;
    if (capture === null) throw new Error("no screen recording is running");
    stopDemoCapture();
    const seconds = Math.max(0, Math.round((now() - capture.startedAt) / 1000));
    app.emit("capture", { ...capture, seconds, state: "stopped" });
    demoCapture = null;
    return Promise.resolve({ path: capture.path, seconds });
  });
  app.handle("captureState", () => Promise.resolve(captureView()));
  // Transcoding: the demo copies the file under its new name and reports it done at once.
  app.handle("transcodeAudio", (args: unknown[]) => {
    const input = str(args, 0);
    const named = str(args, 1);
    const output = named.length > 0 ? named : input.replace(/\.[^./]+$/, "") + "-aac.mp4";
    if (input === output) throw new Error("the output must be another file");
    const data = readFile(input, "bytes").data ?? "";
    writeFile(output, null, data);
    app.emit("transcode", { input, output, pct: 0, state: "running" });
    app.emit("transcode", { input, output, pct: 100, state: "done" });
    return Promise.resolve({ path: output });
  });

  // Photos: `data/photos/` when it has images, otherwise the gradients.
  const photoSet = env.photos ?? gradientPhotos(now);
  const currentPhotos: PhotoEntry[] = photoSet.entries;
  app.handle("photoThumbs", (args: unknown[]) => {
    const names = Array.isArray(args[0]) ? args[0] : [];
    const answer: PhotoThumb[] = [];
    for (const name of names) {
      if (typeof name !== "string") continue;
      const data = photoSet.thumbs.get(name);
      if (data !== undefined) answer.push({ name, data });
    }
    return Promise.resolve(answer);
  });
  app.handle("photoView", (args: unknown[]) => Promise.resolve(photoSet.views.get(str(args, 0)) ?? ""));

  // Music: the generated albums in `music.json`, their covers, and each track's URL. The wrapper
  // decides how a file becomes a URL (a data URL in Node, a relative path in the page).
  const musicSeeds = env.data.music ?? [];
  const musicAlbums: MusicAlbum[] = [];
  const musicTracks = new Map<string, string>();
  const musicCovers = new Map<string, string>();
  for (const seed of musicSeeds) {
    const tracks = seed.tracks.map((track) => {
      const id = "demo-" + seed.id + "-" + String(track.track);
      musicTracks.set(id, env.mediaUrl(track.file));
      return { id, title: track.title, artist: seed.artist, track: track.track, duration: track.duration };
    });
    musicAlbums.push({ id: seed.id, name: seed.name, artist: seed.artist, year: seed.year, tracks });
    const cover = env.mediaUrl(seed.cover);
    if (cover.length > 0) musicCovers.set(seed.id, cover);
  }
  app.handle("musicCovers", (args: unknown[]) => {
    const ids = Array.isArray(args[0]) ? args[0] : [];
    const answer: MusicCover[] = [];
    for (const id of ids) {
      if (typeof id !== "string") continue;
      const data = musicCovers.get(id);
      if (data !== undefined) answer.push({ albumId: id, data });
    }
    return Promise.resolve(answer);
  });
  app.handle("musicStream", (args: unknown[]) => Promise.resolve(musicTracks.get(str(args, 0)) ?? ""));
  // The demo's tracks load from their own URLs (musicStream); only the installed app needs bytes.
  app.handle("musicTrack", () => Promise.resolve({ type: "", data: "" }));

  // The library: a dozen made-up assets by a 24-hex hash, one video transcribed.
  const libraryItems: LibraryItem[] = [
    { hash: "1a2b3c4d5e6f708192a3b4c5", kind: "image", mime: "image/jpeg", size: 2400000, path: "Pictures/beach.jpg", name: "beach.jpg", title: "Beach at noon", tags: ["travel", "sea"], width: 4032, height: 3024, added: minutesAgo(60), hasTranscript: false },
    { hash: "2a2b3c4d5e6f708192a3b4c5", kind: "image", mime: "image/png", size: 1800000, path: "Pictures/market.png", name: "market.png", title: "Market stalls", tags: ["city"], width: 3264, height: 2448, added: minutesAgo(180), hasTranscript: false },
    { hash: "3a2b3c4d5e6f708192a3b4c5", kind: "image", mime: "image/jpeg", size: 2100000, path: "Pictures/portrait.jpg", name: "portrait.jpg", title: "Portrait", tags: ["people"], width: 3024, height: 4032, added: minutesAgo(1440), hasTranscript: false },
    { hash: "4a2b3c4d5e6f708192a3b4c5", kind: "image", mime: "image/jpeg", size: 1950000, path: "Pictures/sunset.jpg", name: "sunset.jpg", title: "Sunset over the bay", tags: ["travel"], width: 4032, height: 3024, added: minutesAgo(2880), hasTranscript: false },
    { hash: "5a2b3c4d5e6f708192a3b4c5", kind: "image", mime: "image/webp", size: 620000, path: "Pictures/alley.webp", name: "alley.webp", title: "Alley", tags: ["city"], width: 1600, height: 1200, added: minutesAgo(4320), hasTranscript: false },
    { hash: "6a2b3c4d5e6f708192a3b4c5", kind: "image", mime: "image/gif", size: 480000, path: "Pictures/garden.gif", name: "garden.gif", title: "Garden", tags: ["nature"], width: 800, height: 600, added: minutesAgo(5760), hasTranscript: false },
    { hash: "7a2b3c4d5e6f708192a3b4c5", kind: "image", mime: "image/svg+xml", size: 12000, path: "Pictures/poster.svg", name: "poster.svg", title: "Poster", tags: ["design"], added: minutesAgo(7200), hasTranscript: false },
    { hash: "8a2b3c4d5e6f708192a3b4c5", kind: "image", mime: "image/jpeg", size: 1300000, path: "Pictures/food.jpg", name: "food.jpg", title: "Lunch", tags: ["food"], width: 3024, height: 3024, added: minutesAgo(8640), hasTranscript: false },
    { hash: "9a2b3c4d5e6f708192a3b4c5", kind: "video", mime: "video/mp4", size: 18400000, path: "Videos/clip.mp4", name: "clip.mp4", title: "Rooftop at dusk", tags: ["travel", "city"], width: 1920, height: 1080, duration: 8400, added: minutesAgo(120), hasTranscript: true },
    { hash: "aa2b3c4d5e6f708192a3b4c5", kind: "video", mime: "video/webm", size: 9200000, path: "Videos/promo.webm", name: "promo.webm", title: "Promo", tags: ["work"], width: 1280, height: 720, duration: 4200, added: minutesAgo(3600), hasTranscript: false },
    { hash: "ba2b3c4d5e6f708192a3b4c5", kind: "audio", mime: "audio/mpeg", size: 3400000, path: "Music/voice.mp3", name: "voice.mp3", title: "Voice note", tags: ["notes"], duration: 64000, added: minutesAgo(240), hasTranscript: false },
    { hash: "ca2b3c4d5e6f708192a3b4c5", kind: "audio", mime: "audio/flac", size: 22000000, path: "Music/theme.flac", name: "theme.flac", title: "Theme", tags: ["music"], duration: 180000, added: minutesAgo(10080), hasTranscript: false },
  ];
  const libraryByHash = new Map<string, LibraryItem>();
  for (const item of libraryItems) libraryByHash.set(item.hash, item);
  const libraryNotes = new Map<string, string>();
  const libraryTranscripts = new Map<string, LibraryTranscript>();
  libraryTranscripts.set("9a2b3c4d5e6f708192a3b4c5", {
    language: "en",
    modelId: "demo",
    createdAt: new Date(now()).toISOString(),
    text: "The rooftops catch the last light.",
    words: [],
    segments: [],
  });
  const libraryDetail = (item: LibraryItem): LibraryItemDetail => ({ ...item, paths: [item.path], notes: libraryNotes.get(item.hash) ?? "", missing: false });
  const libraryWords = (item: LibraryItem): string => {
    const transcript = libraryTranscripts.get(item.hash);
    return transcript !== undefined && typeof transcript["text"] === "string" ? String(transcript["text"]).toLowerCase() : "";
  };
  const libraryRank = (item: LibraryItem, tokens: string[]): number => {
    if (tokens.length === 0) return 0;
    const title = (item.title + " " + item.tags.join(" ")).toLowerCase();
    const name = item.name.toLowerCase();
    const words = libraryWords(item);
    let allTitle = true;
    let allName = true;
    let allWords = true;
    for (const token of tokens) {
      const inTitle = title.includes(token);
      const inName = name.includes(token);
      const inWords = words.includes(token);
      if (!inTitle && !inName && !inWords) return -1;
      if (!inTitle) allTitle = false;
      if (!inName) allName = false;
      if (!inWords) allWords = false;
    }
    return allTitle ? 0 : allName ? 1 : allWords ? 2 : 3;
  };
  const libraryTokens = (query: string): string[] => query.toLowerCase().split(/\s+/).filter((token) => token.length > 0);
  app.handle("libraryList", (args: unknown[]) => {
    const options = recordOf(args[0]);
    const kind = typeof options["kind"] === "string" ? options["kind"] : "";
    const query = typeof options["query"] === "string" ? options["query"] : "";
    const tag = typeof options["tag"] === "string" ? options["tag"].toLowerCase() : "";
    const sort = options["sort"] === "name" ? "name" : "recent";
    const rawOffset = options["offset"];
    const rawLimit = options["limit"];
    const offset = typeof rawOffset === "number" && rawOffset > 0 ? Math.floor(rawOffset) : 0;
    let limit = typeof rawLimit === "number" && rawLimit > 0 ? Math.floor(rawLimit) : 100;
    if (limit > 200) limit = 200;
    const tokens = libraryTokens(query);
    const matched: LibraryItem[] = [];
    for (const item of libraryItems) {
      if (kind.length > 0 && item.kind !== kind) continue;
      if (tag.length > 0 && !item.tags.some((value) => value.toLowerCase() === tag)) continue;
      if (tokens.length > 0 && libraryRank(item, tokens) < 0) continue;
      matched.push(item);
    }
    if (sort === "name") matched.sort((a: LibraryItem, b: LibraryItem): number => a.title.localeCompare(b.title));
    else matched.sort((a: LibraryItem, b: LibraryItem): number => b.added - a.added);
    const answer: LibraryList = { items: matched.slice(offset, offset + limit), total: matched.length };
    return Promise.resolve(answer);
  });
  app.handle("libraryLookup", (args: unknown[]) => {
    const path = str(args, 0).replace(/^\/+/, "");
    const item = [...libraryByHash.values()].find((entry) => entry.path === path);
    return Promise.resolve(item === undefined ? null : libraryDetail(item));
  });
  app.handle("libraryGet", (args: unknown[]) => {
    const item = libraryByHash.get(str(args, 0));
    return Promise.resolve(item === undefined ? null : libraryDetail(item));
  });
  app.handle("librarySearch", (args: unknown[]) => {
    const tokens = libraryTokens(str(args, 0));
    const rawLimit = args[1];
    let limit = typeof rawLimit === "number" && rawLimit > 0 ? Math.floor(rawLimit) : 50;
    if (limit > 200) limit = 200;
    const scored: Array<{ item: LibraryItem; rank: number }> = [];
    for (const item of libraryItems) {
      const rank = libraryRank(item, tokens);
      if (rank >= 0) scored.push({ item, rank });
    }
    scored.sort((a, b) => a.rank - b.rank || b.item.added - a.item.added);
    return Promise.resolve(scored.slice(0, limit).map((entry) => entry.item));
  });
  app.handle("libraryUpdate", (args: unknown[]) => {
    const item = libraryByHash.get(str(args, 0));
    if (item === undefined) return Promise.reject(new Error("no such asset"));
    const fields = recordOf(args[1]);
    if (typeof fields["title"] === "string") item.title = fields["title"];
    if (Array.isArray(fields["tags"])) item.tags = fields["tags"].filter((value): value is string => typeof value === "string");
    if (typeof fields["notes"] === "string") libraryNotes.set(item.hash, fields["notes"]);
    return Promise.resolve(libraryDetail(item));
  });
  app.handle("libraryTranscript", (args: unknown[]) => Promise.resolve(libraryTranscripts.get(str(args, 0)) ?? null));
  app.handle("librarySetTranscript", (args: unknown[]) => {
    libraryTranscripts.set(str(args, 0), recordOf(args[1]));
    return Promise.resolve(true);
  });
  app.handle("libraryScan", () => Promise.resolve({ added: 0, removed: 0, changed: 0 } satisfies LibraryChange));
  app.handle("libraryResolve", (args: unknown[]) => {
    const item = libraryByHash.get(str(args, 0));
    return Promise.resolve(item === undefined ? null : "/home/demo/" + item.path);
  });
  app.handle("libraryGrants", () => Promise.resolve(true));
  app.handle("libraryThumbs", (args: unknown[]) => {
    const hashes = Array.isArray(args[0]) ? args[0] : [];
    const thumbs: PhotoThumb[] = [];
    for (const value of hashes) {
      const hash = typeof value === "string" ? value : "";
      const item = libraryByHash.get(hash);
      if (item === undefined || item.kind !== "image") continue;
      const hue = parseInt(hash.slice(0, 2), 16) || 0;
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192">' +
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="hsl(' + String(hue) + ' 42% 34%)"/>' +
        '<stop offset="1" stop-color="hsl(' + String((hue + 40) % 360) + ' 58% 58%)"/>' +
        "</linearGradient></defs>" +
        '<rect width="256" height="192" fill="url(#g)"/></svg>';
      thumbs.push({ name: hash, data: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) });
    }
    return Promise.resolve(thumbs);
  });

  // Speech to text: a fake job that finishes with a short transcript, for the demo video, and a
  // speech model that starts missing so Settings can be tried: Download advances, Remove resets it.
  const DEMO_SPEECH_SIZE = 355615679;
  let demoSpeechPresent = false;
  let demoSpeechBytes = 0;
  let demoSpeechPct = 0;
  let demoSpeechTimer: ReturnType<typeof setTimeout> | null = null;
  const demoSpeechModelState = (): SpeechModelState => ({
    engine: "parakeet",
    binary: true,
    model: { present: demoSpeechPresent, bytes: demoSpeechBytes, size: DEMO_SPEECH_SIZE },
    downloading: demoSpeechTimer === null ? null : { pct: demoSpeechPct },
    reason: demoSpeechPresent ? "" : "no Parakeet model is in ~/.local/share/carlos/models/parakeet",
  });
  const demoTranscribeJobs: TranscribeJob[] = [];
  let demoTranscribeSerial = 0;
  const demoTranscribeState = (): TranscribeState => {
    if (!demoSpeechPresent) return { available: false, reason: "the speech model is not downloaded", jobs: demoTranscribeJobs.map((job) => ({ ...job })) };
    return {
      available: true,
      engine: "parakeet",
      model: "ggml-parakeet-tdt-0.6b-v3-q4_0.bin",
      jobs: demoTranscribeJobs.map((job) => ({ ...job })),
    };
  };
  const demoTranscribeJob = (id: string): TranscribeJob | undefined => demoTranscribeJobs.find((job) => job.id === id);
  app.handle("transcribeItem", (args: unknown[]) => {
    const hash = str(args, 0);
    const item = libraryByHash.get(hash);
    if (item === undefined) throw new Error("no such asset");
    const existing = demoTranscribeJobs.find((job) => job.hash === hash && (job.state === "queued" || job.state === "running"));
    if (existing !== undefined) return Promise.resolve({ id: existing.id });
    demoTranscribeSerial += 1;
    const id = "demo-transcribe-" + String(demoTranscribeSerial);
    const job: TranscribeJob = { id, hash, state: "queued", pct: 0 };
    demoTranscribeJobs.push(job);
    app.emit("transcribe", { ...job });
    setTimeout(() => {
      job.state = "running";
      job.pct = 15;
      app.emit("transcribe", { ...job });
      setTimeout(() => {
        job.state = "done";
        job.pct = 100;
        libraryTranscripts.set(hash, {
          language: "en",
          engine: "parakeet",
          model: "demo",
          text: "This is a short demo transcript.",
          words: [],
          segments: [{ text: "This is a short demo transcript.", start: 0, end: 2400 }],
        });
        item.hasTranscript = true;
        app.emit("transcribe", { ...job });
      }, 800);
    }, 300);
    return Promise.resolve({ id });
  });
  app.handle("transcribeCancel", (args: unknown[]) => {
    const job = demoTranscribeJob(str(args, 0));
    if (job === undefined || job.state === "done" || job.state === "failed") return Promise.resolve(false);
    job.state = "failed";
    job.reason = "cancelled";
    app.emit("transcribe", { ...job });
    return Promise.resolve(true);
  });
  app.handle("transcribeState", () => Promise.resolve(demoTranscribeState()));
  // The importers: the demo has sample Pexels photos to try Discover, and no keys for the rest.
  const demoStock: ImportSearchItem[] = [
    { id: "pexels-img-101", provider: "pexels-photos", kind: "image", title: "Dune ridge", author: "Ana Pexels", licence: "Pexels licence", url: "https://images.pexels.com/photos/101/dune.jpg", preview: photoSvg(2, false), page: "https://www.pexels.com/photo/101/", width: 4032, height: 3024 },
    { id: "pexels-img-102", provider: "pexels-photos", kind: "image", title: "Golden waves", author: "Bruno Pexels", licence: "Pexels licence", url: "https://images.pexels.com/photos/102/waves.jpg", preview: photoSvg(5, false), page: "https://www.pexels.com/photo/102/", width: 3264, height: 2448 },
    { id: "pexels-img-103", provider: "pexels-photos", kind: "image", title: "Night lights", author: "Carla Pexels", licence: "Pexels licence", url: "https://images.pexels.com/photos/103/lights.jpg", preview: photoSvg(7, false), page: "https://www.pexels.com/photo/103/", width: 3024, height: 3024 },
  ];
  let demoStockSerial = 0;
  app.handle("importSearch", (args: unknown[]) => {
    const provider = str(args, 0);
    if (provider !== "pexels-photos") return Promise.resolve({ unavailable: "needs a key" } satisfies ImportSearchAnswer);
    return Promise.resolve({ items: demoStock } satisfies ImportSearchAnswer);
  });
  app.handle("importItem", (args: unknown[]) => {
    const found = demoStock.find((entry) => entry.id === str(args, 1));
    if (found === undefined) return Promise.reject(new Error("the demo has no such stock item"));
    demoStockSerial += 1;
    const name = "stock-" + String(demoStockSerial) + ".jpg";
    const path = "Pictures/Imported/pexels-photos/" + name;
    const hash = (demoStockSerial.toString(16).padStart(2, "0") + "d2b3c4d5e6f708192a3b4c5").slice(0, 24);
    const added: LibraryItem = { hash, kind: "image", mime: "image/jpeg", size: 1800000, path, name, title: found.title, tags: [found.provider], width: found.width, height: found.height, added: minutesAgo(0), hasTranscript: false };
    libraryItems.push(added);
    libraryByHash.set(hash, added);
    const answer: ImportResult = {
      path,
      mime: "image/jpeg",
      kind: "image",
      size: added.size,
      provider: found.provider,
      facts: { title: found.title, provider: found.provider, source: found.provider, author: found.author, licence: found.licence, page: found.page },
    };
    return Promise.resolve(answer);
  });

  // The speech model: Download runs to done in four steps, Cancel stops it, Remove makes it missing again.
  const demoSpeechProgress = (state: "downloading" | "done" | "cancelled" | "removed") =>
    app.emit("speechModel", { pct: demoSpeechPct, bytes: demoSpeechBytes, size: DEMO_SPEECH_SIZE, state });
  app.handle("speechModelState", () => Promise.resolve(demoSpeechModelState()));
  app.handle("speechModelDownload", (args: unknown[]) => {
    const which = str(args, 0);
    if (which !== "parakeet" && which !== "whisper") throw new Error("the speech model is parakeet or whisper");
    if (demoSpeechPresent || demoSpeechTimer !== null) return Promise.resolve(false);
    demoSpeechPct = 0;
    demoSpeechBytes = 0;
    const step = () => {
      demoSpeechPct = Math.min(100, demoSpeechPct + 25);
      demoSpeechBytes = Math.round((DEMO_SPEECH_SIZE * demoSpeechPct) / 100);
      if (demoSpeechPct >= 100) {
        demoSpeechTimer = null;
        demoSpeechPresent = true;
        demoSpeechBytes = DEMO_SPEECH_SIZE;
        demoSpeechProgress("done");
      } else {
        demoSpeechTimer = setTimeout(step, 80);
        demoSpeechProgress("downloading");
      }
    };
    demoSpeechTimer = setTimeout(step, 80);
    demoSpeechProgress("downloading");
    return Promise.resolve(true);
  });
  app.handle("speechModelCancel", () => {
    if (demoSpeechTimer === null) return Promise.resolve(false);
    clearTimeout(demoSpeechTimer);
    demoSpeechTimer = null;
    demoSpeechPct = 0;
    demoSpeechBytes = 0;
    demoSpeechProgress("cancelled");
    return Promise.resolve(true);
  });
  app.handle("speechModelRemove", () => {
    if (demoSpeechTimer !== null) {
      clearTimeout(demoSpeechTimer);
      demoSpeechTimer = null;
    }
    demoSpeechPresent = false;
    demoSpeechPct = 0;
    demoSpeechBytes = 0;
    demoSpeechProgress("removed");
    return Promise.resolve(true);
  });


  // Quick settings: fixed values, so the phone's panel is filled, and live toggles.
  let screenSettings: { screenOffSeconds: number, sleepAfterSeconds: number, sleepBlocked: string, screenOffAuto: boolean, mode: "auto" | "phone" | "desktop" } = { screenOffSeconds: 0, sleepAfterSeconds: 30, sleepBlocked: "", screenOffAuto: false, mode: "auto" };
  app.handle("screenSettings", () => Promise.resolve({ ...screenSettings }));
  app.handle("setScreenOffSeconds", (args: unknown[]) => {
    const seconds = typeof args[0] === "number" ? args[0] : Number(args[0]);
    if (![0, 30, 60, 120, 300, 600].includes(seconds)) return Promise.reject(new Error("screen off must be 0, 30, 60, 120, 300 or 600 seconds"));
    screenSettings = { ...screenSettings, screenOffSeconds: seconds, screenOffAuto: false };
    return Promise.resolve({ ...screenSettings });
  });
  app.handle("setSleepAfterSeconds", (args: unknown[]) => {
    const seconds = typeof args[0] === "number" ? args[0] : Number(args[0]);
    if (![0, 30, 60, 300, 900].includes(seconds)) return Promise.reject(new Error("sleep after must be 0, 30, 60, 300 or 900 seconds"));
    screenSettings = { ...screenSettings, sleepAfterSeconds: seconds };
    return Promise.resolve({ ...screenSettings });
  });
  app.handle("setScreenOffAuto", (args: unknown[]) => {
    screenSettings = { ...screenSettings, screenOffAuto: args[0] === true };
    return Promise.resolve({ ...screenSettings });
  });
  app.handle("setDeviceMode", (args: unknown[]) => {
    const mode = str(args, 0);
    if (mode !== "auto" && mode !== "phone" && mode !== "desktop") return Promise.reject(new Error('mode must be "auto", "phone" or "desktop"'));
    screenSettings = { ...screenSettings, mode };
    return Promise.resolve({ ...screenSettings });
  });
  app.handle("haptic", () => Promise.resolve(false));
  app.handle("vibrate", () => Promise.resolve(true));

  // Wi-Fi networks and the access points: made-up names, never a real one.
  let wifiNetworks: WifiNetworks = {
    present: true,
    on: true,
    networks: [
      { ssid: "Home", signal: 92, secure: true, active: true, known: true },
      { ssid: "Office", signal: 74, secure: true, active: false, known: true },
      { ssid: "Cafe Wi-Fi", signal: 58, secure: true, active: false, known: false },
      { ssid: "Guest", signal: 26, secure: false, active: false, known: false },
    ],
  };
  let mobileApns: MobileApns = {
    carrier: { name: "Claro BR", code: "72405" },
    entries: [
      { provider: "Claro", apn: "claro.com.br", username: "claro", password: "claro" },
      { provider: "Claro", apn: "bandalarga.claro.com.br", username: "claro", password: "claro" },
    ],
  };
  app.handle("wifiNetworks", () => Promise.resolve({ ...wifiNetworks, networks: wifiNetworks.networks.map((entry) => ({ ...entry })) }));
  app.handle("joinWifi", (args: unknown[]) => {
    const ssid = str(args, 0);
    const password = str(args, 1);
    const network = wifiNetworks.networks.find((entry) => entry.ssid === ssid);
    if (network === undefined) return Promise.resolve({ ok: false, error: "Network not found" });
    if (network.secure && !network.known && password.length === 0) return Promise.resolve({ ok: false, error: "Password required" });
    wifiNetworks = {
      present: true,
      on: true,
      networks: wifiNetworks.networks.map((entry) =>
        entry.ssid === ssid ? { ...entry, active: true, known: true } : { ...entry, active: false },
      ),
    };
    return Promise.resolve({ ok: true, error: "" });
  });
  app.handle("mobileApns", () =>
    Promise.resolve({ carrier: { ...mobileApns.carrier }, entries: mobileApns.entries.map((entry) => ({ ...entry })) }),
  );
  app.handle("hotspotPassword", () => Promise.resolve(demoHotspotPassword()));

  // Settings: the display of the shot machine, updates as the image has them, and the About page
  // with the live host's own kernel and uptime.
  let display: Display = {
    outputs: [
      {
        name: "Virtual-1",
        description: "Red Hat, Inc. QEMU Monitor",
        current: { width: 1920, height: 1200, refresh: 60 },
        modes: [
          { width: 1920, height: 1200, refresh: 60 },
          { width: 1280, height: 800, refresh: 60 },
          { width: 1024, height: 768, refresh: 60 },
        ],
        scale: 1,
      },
    ],
  };
  let updates: Updates = {
    current: "20261120",
    available: "",
    state: "idle",
    message: "",
    checked: minutesAgo(5),
    server: "http://10.0.2.2:8000/",
    channel: "stable",
    changes: [],
    previous: "",
  };
  const about: About = {
    name: "carlOS",
    version: "20261120",
    sealed: true,
    hostname: env.system.hostname,
    kernel: env.system.kernel,
    uptime: env.system.uptime,
    memory: { total: 4 * 1024 * 1024 * 1024, available: 2.5 * 1024 * 1024 * 1024 },
    storage: { ...filesFile.storage },
    rootPolicy: "none",
  };

  app.handle("display", () => Promise.resolve(display));
  app.handle("setScale", (args: unknown[]) => {
    const scale = typeof args[1] === "number" ? args[1] : Number(args[1]);
    display = { outputs: display.outputs.map((entry) => (entry.name === str(args, 0) ? { ...entry, scale } : entry)) };
    return Promise.resolve(display);
  });
  app.handle("setMode", (args: unknown[]) => {
    const width = typeof args[1] === "number" ? args[1] : Number(args[1]);
    const height = typeof args[2] === "number" ? args[2] : Number(args[2]);
    display = {
      outputs: display.outputs.map((entry) => {
        if (entry.name !== str(args, 0)) return entry;
        const mode = entry.modes.find((candidate) => candidate.width === width && candidate.height === height) ?? entry.current;
        return { ...entry, current: mode };
      }),
    };
    return Promise.resolve(display);
  });
  app.handle("updates", () => Promise.resolve(updates));
  app.handle("updateNotes", () => Promise.resolve(""));
  app.handle("checkUpdates", () => {
    updates = { ...updates, state: "checking", message: "" };
    return Promise.resolve(updates);
  });
  app.handle("installUpdate", () => {
    updates = { ...updates, state: "installing", message: "" };
    return Promise.resolve(updates);
  });
  app.handle("rollbackUpdate", () => {
    updates = { ...updates, state: "installing", message: "" };
    return Promise.resolve(updates);
  });
  app.handle("setUpdateChannel", (args: unknown[]) => {
    const channel = str(args, 0) === "testing" ? "testing" : "stable";
    updates = { ...updates, channel, message: "Updates come from the " + channel + " channel." };
    return Promise.resolve(updates);
  });
  app.handle("restart", () => Promise.resolve(true));
  app.handle("about", () => Promise.resolve(about));
  app.handle("memory", () =>
    Promise.resolve({ level: "ok", availableMiB: 2560, totalMiB: 4096, some10: 0.4, full10: 0 }),
  );

  // Store: the catalogue from `demo/catalogue.json`, and an installed list kept in memory. Every
  // change answers the list and emits "installed", as the real backend does.
  const catalogueFile = env.data.catalogue;
  let installed: Installed[] = [];
  // The install-kind permissions a fresh machine may grant; the page's table, lib/permissions.js,
  // is what names the kinds.
  const INSTALL_GRANTS = ["notifications", "system:battery", "system:network"];
  const installGrants = (uses: string[]): string[] => uses.filter((use) => INSTALL_GRANTS.includes(use));
  const cloneApp = (entry: App): App => ({
    ...entry,
    icon: { ...entry.icon },
    categories: [...entry.categories],
    layouts: [...entry.layouts],
    uses: [...entry.uses],
    lock: entry.lock === null ? null : { ...entry.lock },
    tested: entry.tested.map((test) => ({ ...test })),
    window: entry.window === null ? null : { ...entry.window },
    adapter: entry.adapter === null ? null : { ...entry.adapter },
  });
  const cloneInstalled = (list: Installed[]): Installed[] =>
    list.map((entry) => ({
      ...cloneApp(entry),
      granted: [...entry.granted],
      refused: [...(entry.refused ?? [])],
      start: entry.start,
      notifications: entry.notifications,
      addedAt: entry.addedAt,
      updatedAt: entry.updatedAt,
    }));
  for (const entry of catalogueFile.defaults) {
    const app = catalogueFile.apps.find((candidate) => candidate.id === entry.id);
    if (app === undefined) continue;
    const at = now() + installed.length;
    installed.push({
      ...cloneApp(app),
      granted: installGrants(app.uses),
      refused: [],
      start: entry.start,
      notifications: app.uses.includes("notifications"),
      addedAt: at,
      updatedAt: at,
    });
  }
  // carlOS's own Light apps: every use they declare granted, a tile on Start, as the backend lists
  // a system package.
  for (const app of env.data.systemApps) {
    if (app.kind !== "light") continue;
    const at = now() + installed.length;
    installed.push({
      ...cloneApp(app),
      source: "shell",
      system: true,
      granted: [...new Set(app.uses)].sort(),
      refused: [],
      start: true,
      notifications: app.uses.includes("notifications"),
      addedAt: at,
      updatedAt: at,
    });
  }
  for (const app of env.data.shippedApps) {
    if (app.kind !== "light") continue;
    const at = now() + installed.length;
    installed.push({
      ...cloneApp(app),
      granted: [...new Set(app.uses)].sort(),
      refused: [],
      start: true,
      notifications: app.uses.includes("notifications"),
      addedAt: at,
      updatedAt: at,
    });
  }
  // Each open app's renderer, as the phone maps them: fixed, plausible sizes for the demo's sites.
  const APP_MEMORY_MIB = [212, 190, 150, 120, 95, 230, 80, 170];
  const DEMO_MEMORY_EXTRA: [string, number][] = [
    ["messages", 190],
    ["tasks", 120],
    ["settings", 110],
    ["phone", 85],
  ];
  app.handle("memoryApps", () => {
    const sizes = new Map<string, number>();
    installed.forEach((entry, index) => sizes.set(entry.id, APP_MEMORY_MIB[index % APP_MEMORY_MIB.length] ?? 100));
    for (const [id, mib] of DEMO_MEMORY_EXTRA) if (!sizes.has(id)) sizes.set(id, mib);
    return Promise.resolve({
      at: now(),
      apps: [...sizes].map(([id, mib], index) => ({ site: "/apps/" + id + "/", pids: [7000 + index], pss: mib * 1024 * 1024 })),
      shell: 156 * 1024 * 1024,
      other: 410 * 1024 * 1024,
    });
  });
  const storeCatalogue = (): Catalogue => ({
    base: catalogueFile.base,
    apps: catalogueFile.apps.map(cloneApp),
    defaults: catalogueFile.defaults.map((entry) => ({ ...entry })),
    fetchedAt: now(),
    offline: false,
  });
  const inspectSite = (url: string): App => {
    let host = "";
    try {
      host = new URL(url).hostname;
    } catch {
      host = "";
    }
    const id = host.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "site";
    return {
      id,
      kind: "site",
      name: host,
      description: "",
      icon: { name: "", url: "", file: "", text: host.length > 0 ? host.charAt(0).toUpperCase() : "", ink: false },
      color: "",
      categories: [],
      layouts: ["phone", "desktop"],
      entry: url,
      window: null,
      adapter: null,
      uses: [],
      version: "",
      lock: null,
      home: null,
      source: "site",
      tested: [],
    };
  };
  app.handle("storeCatalogue", () => Promise.resolve(storeCatalogue()));
  app.handle("appAdapter", () => Promise.resolve({ css: "", js: "", runAt: "document-idle" })); // The demo carries no adapter code.
  app.handle("appOrigin", (args: unknown[]) => {
    const id = str(args, 0);
    const system = [...env.data.systemApps, ...env.data.shippedApps].find((app) => app.id === id && app.kind === "light");
    return Promise.resolve(system === undefined ? "" : "/apps/" + id + "/");
  });
  app.handle("lockLooks", () => Promise.resolve(env.data.locks));
  app.handle("homeLooks", () => Promise.resolve(env.data.homes));
  app.handle("keyboardLooks", () => Promise.resolve([]));
  app.handle("keyboardLayout", () => Promise.resolve(null));
  app.handle("inspectSite", (args: unknown[]) => Promise.resolve(inspectSite(str(args, 0))));
  // The demo has no network to a developer's laptop: it answers the list unchanged.
  app.handle("installDeveloper", () => Promise.resolve(cloneInstalled(installed)));

  // The demo has no terminal, security or session controls, and nothing to snooze: answer "not
  // here" in the contract's shape. Its page fetches the AI host itself, so the relay is unused.
  app.handle("aiRequest", () => Promise.resolve({ status: 501, body: "" }));
  app.handle("aiSessionNotices", () => Promise.resolve({ status: 501, body: "" }));
  app.handle("aiOpen", () => Promise.resolve(""));
  app.handle("aiCancel", () => Promise.resolve(undefined));
  app.handle("aiEndpoints", () => Promise.resolve(undefined));
  // The demo has no controlled frames, so no page registers WebMCP tools.
  app.handle("webmcpTools", () => Promise.resolve([]));
  app.handle("webmcpCall", () => Promise.resolve({ status: "gone", output: "", error: "the demo has no frames" }));
  app.handle("webmcpTag", () => Promise.resolve(null));
  app.handle("say", () => Promise.resolve(undefined));
  app.handle("sayStop", () => Promise.resolve(undefined));
  app.handle("voiceStatus", () => Promise.resolve({ ready: false, reason: "the demo has no voice" }));
  app.handle("terminalStatus", () => Promise.resolve({ available: false, mode: "none" } satisfies TerminalStatus));
  app.handle("terminalOpen", () => Promise.resolve(""));
  app.handle("terminalWrite", () => Promise.resolve(undefined));
  app.handle("terminalResize", () => Promise.resolve(undefined));
  app.handle("terminalClose", () => Promise.resolve(undefined));
  // The native player: one foreground playback, its state pushed as it changes.
  let nativePlayer = { state: "closed", position: 0, duration: 0, title: "", message: "" };
  app.handle("nativePlayerState", () => Promise.resolve({ ...nativePlayer }));
  app.handle("nativePlayerControl", (args: unknown[]) => {
    const command = str(args, 0);
    const ms = typeof args[1] === "number" && Number.isFinite(args[1]) ? Math.max(0, args[1]) : undefined;
    if (command === "play") nativePlayer = { ...nativePlayer, state: "playing", message: "" };
    else if (command === "pause") nativePlayer = { ...nativePlayer, state: "paused" };
    else if (command === "seek" && ms !== undefined) {
      const position = nativePlayer.duration > 0 ? Math.min(ms, nativePlayer.duration) : ms;
      nativePlayer = { ...nativePlayer, position };
    } else if (command === "close") nativePlayer = { state: "closed", position: 0, duration: 0, title: "", message: "" };
    else return Promise.resolve(undefined);
    app.emit("nativePlayer", { ...nativePlayer });
    return Promise.resolve(undefined);
  });
  app.handle("setScreen", () => Promise.resolve(false));
  app.handle("leaveSession", () => Promise.resolve(false));
  app.handle("powerOff", () => Promise.resolve(false));
  app.handle("security", () => Promise.resolve({ encrypted: false, unlock: "none", recoveryKey: false, state: "idle", message: "" } satisfies SecurityState));
  app.handle("setPin", () => Promise.resolve({ encrypted: false, unlock: "none", recoveryKey: false, state: "idle", message: "" } satisfies SecurityState));
  app.handle("createRecoveryKey", () => Promise.resolve({ encrypted: false, unlock: "none", recoveryKey: false, state: "idle", message: "" } satisfies SecurityState));
  app.handle("takeRecoveryKey", () => Promise.resolve(""));
  app.handle("powerwash", () => Promise.resolve(false));

  // The new home's own topics (contract.ts Events): the offer from Messages, Runs' week and the
  // Workshop's existence. They have no real app behind them, so they come from here and only here;
  // the missed calls are the call log's.
  // A test that needs a bare home passes `homeTopics: false`.
  if (env.homeTopics !== false) {
    const homeTopics: Record<string, unknown> = {
      suggested: { from: "Messages", offer: "Make an app for the Lisbon bills?", why: "You and Ana paid in three places this week." },
      runs: { distance: 12.4, unit: "km", period: "week", runs: 3 },
      workshop: true,
    };
    let published = 0;
    const timer = setInterval(() => {
      if (!app.ready || !app.running) return;
      for (const [topic, value] of Object.entries(homeTopics)) app.emit(topic, value);
      published += 1;
      if (published >= 3) clearInterval(timer);
    }, 700);
    if (typeof timer.unref === "function") timer.unref();
  }

  return {
    rows: (): DemoRows => ({
      projects: projects.map((project) => ({ ...project })),
      tasks: tasks.map((task) => ({ ...task })),
      duties: duties.map((duty) => ({ ...duty, days: [...duty.days] })),
      contacts: contacts.map((contact) => ({ ...contact, numbers: contact.numbers.map((number) => ({ ...number })) })),
      persons: persons.map((person) => ({ ...person })),
      records: records.map((record) => ({ ...record })),
      calls: phoneLog.map((entry) => ({ ...entry })),
      conversations: conversationList().map((entry) => ({ ...entry, id: entry.number })),
      messages: conversationsState.flatMap((thread) => thread.messages.map((message) => ({ ...message }))),
      photos: currentPhotos.map((entry) => ({ ...entry, id: entry.name })),
      albums: musicAlbums.map((album) => ({ id: album.id, name: album.name, artist: album.artist, year: album.year })),
      tracks: musicAlbums.flatMap((album) => album.tracks.map((track) => ({ ...track, album: album.id }))),
      installed: cloneInstalled(installed).map((entry) => ({ ...entry })),
    }),
    emitIncomingCall: (contactId: string): CallInfo | null => {
      const contact = contactFor(contactId);
      if (contact === undefined) return null;
      const number = contact.numbers[0]?.number ?? contactId;
      phoneCall = { id: nextId("call-in-"), provider: "modem", person: "", number, name: contact.name, direction: "in", state: "ringing", startedAt: now(), answeredAt: 0 };
      app.emit("call", phoneCall);
      return { ...phoneCall };
    },
  };
};
