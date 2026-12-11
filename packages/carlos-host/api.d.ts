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

export interface SystemTheme {
  id: string;
  name: string;
  scheme: "dark" | "light";
  ground: string;
  ink: string;
  accent: string;
  roles: Record<string, string>;
  apps: Record<string, string>;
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
  "home.info": { args: []; answer: unknown };
  "home.lines": { args: []; answer: Line[] };
  "home.apps": { args: []; answer: unknown };
  "home.music": { args: []; answer: Music | null };
  "home.music.toggle": { args: []; answer: Music | null };
  "home.music.next": { args: []; answer: Music | null };
  "home.music.previous": { args: []; answer: Music | null };
  "home.open": { args: [id: string]; answer: null };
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
  "files.storage": { args: []; answer: Storage };
  "games.save": { args: [data: unknown]; answer: true };
  "games.load": { args: []; answer: GameRead | null };
  "games.progress": { args: [progress: GameProgress]; answer: true };
  "games.progressRead": { args: []; answer: GameProgressRead | null };
  "tile.set": { args: [tile: GameTile | null]; answer: true };
  "system.vibrate": { args: [effect: "tap" | "drop" | "win"]; answer: true };
  "media.play": { args: [trackIds: string[], index: number]; answer: null };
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
}

export type CarlosMethod = keyof CarlosRequest;

export interface CarlosEvent {
  "app.paused": null;
  "app.resumed": null;
  "lock.pin": unknown;
  "lock.wake": null;
  "terminal.data": { id: string; data: string };
  "terminal.exit": { id: string; status: number };
  "stores.event": { model: string; action: string; row: unknown };
  "calls.on": { app: string; action: "dial" | "answer" | "hangup" | "hold" | "dtmf"; id: string; handle?: string; digits?: string };
  "messages.onSend": { app: string; action: "send"; id: string; handle: string; text: string };
}

export type CarlosEventName = keyof CarlosEvent;

export interface CarlosMirror {
  "system.theme": SystemTheme;
  "system.window": WindowMirror;
  "media.now": MediaNow | null;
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
