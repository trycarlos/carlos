/**
 * @file The files the shell page may browse: a user's home directory as a small file-system
 * API. Paths are relative to the home, and nothing outside it, after symlinks, is ever reached.
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  statfsSync,
  writeFileSync,
} from "node:fs";
import type { Stats } from "node:fs";
import { randomBytes } from "node:crypto";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { Entry, GameRead, Listing, Place, Storage } from "../contract.ts";
import { defineService, method, type Service } from "../host/service.ts";
import { sign, verify } from "./signing.ts";

const invalid = (): Error => new Error("invalid path");

/** The largest JSON text an app may keep as a game save. */
export const MAX_GAME_SAVE = 256 * 1024;

/** An app id, as the catalogue and the host API make them. */
const GAME_ID = /^[a-z0-9-]{1,40}$/;

let tempSeq = 0;

const parentOf = (path: string): string => {
  const at = path.lastIndexOf("/");
  return at < 0 ? "" : path.slice(0, at);
};

export class Files {
  home: string;
  /** Where the per-device signing key lives, outside the person's home. */
  stateDir: string;

  private key: Buffer | null = null;

  constructor(home: string, stateDir?: string) {
    const absolute = resolve(home);
    this.home = existsSync(absolute) ? realpathSync(absolute) : absolute;
    this.stateDir = stateDir === undefined ? join(dirname(this.home), "." + basename(this.home) + "-state") : resolve(stateDir);
  }

  places(): Place[] {
    const places: Place[] = [{ id: "home", name: "Home", path: "" }];
    const named: { id: "downloads" | "documents" | "music" | "pictures"; name: string }[] = [
      { id: "downloads", name: "Downloads" },
      { id: "documents", name: "Documents" },
      { id: "music", name: "Music" },
      { id: "pictures", name: "Pictures" },
    ];
    for (const place of named) {
      const path = join(this.home, place.name);
      try {
        if (existsSync(path) && statSync(path).isDirectory()) places.push({ id: place.id, name: place.name, path: place.name });
      } catch {
        continue;
      }
    }
    return places;
  }

  listDir(path: string): Listing {
    const absolute = this.locate(path);
    let info: Stats;
    try {
      info = statSync(absolute);
    } catch {
      throw new Error("no such folder");
    }
    if (!info.isDirectory()) throw new Error("no such folder");
    const entries: Entry[] = [];
    for (const name of readdirSync(absolute)) {
      if (name.startsWith(".")) continue;
      let entry: Stats;
      try {
        entry = statSync(join(absolute, name));
      } catch {
        continue;
      }
      const folder = entry.isDirectory();
      entries.push({
        name,
        kind: folder ? "folder" : "file",
        size: folder ? 0 : entry.size,
        modified: entry.mtimeMs,
        type: folder ? "Folder" : this.typeOf(name),
      });
    }
    entries.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
      const left = a.name.toLowerCase();
      const right = b.name.toLowerCase();
      if (left < right) return -1;
      if (left > right) return 1;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
    return { path, entries };
  }

  makeDir(path: string): Listing {
    if (path.length === 0) throw new Error("already exists");
    const absolute = this.locate(path);
    try {
      mkdirSync(absolute);
    } catch {
      if (existsSync(absolute)) throw new Error("already exists");
      throw new Error("no such folder");
    }
    return this.listDir(parentOf(path));
  }

  rename(path: string, name: string): Listing {
    if (path.length === 0) throw invalid();
    const target = this.checkName(name);
    const source = this.locate(path);
    if (!existsSync(source)) throw new Error("no such file or folder");
    const parent = parentOf(path);
    const destinationPath = parent.length === 0 ? target : parent + "/" + target;
    const destination = this.locate(destinationPath);
    if (existsSync(destination)) throw new Error("already exists");
    try {
      renameSync(source, destination);
    } catch {
      throw new Error("could not rename");
    }
    return this.listDir(parent);
  }

  remove(path: string): Listing {
    if (path.length === 0) throw new Error("cannot remove the home folder");
    const target = this.locate(path);
    if (!existsSync(target)) throw new Error("no such file or folder");
    try {
      rmSync(target, { recursive: true, force: true });
    } catch {
      throw new Error("could not remove");
    }
    return this.listDir(parentOf(path));
  }

  move(paths: string[], folder: string): Listing {
    const destination = this.folder(folder);
    for (const path of paths) {
      const source = this.source(path);
      if (parentOf(path) === folder || realpathSync(dirname(source)) === destination.real) continue;
      this.refuseInside(source, destination);
      const target = join(destination.absolute, this.freeName(destination.absolute, basename(path)));
      try {
        renameSync(source, target);
      } catch (error) {
        if (!this.crossDevice(error)) throw new Error("could not move");
        try {
          cpSync(source, target, { recursive: true, errorOnExist: true, force: false });
          rmSync(source, { recursive: true, force: true });
        } catch {
          throw new Error("could not move");
        }
      }
    }
    return this.listDir(folder);
  }

