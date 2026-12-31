/**
 * The carlOS API as @carlos/host types it. A method's name is the key of `CarlosRequest`, with its
 * argument tuple and its answer; an event's name is the key of `CarlosEvent`, with the value carlOS
 * sends. The package's major version is the carlOS API level it covers.
 */

import type { MirrorSignal, Port } from "@lightstart/rpc";

export interface AppInfo {
  id: string;
  name: string;
  version: string;
  capabilities: string[];
  api: number;
  served: number;
  window: string;
  resumed: boolean;
}

export interface Line {
  kind: string;
  label: string;
  text: string;
  detail: string;
}

export interface Music {
  title: string;
  artist: string;
  playing: boolean;
  position: number;
  duration: number;
  at: number;
}

export interface MediaNow {
  trackId: string;
  albumId: string;
  title: string;
  artist: string;
  album: string;
  year: number;
  cover: string;
  playing: boolean;
  position: number;
  duration: number;
  at: number;
  shuffle: boolean;
  repeat: boolean;
  index: number;
  queue: string[];
}

export interface MediaStatus {
  state: "idle" | "opening" | "playing" | "paused" | "failed";
  trackId: string;
  problem: "" | "missing" | "damaged" | "slow";
}

export interface MusicReading {
  done: number;
  total: number;
}

export type MediaKind = "image" | "video" | "audio";

export interface MediaPick {
  kinds?: MediaKind[];
  multiple?: boolean;
  max?: number;
}

export interface MediaItem {
  hash: string;
  kind: MediaKind;
  mime: string;
  name: string;
  title: string;
  width?: number;
  height?: number;
  duration?: number;
  url: string;
}

export interface LibraryItem {
  hash: string;
  kind: MediaKind;
  mime: string;
  size: number;
  path: string;
  name: string;
  title: string;
  tags: string[];
  width?: number;
  height?: number;
  duration?: number;
  added: number;
  hasTranscript: boolean;
  url: string;
}

export interface LibraryItemDetail extends LibraryItem {
  paths: string[];
  notes: string;
  missing: boolean;
}

export interface LibraryList {
  items: LibraryItem[];
  total: number;
}

export interface LibraryListOptions {
  kind?: MediaKind;
  query?: string;
  tag?: string;
  sort?: "recent" | "name";
  offset?: number;
  limit?: number;
}

export interface LibraryUpdate {
  title?: string;
  tags?: string[];
  notes?: string;
}

export interface LibraryChange {
  added: number;
  removed: number;
  changed: number;
}

export type LibraryTranscript = Record<string, unknown>;

/** A task an app contributes to Tasks. */
export interface ContributedTask {
  id: string;
  title: string;
  due?: string | null;
  note?: string | null;
  route?: string | null;
  done?: boolean;
}

/** A video's sound being re-encoded to AAC, as `media.transcode` relays it. */
export interface TranscodeProgress {
  input: string;
  output: string;
  pct: number;
  state: "running" | "done" | "failed";
  reason?: string;
}

/** A screen recording, as `capture.state` answers and relays it. */
export interface CaptureState {
  id: string;
  path: string;
  audio: "none" | "mic" | "system";
  startedAt: number;
  seconds: number;
  state: "recording" | "stopped" | "failed";
  reason?: string;
}

export interface TranscribeJob {
  id: string;
  hash: string;
  state: "queued" | "running" | "done" | "failed";
  pct: number;
  reason?: string;
}

export interface TranscribeState {
  available: boolean;
  reason?: string;
  engine?: string;
  model?: string;
  jobs: TranscribeJob[];
}

export interface Theme {
  id: string;
  name: string;
  ground: string;
  ink: string;
  inkDim: string;
  accent: string;
  font: string;
  fontUrl: string;
}

export interface WindowMirror {
  mode: "phone" | "desktop";
  size: "compact" | "medium" | "expanded";
  width: number;
  height: number;
  input: { touch: boolean; keyboard: boolean; pointer: boolean };
}

export interface SystemFont {
  family: string;
  faces: Array<{ file: string; weight: string }>;
}

export interface SystemFonts {
  text: SystemFont;
  mono: SystemFont;
}

export interface SystemTheme {
  id: string;
  name: string;
  scheme: "dark" | "light";
  ground: string;
  ink: string;
  accent: string;
  roles: Record<string, string>;
  apps: Record<string, string>;
  fonts?: SystemFonts;
}

