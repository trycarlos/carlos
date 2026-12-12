/**
 * @file carlOS's own password store: saved logins for sites, kept on the phone only in
 * `passwords.json` under the backend's state folder, mode 0600. The page asks for one login's
 * password at a time; the file, its contents and a username paired with a password never reach a
 * log, a report or an error message. Read lazily on first use; a file that cannot be parsed is
 * never overwritten.
 */
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { LoginOffer, SavedLogin } from "../contract.ts";
import { recordOf } from "../host/check.ts";
import { readJson, writeJson } from "../host/json-file.ts";
import { defineService, method, type Service } from "../host/service.ts";

/** The message every write answers while the file is damaged; nothing of its contents is in it. */
export const DAMAGED = "the password file is damaged";

/** A stored login, with the password the page never sees. */
interface StoredLogin {
  id: string;
  origin: string;
  username: string;
  password: string;
  created: number;
  used: number;
}

/** A secret kept under an id of carlOS's own (a CardDAV account's password), never offered to a site. */
interface StoredSecret {
  id: string;
  secret: string;
}

interface StoredFile {
  version: 1;
  logins: StoredLogin[];
  never: string[];
  secrets: StoredSecret[];
}

/** The scheme and host an origin may have: https anywhere, http only on this machine. */
const ORIGIN = /^(https:\/\/[a-z0-9._-]+|http:\/\/(?:localhost|127\.0\.0\.1))(?::([0-9]{1,5}))?$/;

/** Whether `origin` is a site's origin: scheme, host and port, no path and no trailing slash. */
export const validOrigin = (origin: string): boolean => {
  if (typeof origin !== "string" || origin.includes("\0")) return false;
  const match = ORIGIN.exec(origin.toLowerCase());
  if (match === null) return false;
  const port = match[2];
  if (port === undefined) return true;
  const value = Number(port);
  return value >= 1 && value <= 65535;
};

/** A canonical origin, lowercased, or an error the page can show. */
const originOf = (origin: string): string => {
  if (!validOrigin(origin)) throw new Error("origin must be https://host or http://localhost, with a port");
  return origin.toLowerCase();
};

const usernameOf = (username: string): string => {
  if (typeof username !== "string" || username.length > 256) throw new Error("username must be at most 256 characters");
  if (username.includes("\0")) throw new Error("username must not contain NUL");
  return username;
};

const passwordOf = (password: string): string => {
  if (typeof password !== "string" || password.length < 1 || password.length > 512) throw new Error("password must be 1 to 512 characters");
  if (password.includes("\0")) throw new Error("password must not contain NUL");
  return password;
};

const idOf = (id: string): string => {
  if (typeof id !== "string") throw new Error("id must be a string");
  return id;
};

/** A secret's id: 1 to 256 characters, with no NUL. */
const secretIdOf = (id: string): string => {
  if (typeof id !== "string" || id.length < 1 || id.length > 256) throw new Error("secret id must be 1 to 256 characters");
  if (id.includes("\0")) throw new Error("secret id must not contain NUL");
  return id;
};

const secretOf = (value: unknown): StoredSecret | null => {
  const record = recordOf(value);
  if (record === null) return null;
  const id = record["id"];
  const secret = record["secret"];
  if (typeof id !== "string" || typeof secret !== "string") return null;
  return { id, secret };
};

const loginOf = (value: unknown): StoredLogin | null => {
  const record = recordOf(value);
  if (record === null) return null;
  const id = record["id"];
  const origin = record["origin"];
  const username = record["username"];
  const password = record["password"];
  const created = record["created"];
  const used = record["used"];
  if (typeof id !== "string" || typeof origin !== "string" || typeof username !== "string" || typeof password !== "string") return null;
  if (typeof created !== "number" || !Number.isFinite(created) || typeof used !== "number" || !Number.isFinite(used)) return null;
  return { id, origin, username, password, created, used };
};

const savedOf = (login: StoredLogin): SavedLogin => ({
  id: login.id,
  origin: login.origin,
  username: login.username,
  created: login.created,
  used: login.used,
});

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

