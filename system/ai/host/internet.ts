/**
 * @file The internet path's host side: reads the owner's `internet.json` (`{ zone, port }`, adding a
 * random `name` once when missing) and `cloudflare-token` (mode 0600, read only, never logged or returned), and keeps the zone's
 * DNS-only A record for `name` pointed at the home's public IPv4 through Cloudflare's API v4.
 * The IPv4 comes from the first of two HTTPS echo services that answers with one. Each change or
 * failure logs one line, never the token.
 */
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomInt } from "node:crypto";
import { join } from "node:path";

/** The owner's internet config. */
export interface InternetConfig {
  /** The full DNS name the phone dials, e.g. `k7q2xh9m.trycarlos.dev`. */
  name: string;
  /** The external port the router forwards to this computer. */
  port: number;
  /** The Cloudflare zone the name belongs to. */
  zone: string;
}

/** What the updater needs; all I/O is injected so it can be tested without the network. */
export interface InternetUpdaterOptions {
  config: InternetConfig;
  token: string;
  /** Defaults to the global fetch. */
  fetch?: typeof fetch;
  /** Defaults to two public HTTPS IPv4 echo services. */
  echoUrls?: string[];
  /** Where one line per change or failure goes (never the token). */
  log?: (line: string) => void;
  /** How often the record is checked (default five minutes). */
  intervalMs?: number;
}

/** A running updater: call `check` for one pass and `stop` to clear the timer. */
export interface InternetUpdater {
  check(): Promise<void>;
  stop(): void;
}

const DEFAULT_ECHOES = ["https://api.ipify.org", "https://icanhazip.com"];
const DEFAULT_INTERVAL_MS = 5 * 60 * 1000;
const RECORD_TTL = 120;
const CLOUDFLARE = "https://api.cloudflare.com/client/v4";

/** Whether `text` is a dotted-quad IPv4 address. */
export const isIPv4 = (text: string): boolean => {
  const octets = text.trim().split(".");
  if (octets.length !== 4) return false;
  for (const octet of octets) {
    if (!/^\d{1,3}$/.test(octet)) return false;
    if (Number(octet) > 255) return false;
  }
  return true;
};

/** The phone's internet address for a config: `http://<name>:<port>`. */
export const internetAddress = (config: InternetConfig): string => "http://" + config.name + ":" + String(config.port);

const NAME_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
const NAME_LENGTH = 8;

/** A fresh random DNS name under `zone`: eight lowercase letters and digits from the cryptographic source. */
export const randomInternetName = (zone: string): string => {
  let label = "";
  for (let i = 0; i < NAME_LENGTH; i += 1) label += NAME_ALPHABET[randomInt(NAME_ALPHABET.length)];
  return label + "." + zone;
};

/**
 * Read `internet.json` from the config directory, or null when the owner has not set one up. A
 * configured `name` is kept as it is; when it is missing, one is generated once and written back
 * (mode 0600) before it is returned.
 */