  copy(paths: string[], folder: string): Listing {
    const destination = this.folder(folder);
    for (const path of paths) {
      const source = this.source(path);
      this.refuseInside(source, destination);
      const target = join(destination.absolute, this.freeName(destination.absolute, basename(path)));
      try {
        cpSync(source, target, { recursive: true, errorOnExist: true, force: false });
      } catch {
        throw new Error("could not copy");
      }
    }
    return this.listDir(folder);
  }

  saveGame(id: string, data: string): boolean {
    return this.writeGame(id, "save.json", "save", data);
  }

  loadGame(id: string): GameRead | null {
    return this.readGame(id, "save.json", "save");
  }

  saveProgress(id: string, data: string): boolean {
    return this.writeGame(id, "progress.json", "progress", data);
  }

  loadProgress(id: string): GameRead | null {
    return this.readGame(id, "progress.json", "progress");
  }

  storage(): Storage {
    const info = statfsSync(this.home);
    return { total: info.bsize * info.blocks, free: info.bsize * info.bavail };
  }

  private writeGame(id: string, name: string, kind: string, data: string): boolean {
    if (data.length > MAX_GAME_SAVE) throw new Error("the save is longer than " + String(MAX_GAME_SAVE) + " characters");
    const target = this.gamePath(id, name, true);
    if (target === null) throw new Error("invalid game");
    let value: unknown;
    try {
      value = JSON.parse(data) as unknown;
    } catch {
      throw new Error("could not save");
    }
    const text = JSON.stringify(value);
    const record = { v: 1, data: value, mac: sign(this.gameKey(), [id, kind, text]) };
    const temp = target + "." + String(process.pid) + "." + String(++tempSeq) + ".tmp";
    try {
      writeFileSync(temp, JSON.stringify(record), "utf8");
      renameSync(temp, target);
    } catch {
      try {
        rmSync(temp, { force: true });
      } catch {}
      throw new Error("could not save");
    }
    return true;
  }