export interface PasswordsOptions {
  /** The state folder holding `passwords.json`. */
  dir?: string;
  /** The clock, for tests. */
  now?: () => number;
}

export class Passwords {
  dir: string;
  file: string;
  private now: () => number;
  private loaded = false;
  private damaged = false;
  private saved: StoredLogin[] = [];
  private never: string[] = [];
  private secrets: StoredSecret[] = [];

  constructor(options: PasswordsOptions = {}) {
    this.dir = options.dir ?? "/var/lib/carlos";
    this.file = join(this.dir, "passwords.json");
    this.now = options.now ?? ((): number => Date.now());
  }

  /** Read the file once; a missing one is empty, one that cannot be parsed is damaged. */
  private load(): void {
    if (this.loaded) return;
    this.loaded = true;
    if (!existsSync(this.file)) return;
    const record = recordOf(readJson(this.file));
    if (record === null || record["version"] !== 1) {
      this.damaged = true;
      return;
    }
    const rawLogins = record["logins"];
    const rawNever = record["never"];
    if (!Array.isArray(rawLogins) || !Array.isArray(rawNever)) {
      this.damaged = true;
      return;
    }
    const saved: StoredLogin[] = [];
    for (const value of rawLogins as unknown[]) {
      const login = loginOf(value);
      if (login === null) {
        this.damaged = true;
        return;
      }
      saved.push(login);
    }
    const never: string[] = [];
    for (const value of rawNever as unknown[]) {
      if (typeof value !== "string") {
        this.damaged = true;
        return;
      }
      never.push(value);
    }
    const rawSecrets = record["secrets"];
    const secrets: StoredSecret[] = [];
    if (rawSecrets !== undefined) {
      if (!Array.isArray(rawSecrets)) {
        this.damaged = true;
        return;
      }
      for (const value of rawSecrets as unknown[]) {
        const secret = secretOf(value);
        if (secret === null) {
          this.damaged = true;
          return;
        }
        secrets.push(secret);
      }
    }
    this.saved = saved;
    this.never = never;
    this.secrets = secrets;
  }

  /** Write the file whole through a temporary beside it, 0600; a damaged file is never replaced. */
  private persist(): void {
    if (this.damaged) throw new Error(DAMAGED);
    const document: StoredFile = { version: 1, logins: this.saved, never: this.never, secrets: this.secrets };
    writeJson(this.file, document, 0o600);
  }

  private find(id: string): StoredLogin | null {
    for (const login of this.saved) if (login.id === id) return login;
    return null;
  }

  /** A secret kept under carlOS's own id (a CardDAV account's password), or null when unknown. */
  secret(id: string): string | null {
    const wanted = secretIdOf(id);
    this.load();
    if (this.damaged) return null;
    for (const entry of this.secrets) if (entry.id === wanted) return entry.secret;
    return null;
  }

  /** Keep a secret under carlOS's own id, replacing one already there. */
  saveSecret(id: string, secret: string): void {
    const wanted = secretIdOf(id);
    const value = passwordOf(secret);
    this.load();
    if (this.damaged) throw new Error(DAMAGED);
    for (const entry of this.secrets) {
      if (entry.id !== wanted) continue;
      entry.secret = value;
      this.persist();
      return;
    }
    this.secrets.push({ id: wanted, secret: value });
    this.persist();
  }

  /** Remove a secret kept under carlOS's own id; false when the id is unknown. */
  removeSecret(id: string): boolean {
    const wanted = secretIdOf(id);
    this.load();
    if (this.damaged) throw new Error(DAMAGED);
    for (let index = 0; index < this.secrets.length; index += 1) {
      const entry = this.secrets[index];
      if (entry === undefined || entry.id !== wanted) continue;
      this.secrets.splice(index, 1);
      this.persist();
      return true;
    }
    return false;
  }

  /** The saved logins for `origin`, or every one when it is "", sorted by origin then username. */
  logins(origin: string): SavedLogin[] {
    this.load();
    if (this.damaged) return [];
    const wanted = typeof origin === "string" ? origin.toLowerCase() : "";
    const found: SavedLogin[] = [];
    for (const login of this.saved) if (wanted.length === 0 || login.origin === wanted) found.push(savedOf(login));
    found.sort((a, b) => compare(a.origin, b.origin) || compare(a.username, b.username));
    return found;
  }

