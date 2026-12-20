/**
 * @file The system's time zone as carlOS knows it: the name /etc/localtime points to, the mobile
 * network's country from its MCC and the network's own offset, the zones of that country from the
 * zone database, and carlos-root's answer to a change. Every outside reach (the files, the modem
 * commands) is a field, so tests run it against fakes.
 */
import { existsSync, mkdirSync, readFileSync, readlinkSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { TimeZoneEntry, TimeZoneState } from "../contract.ts";
import { recordOf } from "../host/check.ts";
import { readJson } from "../host/json-file.ts";
import { run as hostRun, type Runner } from "../host/run.ts";
import { asyncMethod, defineService, method, type Service } from "../host/service.ts";

/** The zone name the backend and carlos-root both accept. */
export const ZONE_NAME = /^[A-Za-z0-9_+-]+(\/[A-Za-z0-9_+-]+){0,2}$/;

/** The mobile country codes of ITU E.212, each to the ISO 3166 alpha-2 country it names. */
export const MCC_COUNTRY: Readonly<Record<string, string>> = {
  "202": "GR",
  "204": "NL",
  "206": "BE",
  "208": "FR",
  "212": "MC",
  "213": "AD",
  "214": "ES",
  "216": "HU",
  "218": "BA",
  "219": "HR",
  "220": "RS",
  "221": "XK",
  "222": "IT",
  "226": "RO",
  "228": "CH",
  "230": "CZ",
  "231": "SK",
  "232": "AT",
  "234": "GB",
  "235": "GB",
  "238": "DK",
  "240": "SE",
  "242": "NO",
  "244": "FI",
  "246": "LT",
  "247": "LV",
  "248": "EE",
  "250": "RU",
  "255": "UA",
  "257": "BY",
  "259": "MD",
  "260": "PL",
  "262": "DE",
  "266": "GI",
  "268": "PT",
  "270": "LU",
  "272": "IE",
  "274": "IS",
  "276": "AL",
  "278": "MT",
  "280": "CY",
  "282": "GE",
  "283": "AM",
  "284": "BG",
  "286": "TR",
  "288": "FO",
  "290": "GL",
  "292": "SM",
  "293": "SI",
  "294": "MK",
  "295": "LI",
  "297": "ME",
  "302": "CA",
  "308": "PM",
  "310": "US",
  "311": "US",
  "312": "US",
  "313": "US",
  "314": "US",
  "315": "US",
  "316": "US",
  "330": "PR",
  "332": "VI",
  "334": "MX",
  "338": "JM",
  "340": "GP",
  "342": "BB",
  "344": "AG",
  "346": "KY",
  "348": "VG",
  "350": "BM",
  "352": "GD",
  "354": "MS",
  "356": "KN",
  "358": "LC",
  "360": "VC",
  "362": "CW",
  "363": "AW",
  "364": "BS",
  "365": "AI",
  "366": "DM",
  "368": "CU",
  "370": "DO",
  "372": "HT",
  "374": "TT",
  "376": "TC",
  "400": "AZ",
  "401": "KZ",
  "402": "BT",
  "404": "IN",
  "405": "IN",
  "410": "PK",
  "412": "AF",
  "413": "LK",
  "414": "MM",
  "415": "LB",
  "416": "JO",
  "417": "SY",
  "418": "IQ",
  "419": "KW",
  "420": "SA",
  "421": "YE",
  "422": "OM",
  "423": "PS",
  "424": "AE",
  "425": "IL",
  "426": "BH",
  "427": "QA",
  "428": "MN",
  "429": "NP",
  "430": "AE",
  "431": "AE",
  "432": "IR",
  "434": "UZ",
  "436": "TJ",
  "437": "KG",
  "438": "TM",
  "440": "JP",
  "441": "JP",
  "450": "KR",
  "452": "VN",
  "454": "HK",
  "455": "MO",
  "456": "KH",
  "457": "LA",
  "460": "CN",
  "461": "CN",
  "466": "TW",
  "467": "KP",
  "470": "BD",
  "472": "MV",
  "502": "MY",
  "505": "AU",
  "510": "ID",
  "514": "TL",
  "515": "PH",
  "520": "TH",
  "525": "SG",
  "528": "BN",
  "530": "NZ",
  "536": "NR",
  "537": "PG",
  "539": "TO",
  "540": "SB",
  "541": "VU",
  "542": "FJ",
  "543": "WF",
  "544": "AS",
  "545": "KI",
  "546": "NC",
  "547": "PF",
  "548": "CK",
  "549": "WS",
  "550": "FM",
  "551": "MH",
  "552": "PW",
  "553": "TV",
  "555": "NU",
  "602": "EG",
  "603": "DZ",
  "604": "MA",
  "605": "TN",
  "606": "LY",
  "607": "GM",
  "608": "SN",
  "609": "MR",
  "610": "ML",
  "611": "GN",
  "612": "CI",
  "613": "BF",
  "614": "NE",
  "615": "TG",
  "616": "BJ",
  "617": "MU",
  "618": "LR",
  "619": "SL",
  "620": "GH",
  "621": "NG",
  "622": "TD",
  "623": "CF",
  "624": "CM",
  "625": "CV",
  "626": "ST",
  "627": "GQ",
  "628": "GA",
  "629": "CG",
  "630": "CD",
  "631": "AO",
  "632": "GW",
  "633": "SC",
  "634": "SD",
  "635": "RW",
  "636": "ET",
  "637": "SO",
  "638": "DJ",
  "639": "KE",
  "640": "TZ",
  "641": "UG",
  "642": "BI",
  "643": "MZ",
  "645": "ZM",
  "646": "MG",
  "647": "RE",
  "648": "ZW",
  "649": "NA",
  "650": "MW",
  "651": "LS",
  "652": "BW",
  "653": "SZ",
  "654": "KM",
  "655": "ZA",
  "657": "ER",
  "659": "SS",
  "702": "BZ",
  "704": "GT",
  "706": "SV",
  "708": "HN",
  "710": "NI",
  "712": "CR",
  "714": "PA",
  "716": "PE",
  "722": "AR",
  "724": "BR",
  "730": "CL",
  "732": "CO",
  "734": "VE",
  "736": "BO",
  "738": "GY",
  "740": "EC",
  "742": "GF",
  "744": "PY",
  "746": "SR",
  "748": "UY",
  "750": "FK",
};

/** The country an MCC names, "" when it names no country (test, international or unknown). */
export const countryFromMcc = (mcc: string): string => MCC_COUNTRY[mcc] ?? "";

/** The operator id's first three digits are its MCC ("72405" -> "724"); "" unless it is digits. */
export const mccFromOperator = (operator: string): string => {
  if (!/^[0-9]{3,}$/.test(operator)) return "";
  return operator.slice(0, 3);
};

/** The country of an operator id (`mmcli`'s "operator-id", e.g. "72405"), "" when unknown. */
export const countryFromOperator = (operator: string): string => countryFromMcc(mccFromOperator(operator));

const textOf = (value: unknown): string => (typeof value === "string" ? value : "");

const readText = (path: string): string => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
};