export interface CameraList {
  current: string;
  cameras: Array<{ id: string; label: string }>;
}

export interface Place {
  id: string;
  name: string;
  path: string;
}

export interface Listing {
  path: string;
  entries: Array<{ name: string; kind: string; size: number; modified: number; type: string }>;
}

export interface Storage {
  total: number;
  free: number;
}

export interface FileStat {
  kind: "file" | "folder";
  size: number;
  mtime: number;
}

export interface GameProgress {
  done: number;
  total: number;
  best?: string;
}

export interface GameRead {
  data: unknown;
  intact: boolean;
}

export interface GameProgressRead {
  progress: GameProgress;
  intact: boolean;
}

export interface GameTile {
  eyebrow?: string;
  text: string;
  sub?: string;
}

export interface PersonRow {
  name: string;
  tels?: string[];
  emails?: string[];
}

export interface PersonContact {
  value: string;
  label?: string;
}

export interface PersonCard {
  name?: string;
  tels?: PersonContact[];
  emails?: PersonContact[];
  birthday?: string;
  notes?: string;
  favorite?: boolean;
}

export interface PeoplePick {
  fields?: Array<"name" | "tels" | "emails">;
  multiple?: boolean;
}

export interface CallReport {
  id: string;
  handle: string;
  direction: "in" | "out";
  state: "ringing" | "dialing" | "active" | "held" | "ended";
}

export interface MessageDeliver {
  id: string;
  handle: string;
  text: string;
  at: number;
}

export type WorkoutKind = "run" | "walk" | "ride" | "strength" | "other";

export interface WorkoutFigure {
  label: string;
  value: string;
}

export interface WorkoutStart {
  kind: WorkoutKind;
  gps?: boolean;
  heart?: string;
}

export interface WorkoutUpdate {
  id: string;
  title: string;
  figures: WorkoutFigure[];
}

export interface WorkoutSample {
  at: number;
  lat: number;
  lon: number;
  alt: number;
  accuracy: number;
  speed: number;
  heading: number;
  bpm?: number;
}

export interface WorkoutState {
  id: string;
  app: string;
  kind: WorkoutKind;
  state: "recording" | "paused";
  startedAt: number;
  title: string;
  figures: WorkoutFigure[];
  gps: { on: boolean; fix: boolean; accuracy: number };
}

export interface WorkoutControl {
  id: string;
  action: "pause" | "resume" | "lap" | "end";
  from: "app" | "lock" | "home";
}

export interface ActivityToday {
  available: boolean;
  steps: number;
  activeMinutes: number;
  byHour: number[];
}

export interface ActivityDay {
  date: string;
  steps: number;
  activeMinutes: number;
  byHour: number[];
}

export interface HeartDevice {
  id: string;
  name: string;
  rssi: number;
  battery: number;
  paired: boolean;
}

export interface HeartOwnedDevice extends HeartDevice {
  connected: boolean;
}

export interface HeartResult {
  ok: boolean;
  reason: string;
}

export interface HeartRate {
  device: string;
  app: string;
  at: number;
  bpm: number;
  rr: number[];
  contact: boolean | null;
}

/** A device an app may use through the Bluetooth core. */
export interface BluetoothAppDevice {
  id: string;
  name: string;
  connected: boolean;
  services: string[];
}

/** One GATT characteristic an app may reach, with BlueZ's flags lowercased. */
export interface BluetoothAppCharacteristic {
  uuid: string;
  properties: string[];
}

/** One GATT service an app may reach. */
export interface BluetoothAppService {
  uuid: string;
  characteristics: BluetoothAppCharacteristic[];
}

/** Whether an app's Bluetooth call worked, and plain words for why not. */
export interface BluetoothAppResult {
  ok: boolean;
  reason: string;
}

/** The services a connect answered; blocklisted services are left out. */
export interface BluetoothAppConnectResult extends BluetoothAppResult {
  services: BluetoothAppService[];
}

/** A characteristic read's value, base64. */
export interface BluetoothAppReadResult extends BluetoothAppResult {
  value: string;
}

/** A low-energy device an app's picker scan found. */
export interface BluetoothAppFound {
  id: string;
  name: string;
  rssi: number;
  uuids: string[];
  paired: boolean;
}

/** One notification's value, for the app that subscribed to it and no other. */
export interface BluetoothAppValue {
  device: string;
  service: string;
  characteristic: string;
  value: string;
}

/** A granted device that dropped by itself, for each app using it. */
export interface BluetoothAppDisconnected {
  device: string;
}

