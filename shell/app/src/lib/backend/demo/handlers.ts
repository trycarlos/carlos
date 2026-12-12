/**
 * @file The fake backend the shot and demo tools drive the shell with: every handler `shot.ts` used
 * to register inline, moved here and fed from the JSON files in `data/`. The values follow the
 * shapes in `contract.ts`; nothing new is invented and nothing leaves the machine. A caller may
 * trigger an incoming call or an SMS later through the returned helpers.
 */
import type {
  About,
  App,
  CallAudio,
  CallInfo,
  CallLogEntry,
  CallsState,
  Cameras,
  Catalogue,
  CatalogueDefault,
  Contact,
  Conversation,
  Display,
  Duty,
  Entry,
  Installed,
  Listing,
  LoginOffer,
  Message,
  MobileApns,
  MusicAlbum,
  MusicCover,
  PhotoEntry,
  PhotoThumb,
  PinState,
  Place,
  Project,
  SavedLogin,
  SecurityState,
  Storage,
  Task,
  TerminalStatus,
  Updates,
  WifiNetworks,
} from "../../../../../contract.ts";

/** The catalogue file as `apps/catalogue.py` writes it: the apps and a fresh machine's defaults. */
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
  app.handle("locationInUse", () => Promise.resolve(undefined));
  app.handle("locateOnce", () => Promise.resolve({ latitude: -22.9, longitude: -43.2 }));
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
  // The lock's PIN with made-up values: a PIN is needed, and 2468 opens it. Setting one changes
  // the demo's own answer, so the sheet's flow can be tried without a phone.
  let demoPin = "2468";
  let demoPinState: PinState = { state: "idle", message: "", at: 0 };
  app.handle("pinRequired", () => Promise.resolve(demoPin !== ""));
  app.handle("unlock", (args: unknown[]) => Promise.resolve({ ok: str(args, 0) === demoPin, wait: 0 }));
  app.handle("pinState", () => Promise.resolve({ ...demoPinState }));
  app.handle("setAccountPin", (args: unknown[]) => {
    const current = str(args, 0);
    const next = str(args, 1);
    if (demoPin !== "" && current !== demoPin) {
      demoPinState = { state: "error", message: "The current PIN is wrong.", at: now() };
    } else if (next !== "" && !/^[0-9]{4,12}$/.test(next)) {
      demoPinState = { state: "error", message: "A PIN is 4 to 12 digits.", at: now() };
    } else {
      demoPin = next;
      demoPinState = { state: "done", message: next === "" ? "PIN removed." : "PIN changed.", at: now() };
    }
    return Promise.resolve({ ...demoPinState, state: "working" as const });
  });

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

  // Quick settings: fixed values, so the phone's panel is filled, and live toggles.
  let screenSettings: { screenOffSeconds: number, lockOn: "screen-off" | "power-key", mode: "auto" | "phone" | "desktop" } = { screenOffSeconds: 0, lockOn: "power-key", mode: "auto" };
  app.handle("screenSettings", () => Promise.resolve({ ...screenSettings }));
  app.handle("setScreenOffSeconds", (args: unknown[]) => {
    const seconds = typeof args[0] === "number" ? args[0] : Number(args[0]);
    if (![0, 30, 60, 120, 300, 600].includes(seconds)) return Promise.reject(new Error("screen off must be 0, 30, 60, 120, 300 or 600 seconds"));
    screenSettings = { ...screenSettings, screenOffSeconds: seconds };
    return Promise.resolve({ ...screenSettings });
  });
  app.handle("setLockOn", (args: unknown[]) => {
    const lockOn = str(args, 0);
    if (lockOn !== "screen-off" && lockOn !== "power-key") return Promise.reject(new Error('lock must be "screen-off" or "power-key"'));
    screenSettings = { ...screenSettings, lockOn };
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
  app.handle("aiOpen", () => Promise.resolve(""));
  app.handle("aiCancel", () => Promise.resolve(undefined));
  app.handle("say", () => Promise.resolve(undefined));
  app.handle("sayStop", () => Promise.resolve(undefined));
  app.handle("voiceStatus", () => Promise.resolve({ ready: false, reason: "the demo has no voice" }));
  app.handle("terminalStatus", () => Promise.resolve({ available: false, mode: "none" } satisfies TerminalStatus));
  app.handle("terminalOpen", () => Promise.resolve(""));
  app.handle("terminalWrite", () => Promise.resolve(undefined));
  app.handle("terminalResize", () => Promise.resolve(undefined));
  app.handle("terminalClose", () => Promise.resolve(undefined));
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