/**
 * The zone name /etc/localtime's target names, stripping the zoneinfo prefix, else /etc/timezone's
 * content. A target outside the prefix is not a name (the timezone file speaks then).
 */
export const readZoneName = (target: string, timezone: string, prefix = "/usr/share/zoneinfo/"): string => {
  if (target.startsWith(prefix)) {
    const name = target.slice(prefix.length);
    if (name.length > 0 && !name.startsWith("/")) return name;
  }
  return timezone.trim();
};

/** One line of zone1970.tab (or zone.tab): codes, coordinates, zone, a comment. */
export const parseZoneTab = (raw: string): TimeZoneEntry[] => {
  const entries: TimeZoneEntry[] = [];
  for (const rawLine of raw.split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith("#")) continue;
    const fields = line.split("\t");
    if (fields.length < 3) continue;
    const codes = (fields[0] ?? "").trim();
    const zone = (fields[2] ?? "").trim();
    if (codes.length === 0 || zone.length === 0) continue;
    const countries = codes.split(",").map((code) => code.trim()).filter((code) => code.length > 0);
    if (countries.length === 0) continue;
    entries.push({ zone, countries });
  }
  return entries;
};

/** Every zone in the database with its countries, plus UTC, sorted by name. */
export const entriesToZones = (entries: TimeZoneEntry[]): TimeZoneEntry[] => {
  const merged = new Map<string, string[]>();
  for (const entry of entries) {
    const countries = merged.get(entry.zone) ?? [];
    for (const country of entry.countries) if (!countries.includes(country)) countries.push(country);
    merged.set(entry.zone, countries);
  }
  const zones: TimeZoneEntry[] = [...merged.entries()].map(([zone, countries]) => ({ zone, countries }));
  if (!merged.has("UTC")) zones.push({ zone: "UTC", countries: [] });
  zones.sort((a, b) => (a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : 0));
  return zones;
};