/** What an app asks the picker for. */
export interface BluetoothPick {
  services?: string[];
  optionalServices?: string[];
  name?: string;
  namePrefix?: string;
  all?: boolean;
}

export interface LiveState {
  label: string;
  text: string;
  action?: { id: string; label: string } | null;
}

/** A running workout as a lock or a home draws it. */
export interface WorkoutBox {
  app: string;
  appName: string;
  kind: WorkoutKind;
  state: "recording" | "paused";
  title: string;
  figures: WorkoutFigure[];
}

/** An app's live line as a lock or a home draws it. */
export interface LiveLine {
  app: string;
  appName: string;
  label: string;
  text: string;
  action?: { id: string; label: string };
  notice?: boolean;
}

export type TileSize = "small" | "wide" | "large" | "full" | "strip";

export interface HomeItem {
  id: string;
  size?: TileSize;
}

export interface HomeChange {
  do: "add" | "move" | "remove" | "resize";
  id: string;
  size?: TileSize;
  before?: string;
  after?: string;
  page?: "new";
  dock?: number;
  from?: "dock";
}

export interface StoreAnswer {
  kind: "response";
  id: string;
  ok: boolean;
  value?: unknown;
  error?: unknown;
}

export interface CarlosRequest {
  "app.info": { args: []; answer: AppInfo };
  "apps.open": { args: [id: string, route?: string]; answer: null };
  "system.battery": { args: []; answer: { present: boolean; level: number; charging: boolean } };
  "system.network": { args: []; answer: { online: boolean; wifi: unknown; cell: unknown } };
  "notify": { args: [{ title: string; body?: string }]; answer: null };
  "lock.info": { args: []; answer: unknown };
  "lock.lines": { args: []; answer: Line[] };
  "lock.glance": { args: []; answer: unknown };
  "lock.unlock": { args: []; answer: "open" | "pin" };
  "lock.opened": { args: []; answer: null };
  "lock.shown": { args: []; answer: null };
  "lock.music": { args: []; answer: Music | null };
  "lock.music.toggle": { args: []; answer: Music | null };
  "lock.music.next": { args: []; answer: Music | null };
  "lock.music.previous": { args: []; answer: Music | null };
  "lock.workout": { args: []; answer: WorkoutBox | null };
  "lock.workout.control": { args: [action: "pause" | "resume" | "lap"]; answer: boolean };
  "lock.live": { args: []; answer: LiveLine[] };
  "lock.live.action": { args: [app: string, actionId: string]; answer: null };
  "home.info": { args: []; answer: unknown };
  "home.lines": { args: []; answer: Line[] };
  "home.apps": { args: []; answer: unknown };
  "home.music": { args: []; answer: Music | null };
  "home.music.toggle": { args: []; answer: Music | null };
  "home.music.next": { args: []; answer: Music | null };
  "home.music.previous": { args: []; answer: Music | null };
  "home.workout": { args: []; answer: WorkoutBox | null };
  "home.workout.control": { args: [action: "pause" | "resume" | "lap"]; answer: boolean };
  "home.live": { args: []; answer: LiveLine[] };
  "home.live.action": { args: [app: string, actionId: string]; answer: null };
  "home.live.open": { args: [app: string]; answer: null };
  "home.open": { args: [id: string]; answer: null };
  "home.arrange": { args: [change: HomeChange]; answer: boolean };
  "home.search": { args: []; answer: null };
  "home.shown": { args: []; answer: null };
  "keyboard.info": { args: []; answer: unknown };
  "keyboard.field": { args: []; answer: unknown };
  "keyboard.type": { args: [text: string]; answer: null };
  "keyboard.key": { args: [key: "Backspace" | "Enter" | "ArrowLeft" | "ArrowRight"]; answer: null };
  "keyboard.height": { args: [height: number]; answer: null };
  "keyboard.shown": { args: []; answer: null };
  "terminal.status": { args: []; answer: { available: boolean; mode: "vm" | "direct" | "none" } };
  "terminal.open": { args: [cols: number, rows: number]; answer: string };
  "terminal.attach": { args: [id: string]; answer: boolean };
  "terminal.write": { args: [id: string, data: string]; answer: null };
  "terminal.resize": { args: [id: string, cols: number, rows: number]; answer: null };
  "terminal.close": { args: [id: string]; answer: null };
  "camera.list": { args: []; answer: CameraList };
  "camera.select": { args: [id: string]; answer: CameraList };
  "camera.viewfinder": { args: []; answer: string };
  "camera.take": { args: []; answer: { path: string; preview: string } };
  "photos.scan": { args: []; answer: null };
  "photos.thumbs": { args: [names: string[]]; answer: Array<{ id: string; data: string }> };
  "photos.view": { args: [name: string]; answer: string };
  "photos.delete": { args: [name: string]; answer: null };
  "files.places": { args: []; answer: Place[] };
  "files.list": { args: [path: string]; answer: Listing };
  "files.createFolder": { args: [path: string]; answer: Listing };
  "files.rename": { args: [path: string, name: string]; answer: Listing };
  "files.remove": { args: [path: string]; answer: Listing };
  "files.move": { args: [paths: string[], folder: string]; answer: Listing };
  "files.copy": { args: [paths: string[], folder: string]; answer: Listing };
  "files.read": { args: [{ path: string; as?: "text" | "bytes" }]; answer: { text: string } | { data: string } };
  "files.write": { args: [{ path: string; text?: string; data?: string }]; answer: true };
  "files.stat": { args: [{ path: string }]; answer: FileStat | null };
  "files.storage": { args: []; answer: Storage };
  "games.save": { args: [data: unknown]; answer: true };
  "games.load": { args: []; answer: GameRead | null };
  "games.progress": { args: [progress: GameProgress]; answer: true };
  "games.progressRead": { args: []; answer: GameProgressRead | null };
  "tile.set": { args: [tile: GameTile | null]; answer: true };
  "system.vibrate": { args: [effect: "tap" | "drop" | "win"]; answer: true };
  "media.play": { args: [trackIds: string[], index: number]; answer: null };
  "media.queue": { args: [trackIds: string[], index: number]; answer: null };
  "media.toggle": { args: []; answer: null };
  "media.next": { args: []; answer: null };
  "media.previous": { args: []; answer: null };
  "media.seek": { args: [ratio: number]; answer: null };
  "media.shuffle": { args: [on: boolean]; answer: null };
  "media.repeat": { args: [on: boolean]; answer: null };
  "music.covers": { args: [albumIds: string[]]; answer: Array<{ id: string; data: string }> };
  "music.scan": { args: []; answer: null };
  "stores.request": { args: [frame: unknown]; answer: StoreAnswer };
  "window.setTitle": { args: [title: string]; answer: null };
  "window.fullscreen": { args: [on: boolean]; answer: true };
  "window.keepAwake": { args: [on: boolean]; answer: true };
  "people.pick": { args: [input?: PeoplePick]; answer: { people: PersonRow[] } };
  "people.rows": { args: []; answer: { people: PersonRow[] } };
  "people.save": { args: [record: { id?: string; name: string; tels: string[]; emails: string[] }]; answer: null };
  "people.create": { args: [input: PersonCard & { name: string }]; answer: { id: string } };
  "people.update": { args: [input: PersonCard & { id: string }]; answer: null };
  "people.remove": { args: [{ id: string }]; answer: null };
  "people.favorite": { args: [{ id: string; on: boolean }]; answer: null };
  "people.setMe": { args: [{ id: string | null }]; answer: null };
  "people.link": { args: [{ a: string; b: string }]; answer: { id: string } };
  "people.unlink": { args: [{ person: string; record: string }]; answer: null };
  "people.import": { args: [{ path: string }]; answer: { added: number } };
  "people.export": { args: [{ id: string }]; answer: { vcard: string } };
  "people.importSim": { args: []; answer: { added: number } };
  "people.accounts": { args: []; answer: unknown[] };
  "people.addAccount": { args: [{ name?: string; url: string; username: string; password: string }]; answer: unknown };
  "people.removeAccount": { args: [{ id: string }]; answer: null };
  "people.syncAccount": { args: [{ id: string }]; answer: unknown };
  "calls.dial": { args: [{ handle: string }]; answer: { placed: boolean } };
  "calls.place": { args: [{ handle: string }]; answer: { ok: boolean } };
  "calls.forget": { args: [{ id?: string }]; answer: null };
  "calls.report": { args: [call: CallReport]; answer: null };
  "messages.compose": { args: [{ to?: string; text?: string }]; answer: { sent: boolean } };
  "messages.deliver": { args: [message: MessageDeliver]; answer: null };
  "messages.send": { args: [{ conversation?: string; handle?: string; text: string }]; answer: { ok: boolean; error?: string } };
  "messages.markRead": { args: [{ conversation: string }]; answer: null };
  "messages.remove": { args: [{ conversation: string }]; answer: null };
  "messages.draft": { args: [{ conversation: string; text: string }]; answer: null };
  "workout.start": { args: [input: WorkoutStart]; answer: { id: string } };
  "workout.update": { args: [input: WorkoutUpdate]; answer: boolean };
  "workout.pause": { args: [{ id: string }]; answer: boolean };
  "workout.resume": { args: [{ id: string }]; answer: boolean };
  "workout.lap": { args: [{ id: string }]; answer: boolean };
  "workout.end": { args: [{ id: string }]; answer: boolean };
  "workout.samples": { args: [{ id: string; since?: number }]; answer: WorkoutSample[] };
  "workout.announce": { args: [{ id: string; text: string }]; answer: boolean };
  "workout.state": { args: []; answer: WorkoutState | null };
  "activity.today": { args: []; answer: ActivityToday };
  "activity.days": { args: [{ from: string; to: string }]; answer: ActivityDay[] };
  "heart.pick": { args: []; answer: { device: { id: string; name: string } | null } };
  "heart.connect": { args: [{ device: string }]; answer: HeartResult };
  "heart.disconnect": { args: [{ device: string }]; answer: boolean };
  "heart.devices": { args: []; answer: HeartOwnedDevice[] };
  "bluetooth.pick": { args: [filter?: BluetoothPick]; answer: { device: { id: string; name: string; services: string[] } | null } };
  "bluetooth.devices": { args: [filter?: Record<string, never>]; answer: BluetoothAppDevice[] };
  "bluetooth.connect": { args: [{ device: string }]; answer: BluetoothAppConnectResult };
  "bluetooth.disconnect": { args: [{ device: string }]; answer: BluetoothAppResult };
  "bluetooth.forget": { args: [{ device: string }]; answer: { ok: boolean; reason: string } };
  "bluetooth.read": { args: [{ device: string; service: string; characteristic: string }]; answer: BluetoothAppReadResult };
  "bluetooth.write": { args: [{ device: string; service: string; characteristic: string; value: string; response?: boolean }]; answer: BluetoothAppResult };
  "bluetooth.notify": { args: [{ device: string; service: string; characteristic: string; on: boolean }]; answer: BluetoothAppResult };
  "live.set": { args: [state: LiveState | null]; answer: true };
  "media.pick": { args: [input?: MediaPick]; answer: { items: MediaItem[] } };
  "media.transcode": { args: [{ path: string; to?: string }]; answer: { path: string } };
  "library.list": { args: [options?: LibraryListOptions]; answer: LibraryList };
  "library.search": { args: [{ query: string; limit?: number }]; answer: LibraryItem[] };
  "library.get": { args: [{ hash: string } | { path: string }]; answer: LibraryItemDetail | null };
  "library.thumbs": { args: [{ hashes: string[] }]; answer: { thumbs: { hash: string; data: string }[] } };
  "library.update": { args: [{ hash: string } & LibraryUpdate]; answer: LibraryItemDetail };
  "library.scan": { args: []; answer: LibraryChange };
  "library.transcript": { args: [{ hash: string }]; answer: LibraryTranscript | null };
  "library.transcribe": { args: [{ hash: string }]; answer: { id: string } };
  "library.transcribeState": { args: []; answer: TranscribeState };
  "capture.screenshot": { args: [] | [{ output?: string }]; answer: { path: string } };
  "capture.start": { args: [] | [{ audio?: "none" | "mic" | "system"; output?: string }]; answer: { id: string } };
  "capture.stop": { args: []; answer: { path: string; seconds: number } };
  "capture.state": { args: []; answer: CaptureState | null };
  /** false where carlOS cannot run a companion page at all: in a browser tab. */
  "page.open": { args: []; answer: null | false };
  "page.send": { args: [unknown]; answer: boolean };
  "page.close": { args: []; answer: null };
  "computer.computers": { args: []; answer: Array<{ id: string; name: string; online: boolean; lastSeenMs: number; error: string }> };
  "computer.sessions": { args: [] | [{ computer?: string }]; answer: { computers: Array<{ id: string; name: string; online: boolean; lastSeenMs: number; error: string; sessions: unknown[]; requests: unknown[]; limits: unknown[] }>; generatedMs: number } };
  "computer.transcript": { args: [{ computer: string; target: string; before?: string; limit?: number }]; answer: { revision: number; seq: number; rows: unknown[]; hasMore: boolean; lastRowId: string } };
  "computer.send": { args: [{ computer: string; target: string; text: string }]; answer: { delivered: boolean; queued: boolean; why: string } };
  "computer.answer": { args: [{ computer: string; target: string; id: string; state?: "answered" | "cancelled"; choice?: string; answers?: Array<{ question: string; labels: string[]; text: string }>; message?: string }]; answer: { ok: boolean; why: string } };
  "computer.approval": { args: [{ computer: string; target: string; mode: string }]; answer: { ok: boolean; why: string } };
  "computer.suggest": { args: [{ computer: string; target: string; text: string }]; answer: { items: Array<{ value: string; label: string; detail: string; confirm: string }> } };
  "computer.command": { args: [{ computer: string; target: string; text: string }]; answer: { ok: boolean; why: string; said: string } };
  "computer.offers": { args: [{ computer: string; target: string }]; answer: { settings: Array<{ id: string; title: string; value: string; detail: string; confirm: string }>; pages: Array<{ id: string; title: string; value: string; detail: string; confirm: string }>; actions: Array<{ id: string; title: string; value: string; detail: string; confirm: string }> } };
  "computer.page": { args: [{ computer: string; target: string; page: string; parent?: string }]; answer: { ok: boolean; why: string; title: string; info: string; nodes: Array<{ id: string; label: string; detail: string; state: string; folder: boolean; enabled: boolean }> } };
  "computer.item": { args: [{ computer: string; target: string; page: string; row: string }]; answer: { ok: boolean; why: string; title: string; detail: string; kind: string; text: string; rows: unknown[] } };
  "computer.start": { args: [{ computer: string; folder?: string; prompt?: string; agent?: string; resume?: string; assistant?: boolean }]; answer: { started: boolean; pid: number; why: string } };
  "tasks.contribute": { args: [{ tasks: ContributedTask[] }]; answer: true };
  "tasks.contributed": { args: []; answer: { tasks: ContributedTask[] } };
}