  /** One login's password, null when the id is unknown; marks the login used now. */
  loginPassword(id: string): string | null {
    const wanted = idOf(id);
    this.load();
    if (this.damaged) return null;
    const login = this.find(wanted);
    if (login === null) return null;
    login.used = this.now();
    this.persist();
    return login.password;
  }

  /** Save a login; one with the same origin and username gets the new password and keeps its id. */
  saveLogin(origin: string, username: string, password: string): SavedLogin {
    const at = originOf(origin);
    const name = usernameOf(username);
    const secret = passwordOf(password);
    this.load();
    if (this.damaged) throw new Error(DAMAGED);
    for (const login of this.saved) {
      if (login.origin !== at || login.username !== name) continue;
      login.password = secret;
      this.persist();
      return savedOf(login);
    }
    const login: StoredLogin = {
      id: randomBytes(8).toString("hex"),
      origin: at,
      username: name,
      password: secret,
      created: this.now(),
      used: 0,
    };
    this.saved.push(login);
    this.persist();
    return savedOf(login);
  }

  /** What to ask about a login a site's form just sent. */
  offerLogin(origin: string, username: string, password: string): LoginOffer {
    const at = originOf(origin);
    const name = usernameOf(username);
    const secret = passwordOf(password);
    this.load();
    if (this.damaged) throw new Error(DAMAGED);
    if (this.never.includes(at)) return { ask: "none" };
    let existing: StoredLogin | null = null;
    for (const login of this.saved) if (login.origin === at && login.username === name) existing = login;
    if (existing !== null && existing.password === secret) return { ask: "none" };
    if (existing !== null) return { ask: "update", id: existing.id };
    if (name.length > 0) {
      for (const login of this.saved) {
        if (login.origin !== at || login.username.length !== 0 || login.password !== secret) continue;
        login.username = name;
        this.persist();
        return { ask: "none" };
      }
    }
    return { ask: "save" };
  }

  /** Remove a saved login; false when the id is unknown. */
  removeLogin(id: string): boolean {
    const wanted = idOf(id);
    this.load();
    if (this.damaged) throw new Error(DAMAGED);
    for (let index = 0; index < this.saved.length; index += 1) {
      const login = this.saved[index];
      if (login === undefined || login.id !== wanted) continue;
      this.saved.splice(index, 1);
      this.persist();
      return true;
    }
    return false;
  }

  /** The origins whose logins carlOS never offers to save. */
  neverSaveLogins(): string[] {
    this.load();
    if (this.damaged) return [];
    return [...this.never];
  }

  /** Add an origin to neverSaveLogins (`never` true) or take it back; answers the new list. */
  setNeverSaveLogin(origin: string, never: boolean): string[] {
    const at = originOf(origin);
    this.load();
    if (this.damaged) throw new Error(DAMAGED);
    const index = this.never.indexOf(at);
    if (never === true && index < 0) {
      this.never.push(at);
      this.persist();
    } else if (never !== true && index >= 0) {
      this.never.splice(index, 1);
      this.persist();
    }
    return [...this.never];
  }
}

export const passwordsService = (passwords: Passwords): Service =>
  defineService({
    name: "passwords",
    methods: [
      method("logins", ["string"], (args) => passwords.logins(args.str(0))),
      method("loginPassword", ["string"], (args) => passwords.loginPassword(args.str(0))),
      method("saveLogin", ["string", "string", "string"], (args) => passwords.saveLogin(args.str(0), args.str(1), args.str(2))),
      method("offerLogin", ["string", "string", "string"], (args) => passwords.offerLogin(args.str(0), args.str(1), args.str(2))),
      method("removeLogin", ["string"], (args) => passwords.removeLogin(args.str(0))),
      method("neverSaveLogins", [], () => passwords.neverSaveLogins()),
      method("setNeverSaveLogin", ["string", "boolean"], (args) => passwords.setNeverSaveLogin(args.str(0), args.bool(1))),
    ],
    events: [],
  });
