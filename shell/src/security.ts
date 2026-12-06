/**
 * @file Settings' Security page: whether the phone's storage is encrypted. On postmarketOS/Alpine
 * the answer comes from the running system: pmbootstrap's full-disk encryption leaves the root
 * filesystem on /dev/mapper/root, with a line for it in /etc/crypttab. There is no root runner on
 * these images, so nothing here changes encryption; the old NixOS controls are gone.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { SecurityState } from "../contract.ts";
import { recordOf } from "../host/check.ts";
import { readJson } from "../host/json-file.ts";
import { defineService, method, type Service } from "../host/service.ts";

export interface SecurityOptions {
  /** Where root-run requests are left (kiosk's, 0700). */
  requestsDir?: string;
  /** What the runner last reported. */
  stateFile?: string;
  /** A new recovery key, until it is taken. */
  recoveryFile?: string;
  /** The opened root mapping, when the storage is encrypted. */
  mapperPath?: string;
  /** The crypttab naming that mapping. */
  crypttabFile?: string;
}

/** A PIN is 4 to 32 digits; "" means none (the TPM alone). */
export const validPin = (pin: string): boolean => pin === "" || /^[0-9]{4,32}$/.test(pin);

const unlockOf = (value: unknown): SecurityState["unlock"] =>
  value === "tpm" || value === "tpm+pin" ? value : "none";

const stateOf = (value: unknown): SecurityState["state"] =>
  value === "working" || value === "error" ? value : "idle";

/** A crypttab line that names the root mapping, commented lines aside. */
const crypttabHasRoot = (path: string): boolean => {
  try {
    return readFileSync(path, "utf8")
      .split("\n")
      .some((line) => {
        const text = line.trim();
        return text.length > 0 && !text.startsWith("#") && text.split(/\s+/)[0] === "root";
      });
  } catch {
    return false;
  }
};

export class Security {
  requestsDir: string;
  stateFile: string;
  recoveryFile: string;
  mapperPath: string;
  crypttabFile: string;

  constructor(options: SecurityOptions = {}) {
    this.requestsDir = options.requestsDir ?? "/var/lib/carlos/requests";
    this.stateFile = options.stateFile ?? "/run/carlos/security.json";
    this.recoveryFile = options.recoveryFile ?? "/run/carlos/recovery-key";
    this.mapperPath = options.mapperPath ?? "/dev/mapper/root";
    this.crypttabFile = options.crypttabFile ?? "/etc/crypttab";
  }

  /** Whether this system mounted its root from a LUKS mapping. */
  encrypted(): boolean {
    return existsSync(this.mapperPath) || crypttabHasRoot(this.crypttabFile);
  }

  /**
   * What the system says, with the runner's progress when one is still around (the dropped NixOS
   * images): encryption itself is always read from the machine, never from that file.
   */
  status(): SecurityState {
    const record = recordOf(readJson(this.stateFile));
    const encrypted = this.encrypted();
    return {
      encrypted,
      unlock: encrypted && record !== null ? unlockOf(record["unlock"]) : "none",
      recoveryKey: encrypted && record !== null && record["recoveryKey"] === true,
      state: record !== null ? stateOf(record["state"]) : "idle",
      message: record !== null && typeof record["message"] === "string" ? record["message"] : "",
    };
  }

  /** A PIN to type at boot ("" for none), replacing `current` ("" when there is none). */
  setPin(pin: string, current: string): SecurityState {
    if (!validPin(pin)) throw new Error("a PIN is 4 to 32 digits");
    this.request("set-pin", JSON.stringify({ pin, current }));
    return { ...this.status(), state: "working", message: "" };
  }

  /** A new recovery key, the old one wiped; take it with takeRecoveryKey once idle. */
  createRecoveryKey(current: string): SecurityState {
    this.request("recovery-key", JSON.stringify({ current }));
    return { ...this.status(), state: "working", message: "" };
  }

  /** The new recovery key, once: "" when there is none (or it was already taken). */
  takeRecoveryKey(): string {
    let key = "";
    try {
      key = readFileSync(this.recoveryFile, "utf8").trim();
    } catch {
      return "";
    }
    try {
      unlinkSync(this.recoveryFile);
    } catch {
      // The runner left it for kiosk; if it cannot go, the next key replaces it.
    }
    return key;
  }

  /** Erase everything on the data partition and restart with a new one. */
  powerwash(): boolean {
    this.request("powerwash", "");
    return true;
  }

  /** Ask the runner for a fresh report. */
  refresh(): SecurityState {
    this.request("security", "");
    return this.status();
  }

  /**
   * The runner fires on any file in the requests folder, so a request is written beside it and
   * renamed in: it never sees one half written. 0600: a PIN may be in it.
   */
  private request(action: string, content: string): void {
    mkdirSync(this.requestsDir, { recursive: true });
    const temporary = join(dirname(this.requestsDir), ".request-" + action);
    writeFileSync(temporary, content, { mode: 0o600 });
    renameSync(temporary, join(this.requestsDir, action));
  }
}

export const securityService = (security: Security): Service =>
  defineService({
    name: "security",
    methods: [
      method("security", [], () => security.status()),
      method("setPin", ["string", "string"], (args) => security.setPin(args.str(0), args.str(1))),
      method("createRecoveryKey", ["string"], (args) => security.createRecoveryKey(args.str(0))),
      method("takeRecoveryKey", [], () => security.takeRecoveryKey()),
      method("powerwash", [], () => security.powerwash()),
    ],
    events: [],
  });