export type CarlosMethod = keyof CarlosRequest;

export interface CarlosEvent {
  "app.paused": null;
  "app.resumed": null;
  "lock.pin": unknown;
  "lock.wake": null;
  "lock.sleep": null;
  "home.pressed": null;
  "terminal.data": { id: string; data: string };
  "terminal.exit": { id: string; status: number };
  "stores.event": { model: string; action: string; row: unknown };
  "calls.on": { app: string; action: "dial" | "answer" | "hangup" | "hold" | "dtmf"; id: string; handle?: string; digits?: string };
  "messages.onSend": { app: string; action: "send"; id: string; handle: string; text: string };
  "workout.control": WorkoutControl;
  "workout.sample": WorkoutSample & { id: string };
  "workout.state": WorkoutState | null;
  "heart.rate": HeartRate;
  "bluetooth.value": BluetoothAppValue;
  "bluetooth.disconnected": BluetoothAppDisconnected;
  "live.action": { action: { id: string; label: string } };
  "library.changed": LibraryChange;
  "library.transcribe": TranscribeJob;
  "capture.state": CaptureState;
  "media.transcode": TranscodeProgress;
  "assistant.acting": { task: string; acting: boolean };
  "window.fullscreen": { on: false; reason: "back" | "background" | "lock" | "app" };
  "tasks.done": { id: string };
  "page.message": unknown;
  "computer.sessions": { changed: true };
}

export type CarlosEventName = keyof CarlosEvent;

export interface CarlosMirror {
  "system.theme": SystemTheme;
  "system.window": WindowMirror;
  "media.now": MediaNow | null;
  "media.status": MediaStatus;
  "music.reading": MusicReading | null;
}

export interface Carlos {
  present: boolean;
  ready: Promise<AppInfo>;
  can(name: string): boolean;
  request<M extends CarlosMethod>(method: M, args?: CarlosRequest[M]["args"]): Promise<CarlosRequest[M]["answer"]>;
  on<E extends CarlosEventName>(name: E, fn: (value: CarlosEvent[E]) => void): () => void;
  port: Port;
}

export function whenCarlos(waitMs?: number): Promise<Carlos | null>;
export function follow(name: string, signal: MirrorSignal<unknown>, check?: (value: unknown) => boolean): () => void;
export function isLines(value: unknown): value is Line[];
export function isMusic(value: unknown): value is Music;
export function lightThemeOf(theme: Theme): unknown;