/** The zones listed for one country, in the database's own order. */
export const countryZonesOf = (entries: TimeZoneEntry[], country: string): string[] => {
  if (country.length === 0) return [];
  const zones: string[] = [];
  for (const entry of entries) if (entry.countries.includes(country) && !zones.includes(entry.zone)) zones.push(entry.zone);
  return zones;
};

const OFFSET = /([+-])(\d{2}):?(\d{2})/;

const offsetIn = (text: string): number | null => {
  const match = OFFSET.exec(text);
  if (match === null) return null;
  const hours = Number(match[2] ?? "");
  const minutes = Number(match[3] ?? "");
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours > 23 || minutes > 59) return null;
  const total = hours * 60 + minutes;
  return match[1] === "-" ? -total : total;
};

/**
 * The offset the modem's `--time` output carries, in minutes, or null when it names none. The
 * `time:` line's own offset is preferred; the `timezone:` line is the fallback.
 */
export const parseNetworkOffset = (raw: string): number | null => {
  const time = /time\s*:\s*([^\n]+)/i.exec(raw);
  if (time !== null) {
    const value = offsetIn(time[1] ?? "");
    if (value !== null) return value;
  }
  const zone = /timezone\s*:\s*([^\n]+)/i.exec(raw);
  return zone === null ? null : offsetIn(zone[1] ?? "");
};

/** The operator id in `mmcli -J`'s document, "" when there is none. */
export const operatorIdOf = (raw: string): string => {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return "";
  }
  const document = recordOf(parsed);
  const modem = document === null ? null : recordOf(document["modem"]);
  const gpp = modem === null ? null : recordOf(modem["3gpp"]);
  if (gpp === null) return "";
  return textOf(gpp["operator-id"]) || textOf(gpp["operator-code"]);
};

export interface TimeZoneOptions {
  /** /usr/share/zoneinfo. */
  zoneInfo?: string;
  /** /etc/localtime, a symlink into zoneInfo. */
  localtime?: string;
  /** /etc/timezone, the name beside the link. */
  timezoneFile?: string;
  /** /usr/share/zoneinfo/zone1970.tab. */
  zoneTab?: string;
  /** /usr/share/zoneinfo/zone.tab, read when zone1970.tab is missing. */
  zoneTabFallback?: string;
  /** Where carlos-root's requests are left. */
  requestsDir?: string;
  /** What carlos-root last answered about a time zone. */
  answerFile?: string;
  /** The modem's commands; a missing mmcli is no network, not a failure. */
  run?: Runner;
}

const defaultRun: Runner = (command, args, options) =>
  hostRun(command, args, { timeoutMs: options?.timeoutMs ?? 2000, stdin: options?.stdin, env: options?.env, cwd: options?.cwd });

const answerState = (value: unknown): TimeZoneState["state"] => (value === "error" ? "error" : "idle");

export class TimeZones {
  zoneInfo: string;
  localtime: string;
  timezoneFile: string;
  zoneTab: string;
  zoneTabFallback: string;
  requestsDir: string;
  answerFile: string;
  run: Runner;
  zoneRead: ((zone: string) => void) | null = null;