  private readGame(id: string, name: string, kind: string): GameRead | null {
    const target = this.gamePath(id, name, false);
    if (target === null || !existsSync(target)) return null;
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(target, "utf8")) as unknown;
    } catch {
      return null;
    }
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      const record = parsed as Record<string, unknown>;
      if (record["v"] === 1 && Object.prototype.hasOwnProperty.call(record, "data") && typeof record["mac"] === "string") {
        const intact = verify(this.gameKey(), [id, kind, JSON.stringify(record["data"])], record["mac"]);
        return { data: record["data"], intact };
      }
    }
    return { data: parsed, intact: false };
  }

  private gameKey(): Buffer {
    if (this.key !== null) return this.key;
    const file = join(this.stateDir, "game.key");
    mkdirSync(this.stateDir, { recursive: true, mode: 0o700 });
    try {
      this.key = readFileSync(file);
    } catch {
      const key = randomBytes(32);
      try {
        writeFileSync(file, key, { mode: 0o600, flag: "wx" });
        this.key = key;
      } catch (error) {
        if (typeof error === "object" && error !== null && (error as NodeJS.ErrnoException).code === "EEXIST") {
          this.key = readFileSync(file);
        } else {
          throw new Error("could not sign the save");
        }
      }
    }
    return this.key;
  }

  private gamePath(id: string, name: string, create: boolean): string | null {
    if (!GAME_ID.test(id)) throw new Error("invalid game");
    const dir = join(this.home, "Games", id);
    if (!create && !existsSync(dir)) return null;
    mkdirSync(dir, { recursive: true });
    if (!this.contains(realpathSync(dir))) throw new Error("outside the home");
    return join(dir, name);
  }

  private folder(path: string): { absolute: string; real: string } {
    const absolute = this.locate(path);
    let info: Stats;
    try {
      info = statSync(absolute);
    } catch {
      throw new Error("no such folder");
    }
    if (!info.isDirectory()) throw new Error("no such folder");
    return { absolute, real: realpathSync(absolute) };
  }

  private source(path: string): string {
    if (path.length === 0) throw invalid();
    const absolute = this.locate(path);
    if (!existsSync(absolute)) throw new Error("no such file or folder");
    return absolute;
  }

  private refuseInside(source: string, destination: { real: string }): void {
    let info: Stats;
    try {
      info = statSync(source);
    } catch {
      throw new Error("no such file or folder");
    }
    if (!info.isDirectory()) return;
    if (this.isWithin(realpathSync(source), destination.real)) throw new Error("cannot move a folder into itself");
  }

  private isWithin(parent: string, child: string): boolean {
    const inside = relative(parent, child);
    if (inside.length === 0) return true;
    if (inside === ".." || inside.startsWith(".." + sep)) return false;
    return !isAbsolute(inside);
  }

  private freeName(directory: string, name: string): string {
    if (!existsSync(join(directory, name))) return name;
    const extension = extname(name);
    const base = extension.length === 0 ? name : name.slice(0, -extension.length);
    for (let count = 2; ; count += 1) {
      const candidate = base + " (" + String(count) + ")" + extension;
      if (!existsSync(join(directory, candidate))) return candidate;
    }
  }

  private crossDevice(error: unknown): boolean {
    return typeof error === "object" && error !== null && (error as NodeJS.ErrnoException).code === "EXDEV";
  }

  private checkName(name: string): string {
    if (name.length === 0 || name === "." || name === ".." || name.includes("/") || name.includes("\u0000")) throw new Error("invalid name");
    return name;
  }

  private segments(path: string): string[] {
    if (path.includes("\u0000")) throw invalid();
    if (path.startsWith("/")) throw new Error("absolute paths are not allowed");
    if (path.length === 0) return [];
    const parts = path.split("/");
    for (const part of parts) {
      if (part.length === 0 || part === "." || part === "..") throw invalid();
    }
    return parts;
  }

  private locate(path: string): string {
    const parts = this.segments(path);
    const absolute = parts.length === 0 ? this.home : join(this.home, parts.join("/"));
    let real;
    if (existsSync(absolute)) {
      real = realpathSync(absolute);
    } else {
      const parent = dirname(absolute);
      if (!existsSync(parent)) throw new Error("no such folder");
      real = join(realpathSync(parent), basename(absolute));
    }
    if (!this.contains(real)) throw new Error("outside the home");
    return absolute;
  }

  private contains(real: string): boolean {
    const inside = relative(this.home, real);
    if (inside.length === 0) return true;
    if (inside === ".." || inside.startsWith(".." + sep)) return false;
    return !isAbsolute(inside);
  }

  private typeOf(name: string): string {
    switch (extname(name).toLowerCase().slice(1)) {
      case "png":
        return "PNG image";
      case "jpg":
      case "jpeg":
        return "JPEG image";
      case "gif":
        return "GIF image";
      case "webp":
        return "WebP image";
      case "svg":
        return "SVG image";
      case "pdf":
        return "PDF document";
      case "zip":
        return "ZIP archive";
      case "tar":
      case "tgz":
        return "Tar archive";
      case "gz":
      case "xz":
      case "zst":
        return "Archive";
      case "iso":
      case "img":
      case "qcow2":
      case "raw":
        return "Disk image";
      case "mp3":
        return "MP3 audio";
      case "flac":
        return "FLAC audio";
      case "ogg":
        return "Ogg audio";
      case "opus":
        return "Opus audio";
      case "wav":
        return "WAV audio";
      case "m4a":
        return "M4A audio";
      case "mp4":
        return "MP4 video";
      case "webm":
        return "WebM video";
      case "mkv":
        return "MKV video";
      case "txt":
        return "Text";
      case "md":
        return "Markdown";
      case "json":
        return "JSON";
      case "html":
      case "htm":
        return "HTML document";
      default:
        return "File";
    }
  }
}

export const filesService = (files: Files): Service =>
  defineService({
    name: "files",
    methods: [
      method("places", [], () => files.places()),
      method("listDir", ["string"], (args) => files.listDir(args.str(0))),
      method("makeDir", ["string"], (args) => files.makeDir(args.str(0))),
      method("rename", ["string", "string"], (args) => files.rename(args.str(0), args.str(1))),
      method("remove", ["string"], (args) => files.remove(args.str(0))),
      method("move", ["strings", "string"], (args) => files.move(args.strings(0), args.str(1))),
      method("copy", ["strings", "string"], (args) => files.copy(args.strings(0), args.str(1))),
      method("storage", [], () => files.storage()),
      method("saveGame", ["string", "string"], (args) => files.saveGame(args.str(0), args.str(1))),
      method("loadGame", ["string"], (args) => files.loadGame(args.str(0))),
      method("saveProgress", ["string", "string"], (args) => files.saveProgress(args.str(0), args.str(1))),
      method("loadProgress", ["string"], (args) => files.loadProgress(args.str(0))),
    ],
    events: [],
  });