export const readInternetConfig = (configDir: string): InternetConfig | null => {
  const path = join(configDir, "internet.json");
  if (!existsSync(path)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  const rawName = record["name"];
  const port = record["port"];
  const rawZone = record["zone"];
  if (typeof port !== "number" || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  if (typeof rawZone !== "string" || rawZone.trim().length === 0) return null;
  const zone = rawZone.trim();
  if (rawName !== undefined && rawName !== null && typeof rawName !== "string") return null;
  const configured = typeof rawName === "string" ? rawName.trim() : "";
  if (configured.length > 0) return { name: configured, port, zone };
  const name = randomInternetName(zone);
  const updated = { ...record, zone, port, name };
  writeFileSync(path, JSON.stringify(updated, null, 2) + "\n", { mode: 0o600 });
  chmodSync(path, 0o600);
  return { name, port, zone };
};

/** Read `cloudflare-token` (0600) from the config directory, or null when missing or empty. */
export const readCloudflareToken = (configDir: string): string | null => {
  const path = join(configDir, "cloudflare-token");
  if (!existsSync(path)) return null;
  try {
    chmodSync(path, 0o600);
  } catch {
    // A read-only file is fine; only reading is required.
  }
  const token = readFileSync(path, "utf8").trim();
  return token.length > 0 ? token : null;
};

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** One Cloudflare API answer: success, result and a message that never carries the token. */
interface ApiAnswer {
  ok: boolean;
  status: number;
  result: unknown;
  message: string;
}

const cloudflare = async (
  fetchImpl: typeof fetch,
  token: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<ApiAnswer> => {
  const response = await fetchImpl(CLOUDFLARE + path, {
    method,
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  let parsed: Record<string, unknown> = {};
  try {
    parsed = recordOf(await response.json());
  } catch {
    parsed = {};
  }
  const errors = listOf(parsed["errors"])
    .map((entry) => {
      const error = recordOf(entry);
      return typeof error["message"] === "string" ? error["message"] : "";
    })
    .filter((message) => message.length > 0)
    .join("; ");
  return {
    ok: response.ok && parsed["success"] === true,
    status: response.status,
    result: parsed["result"],
    message: errors.length > 0 ? errors : "Cloudflare answered " + String(response.status),
  };
};

/** The first echo URL that answers with a valid IPv4 address, or "" when none does. */
const publicIPv4 = async (
  fetchImpl: typeof fetch,
  echoUrls: string[],
  log: (line: string) => void,
): Promise<string> => {
  let failure = "";
  for (const url of echoUrls) {
    try {
      const response = await fetchImpl(url, { headers: { accept: "text/plain" } });
      const text = (await response.text()).trim();
      if (response.ok && isIPv4(text)) return text;
      failure = "the echo " + new URL(url).hostname + " answered " + String(response.status);
    } catch (error) {
      failure = "the echo " + (() => { try { return new URL(url).hostname; } catch { return "service"; } })() + " failed: " + (error instanceof Error ? error.message : String(error));
    }
  }
  log("internet: could not read the public IPv4: " + (failure.length > 0 ? failure : "no echo answered"));
  return "";
};

/** Check and update the zone's DNS-only A record once. Never throws and never logs the token. */
export const updateDnsRecord = async (options: InternetUpdaterOptions): Promise<void> => {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const log = options.log ?? ((line: string): void => { process.stdout.write(line + "\n"); });
  const { config, token } = options;
  const ip = await publicIPv4(fetchImpl, options.echoUrls ?? DEFAULT_ECHOES, log);
  if (ip.length === 0) return;
  try {
    const zones = await cloudflare(fetchImpl, token, "GET", "/zones?name=" + encodeURIComponent(config.zone));
    const zone = listOf(zones.result).map(recordOf).find((entry) => entry["name"] === config.zone);
    if (!zones.ok || typeof zone?.["id"] !== "string") {
      log("internet: could not find zone " + config.zone + ": " + zones.message);
      return;
    }
    const zoneId = zone["id"];
    const query = "/zones/" + encodeURIComponent(zoneId) + "/dns_records?type=A&name=" + encodeURIComponent(config.name);
    const listed = await cloudflare(fetchImpl, token, "GET", query);
    if (!listed.ok) {
      log("internet: could not read the A record for " + config.name + ": " + listed.message);
      return;
    }
    const record = listOf(listed.result)
      .map(recordOf)
      .find((entry) => entry["type"] === "A" && entry["name"] === config.name);
    const fields = { type: "A", name: config.name, content: ip, ttl: RECORD_TTL, proxied: false };
    if (record !== undefined && typeof record["id"] === "string") {
      if (record["content"] === ip && record["proxied"] === false) return;
      const updated = await cloudflare(fetchImpl, token, "PUT", "/zones/" + encodeURIComponent(zoneId) + "/dns_records/" + encodeURIComponent(record["id"]), fields);
      if (!updated.ok) {
        log("internet: could not update " + config.name + " to " + ip + ": " + updated.message);
        return;
      }
      log("internet: " + config.name + " A " + ip + " updated (DNS only)");
      return;
    }
    const created = await cloudflare(fetchImpl, token, "POST", "/zones/" + encodeURIComponent(zoneId) + "/dns_records", fields);
    if (!created.ok) {
      log("internet: could not create " + config.name + " A " + ip + ": " + created.message);
      return;
    }
    log("internet: " + config.name + " A " + ip + " created (DNS only)");
  } catch (error) {
    log("internet: the DNS update failed: " + (error instanceof Error ? error.message : String(error)));
  }
};

/** Start the updater: one check now and one every five minutes (overridable for tests). */
export const startInternetUpdater = (options: InternetUpdaterOptions): InternetUpdater => {
  let running = false;
  const check = async (): Promise<void> => {
    if (running) return;
    running = true;
    try {
      await updateDnsRecord(options);
    } finally {
      running = false;
    }
  };
  void check();
  const timer = setInterval(() => void check(), options.intervalMs ?? DEFAULT_INTERVAL_MS);
  timer.unref();
  return {
    check,
    stop(): void {
      clearInterval(timer);
    },
  };
};