  constructor(options: TimeZoneOptions = {}) {
    this.zoneInfo = options.zoneInfo ?? "/usr/share/zoneinfo";
    this.localtime = options.localtime ?? "/etc/localtime";
    this.timezoneFile = options.timezoneFile ?? "/etc/timezone";
    this.zoneTab = options.zoneTab ?? join(this.zoneInfo, "zone1970.tab");
    this.zoneTabFallback = options.zoneTabFallback ?? join(this.zoneInfo, "zone.tab");
    this.requestsDir = options.requestsDir ?? "/run/carlos-root/requests";
    this.answerFile = options.answerFile ?? "/run/carlos-root/timezone.json";
    this.run = options.run ?? defaultRun;
  }

  /** The zone /etc/localtime names, else /etc/timezone's, else "". */
  currentZone(): string {
    let target = "";
    try {
      target = readlinkSync(this.localtime);
    } catch {
      target = "";
    }
    return readZoneName(target, readText(this.timezoneFile), this.zoneInfo.replace(/\/+$/, "") + "/");
  }

  /** The database's lines: zone1970.tab, or zone.tab when the newer table is absent. */
  files(): TimeZoneEntry[] {
    const path = existsSync(this.zoneTab) ? this.zoneTab : existsSync(this.zoneTabFallback) ? this.zoneTabFallback : "";
    return path.length === 0 ? [] : parseZoneTab(readText(path));
  }

  /** Every zone the database knows with its countries, plus UTC, sorted by zone. */
  timeZones(): TimeZoneEntry[] {
    return entriesToZones(this.files());
  }

  /** The zones of one country, in the database's order. */
  countryZones(country: string): string[] {
    return countryZonesOf(this.files(), country);
  }

  private async operatorId(): Promise<string> {
    const result = await this.run("mmcli", ["-m", "any", "-J"], { timeoutMs: 2000 });
    if (result.code !== 0) return "";
    return operatorIdOf(result.stdout);
  }

  private async networkOffset(): Promise<number | null> {
    const result = await this.run("mmcli", ["-m", "any", "--time"], { timeoutMs: 2000 });
    if (result.code !== 0) return null;
    return parseNetworkOffset(result.stdout);
  }

  private answer(): { state: TimeZoneState["state"]; message: string } {
    const record = recordOf(readJson(this.answerFile));
    if (record === null) return { state: "idle", message: "" };
    return { state: answerState(record["state"]), message: textOf(record["message"]) };
  }

  async timeZone(): Promise<TimeZoneState> {
    const [operator, offset] = await Promise.all([this.operatorId(), this.networkOffset()]);
    const country = countryFromOperator(operator);
    const answer = this.answer();
    const zone = this.currentZone();
    this.zoneRead?.(zone);
    return {
      zone,
      networkCountry: country,
      networkOffset: offset,
      countryZones: this.countryZones(country),
      state: answer.state,
      message: answer.message,
    };
  }

  /** Ask carlos-root for a zone: the request is a new file beside the directory, renamed in. */
  async setTimeZone(zone: string): Promise<TimeZoneState> {
    if (!ZONE_NAME.test(zone)) throw new Error("time zone must be a name under /usr/share/zoneinfo");
    mkdirSync(this.requestsDir, { recursive: true });
    const temporary = join(this.requestsDir, ".timezone.tmp");
    // One line, ended: the helper reads it with the shell's read, which drops an unended last line.
    writeFileSync(temporary, zone + "\n", { mode: 0o644 });
    renameSync(temporary, join(this.requestsDir, "timezone"));
    const state = await this.timeZone();
    state.state = "setting";
    state.message = "";
    return state;
  }
}

export const timeZoneService = (timeZones: TimeZones): Service =>
  defineService({
    name: "timeZone",
    methods: [
      asyncMethod("timeZone", [], () => timeZones.timeZone()),
      method("timeZones", [], () => timeZones.timeZones()),
      asyncMethod("setTimeZone", ["string"], (args) => timeZones.setTimeZone(args.str(0))),
    ],
    events: [],
  });
