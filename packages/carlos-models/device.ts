/**
 * @file The device's state, which the backend owns and the page mirrors: each reading (the battery,
 * the modem, the network, the Wi-Fi radio, mobile data, airplane mode, the volume, the brightness
 * and the privacy choices) is a signal on the backend, `device.<name>` on the channel, kept with
 * its last error; and the device's actions, which change the device and answer once the reading
 * they touch holds the new state. In a tab the demo's worker owns the same readings.
 */

export interface Battery {
  present: boolean;
  /** Percent, 0 to 100. */
  level: number;
  /** "unknown" when the kernel can't tell (a phone without a charger driver). */
  charging: "yes" | "no" | "unknown";
}

export interface Modem {
  present: boolean;
  /** The signal quality, percent, 0 to 100. */
  signal: number;
  /** "5G", "4G", "3G", "2G", or "" when the modem reports none. */
  tech: string;
  /** The operator's display name (e.g. "Claro"); never its identifiers. */
  operator: string;
  /** Mobile data is up: the modem is connected, not merely registered. */
  data: boolean;
}

export interface NetworkInterface {
  name: string;
  kind: "wired" | "wireless" | "other";
  /** "routable" (online), "carrier", "no-carrier", "off", ... as networkd says, or the kernel's operstate. */
  state: string;
  mac: string;
  /** "10.0.2.15/24", "fe80::.../64" */
  addresses: string[];
  gateway: string;
  /** "DHCP" or "static" or "". */
  method: string;
}

export interface Network {
  interfaces: NetworkInterface[];
  dns: string[];
  online: boolean;
}

export interface Wifi {
  present: boolean;
  /** The radio is on. */
  on: boolean;
  /** The radio is on and associated with a network. */
  connected: boolean;
  /** The connected network's name, "" when not connected. */
  network: string;
}

export interface MobileCarrier {
  name: string;
  /** MCC and MNC, as "72405". */
  code: string;
}

export interface MobileApn {
  /** "auto": carlOS chooses from the SIM's home carrier; "manual": the person chose or typed it. */
  mode: "auto" | "manual";
  /** The APN, "" when none is set. */
  name: string;
  username: string;
  /** Whether a password is set; the password itself never leaves the backend. */
  hasPassword: boolean;
  /** "" leaves it to NetworkManager (both, falling back). */
  ipType: "" | "ipv4" | "ipv6" | "ipv4v6";
}

export interface MobileData {
  present: boolean;
  /** The modem's data connection is up. */
  on: boolean;
  /**
   * Why data is not up, when it cannot be: no SIM; the SIM waits for its PIN; no access point
   * known for the carrier (the person picks or types one); several carriers share the SIM's network
   * and none is known to be this one (the person picks); the modem is waiting before it tries again
   * after failed attempts; the connection failed otherwise. "" when it is up, or off by choice.
   */
  problem: "" | "no-sim" | "sim-locked" | "no-apn" | "choose-apn" | "throttled" | "failed";
  /** The SIM's home carrier, never the network it roams on: its name and MCC+MNC ("" for none). */
  carrier: MobileCarrier;
  /** The access point the connection uses. */
  apn: MobileApn;
}

export type MobileApnChoice =
  | { mode: "auto" }
  | { mode: "manual"; apn: string; username: string; password: string; ipType: "" | "ipv4" | "ipv6" | "ipv4v6" };

export interface Airplane {
  present: boolean;
  on: boolean;
}

export interface Volume {
  present: boolean;
  /** Percent, 0 to 100. */
  level: number;
  muted: boolean;
}

export interface Brightness {
  present: boolean;
  /** Percent, 0 to 100. */
  level: number;
}

export interface Form {
  chassis: "handset" | "tablet" | "laptop" | "desktop" | "convertible" | "unknown";
  virtual: boolean;
  /** A touchscreen is attached. */
  touch: boolean;
  /** A real keyboard is attached (not a phone's power or volume keys). */
  keyboard: boolean;
  /** A pointer or touchpad is attached. */
  pointer: boolean;
  /** What the machine is for the interface: a handset or tablet is a phone, anything else a desktop. */
  mode: "phone" | "desktop";
}

export interface Privacy {
  blocking: boolean;
  /** Hosts in the list (0 when none is installed: nothing is blocked). What sites may do is the
   * permission broker's (docs/permissions.md), not a reading. */
  hosts: number;
}

/** Each reading the backend owns, by name. */
export interface DeviceReadings {
  battery: Battery;
  modem: Modem;
  network: Network;
  wifi: Wifi;
  mobileData: MobileData;
  airplane: Airplane;
  volume: Volume;
  brightness: Brightness;
  privacy: Privacy;
  form: Form;
}

export type ReadingName = keyof DeviceReadings;

/** Every reading's name. */
export const READING_NAMES: ReadingName[] = ["battery", "modem", "network", "wifi", "mobileData", "airplane", "volume", "brightness", "privacy", "form"];

/** The readings the backend reads again on its own, every 30 seconds; the rest when asked and after a change. */
export const POLLED_READINGS: ReadingName[] = ["battery", "modem", "network", "form"];

/** A reading as the channel carries it: its last value (null until the first read) and the last read's error ("" when it went). */
export interface Reading<T> {
  value: T | null;
  error: string;
}

/** A reading's mirrored signal's name on the channel. */
export const readingSignal = (name: ReadingName): string => "device." + name;

/** The device's actions: each answers once the reading it changes holds the new state, or fails with the reason. */
export interface DeviceActions {
  /** Read these readings again (every reading when the list is empty). */
  "device.refresh": { payload: { readings: ReadingName[] }; result: null };
  "device.setBrightness": { payload: { level: number }; result: null };
  "device.setVolume": { payload: { level: number }; result: null };
  "device.setMuted": { payload: { muted: boolean }; result: null };
  "device.setWifi": { payload: { on: boolean }; result: null };
  "device.setMobileData": { payload: { on: boolean }; result: null };
  "device.setMobileApn": { payload: { choice: MobileApnChoice }; result: null };
  /** Airplane mode on or off; the radios it turns off are read again too. */
  "device.setAirplane": { payload: { on: boolean }; result: null };
  /** Sites' ads and trackers blocked, or not. */
  "device.setBlocking": { payload: { on: boolean }; result: null };
}

export type DeviceActionName = keyof DeviceActions;

/** Every device action's name. */
export const DEVICE_ACTION_NAMES: DeviceActionName[] = [
  "device.refresh",
  "device.setBrightness",
  "device.setVolume",
  "device.setMuted",
  "device.setWifi",
  "device.setMobileData",
  "device.setMobileApn",
  "device.setAirplane",
  "device.setBlocking",
];

/** A refresh payload's reading names, every reading when it names none (or names none it knows). */
export const readingsOf = (payload: unknown): ReadingName[] => {
  const asked = typeof payload === "object" && payload !== null ? (payload as Record<string, unknown>)["readings"] : undefined;
  const names: ReadingName[] = [];
  if (Array.isArray(asked)) for (const entry of asked) for (const known of READING_NAMES) if (entry === known && !names.includes(known)) names.push(known);
  return names.length > 0 ? names : [...READING_NAMES];
};
