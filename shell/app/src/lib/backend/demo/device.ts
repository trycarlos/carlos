/**
 * @file The demo's device: the readings the backend owns on carlOS (`@carlos/models/device.ts`)
 * with made-up values, and its actions on them, as the demo's worker serves them in a tab.
 * Airplane mode turns the radios off as on the phone.
 */
import type { Airplane, Brightness, DeviceActionName, DeviceReadings, MobileData, Network, Privacy, Volume, Wifi } from "@carlos/models/device.ts";

export interface DemoDevice {
  /** Every reading as it is now; a reading it does not own (the machine's form) is absent. */
  readings(): Partial<DeviceReadings>;
  /** Do one of the device's actions; a payload it cannot take is refused. */
  act(name: DeviceActionName, payload: unknown): void;
}

const field = (payload: unknown, key: string): unknown => (typeof payload === "object" && payload !== null ? (payload as Record<string, unknown>)[key] : undefined);

const levelOf = (payload: unknown): number => {
  const level = field(payload, "level");
  if (typeof level !== "number" || !Number.isFinite(level)) throw new Error("a level is a number from 0 to 100");
  return Math.max(0, Math.min(100, Math.round(level)));
};

const flagOf = (payload: unknown, key: string): boolean => {
  const flag = field(payload, key);
  if (typeof flag !== "boolean") throw new Error(key + " is true or false");
  return flag;
};

/** The network of the shot machine. */
const NETWORK: Network = {
  interfaces: [
    {
      name: "enp0s2",
      kind: "wired",
      state: "routable",
      mac: "52:54:00:12:34:56",
      addresses: ["10.0.2.15/24"],
      gateway: "10.0.2.2",
      method: "DHCP",
    },
  ],
  dns: ["10.0.2.3"],
  online: true,
};

export const createDemoDevice = (): DemoDevice => {
  let brightness: Brightness = { present: true, level: 60 };
  let volume: Volume = { present: true, level: 40, muted: false };
  let wifi: Wifi = { present: true, on: true, connected: true, network: "Home-5G" };
  let mobile: MobileData = {
    present: true,
    on: true,
    problem: "",
    carrier: { name: "Claro BR", code: "72405" },
    apn: { mode: "auto", name: "claro.com.br", username: "claro", hasPassword: true, ipType: "" },
  };
  let airplane: Airplane = { present: true, on: false };
  let privacy: Privacy = {
    blocking: true,
    hosts: 80412,
  };

  const setApn = (choice: Record<string, unknown>): void => {
    if (choice["mode"] === "auto") {
      mobile = { ...mobile, apn: { ...mobile.apn, mode: "auto" } };
      return;
    }
    if (choice["mode"] !== "manual") throw new Error('an access point is "auto" or "manual"');
    const apn = typeof choice["apn"] === "string" ? choice["apn"] : "";
    const username = typeof choice["username"] === "string" ? choice["username"] : "";
    const password = typeof choice["password"] === "string" ? choice["password"] : "";
    const ip = choice["ipType"];
    const ipType = ip === "ipv4" || ip === "ipv6" || ip === "ipv4v6" ? ip : "";
    mobile = { ...mobile, apn: { mode: "manual", name: apn, username, hasPassword: password.length > 0, ipType } };
  };

  return {
    readings: () => ({
      battery: { present: true, level: 82, charging: "no" },
      modem: { present: true, signal: 71, tech: "4G", operator: "Claro", data: mobile.on },
      network: NETWORK,
      wifi: { ...wifi },
      mobileData: { ...mobile, carrier: { ...mobile.carrier }, apn: { ...mobile.apn } },
      airplane: { ...airplane },
      volume: { ...volume },
      brightness: { ...brightness },
      privacy: { ...privacy },
    }),
    act: (name, payload) => {
      if (name === "device.setBrightness") brightness = { present: true, level: levelOf(payload) };
      else if (name === "device.setVolume") volume = { ...volume, level: levelOf(payload) };
      else if (name === "device.setMuted") volume = { ...volume, muted: flagOf(payload, "muted") };
      else if (name === "device.setWifi") {
        const on = flagOf(payload, "on");
        wifi = { ...wifi, on, connected: on, network: on ? "Home-5G" : "" };
      } else if (name === "device.setMobileData") mobile = { ...mobile, on: flagOf(payload, "on") };
      else if (name === "device.setMobileApn") {
        const choice = field(payload, "choice");
        setApn(typeof choice === "object" && choice !== null ? (choice as Record<string, unknown>) : {});
      } else if (name === "device.setAirplane") {
        const on = flagOf(payload, "on");
        airplane = { ...airplane, on };
        wifi = { ...wifi, on: !on, connected: !on, network: !on ? "Home-5G" : "" };
        mobile = { ...mobile, on: !on && mobile.on };
      } else if (name === "device.setBlocking") privacy = { ...privacy, blocking: flagOf(payload, "on") };
    },
  };
};
