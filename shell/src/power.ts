/**
 * @file The battery, as the kernel reports it under /sys/class/power_supply: the level, and whether
 * it charges. When the battery cannot tell (a phone without a charger driver reports "Unknown"),
 * a charger that is online (a USB or mains supply) counts as charging, and none online as not.
 *
 * A gauge that reports "Unknown" and no real percentage still has a voltage, though, and for one of
 * those (the qcom_qg driver on the Redmi Note 9 Pro Max) capacity is a straight line of the averaged
 * voltage with no filtering. That made the percentage rise when the load fell and jump when a charger
 * was plugged in. So when the status is Unknown, the level is estimated from an open-circuit voltage
 * instead: on qcom_qg the current is added back (it reads positive while discharging), which removes
 * the load's sag, and that voltage is read through a Li-ion curve. Every battery is then smoothed
 * between readings and kept from moving against the direction it is charging, so the number on the
 * page only creeps toward the truth instead of bouncing.
 *
 * A charger plugged in or out is a kernel event on its supply (a uevent), which `watchPower` passes
 * on, so the page shows it at once rather than at the next 30-second reading.
 */
import { type ChildProcess, spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Battery } from "../contract.ts";

const read = (path: string): string => {
  try {
    return readFileSync(path, "utf8").trim();
  } catch {
    return "";
  }
};

/** A sysfs value in micro-units as a number in its base unit, or undefined when it is not there. @param path */
const micro = (path: string): number | undefined => {
  const text = read(path);
  if (text === "") return undefined;
  const value = Number(text) / 1e6;
  return Number.isFinite(value) ? value : undefined;
};

// qcom_qg's internal resistance: adding the current times this back to the terminal voltage gives
// the cell's open-circuit voltage, which no longer sags under load or lifts with a charger. The
// sign is the driver's own: current is positive while discharging, so a discharge adds a little and
// a charge subtracts a little.
const INTERNAL_RESISTANCE = 0.2;
// A 4.4 V Li-ion cell's open-circuit voltage against charge, from empty to full.
const CURVE: readonly (readonly [number, number])[] = [
  [3.4, 0],
  [3.6, 3],
  [3.68, 8],
  [3.74, 15],
  [3.78, 22],
  [3.81, 30],
  [3.85, 40],
  [3.9, 50],
  [3.97, 60],
  [4.05, 70],
  [4.14, 80],
  [4.24, 90],
  [4.38, 100],
];
const CURVE_MIN = 3.4;
const CURVE_MAX = 4.38;
const DESIGN_MAX = 4.4;

/** A voltage on the curve as a percentage, interpolated between points and clamped at the ends. @param voltage */
const levelFromCurve = (voltage: number): number => {
  const first = CURVE[0];
  const last = CURVE[CURVE.length - 1];
  if (first === undefined || last === undefined) return 0;
  if (voltage <= first[0]) return first[1];
  if (voltage >= last[0]) return last[1];
  for (let index = 1; index < CURVE.length; index += 1) {
    const high = CURVE[index];
    const low = CURVE[index - 1];
    if (high === undefined || low === undefined) continue;
    if (voltage <= high[0]) return low[1] + ((high[1] - low[1]) * (voltage - low[0])) / (high[0] - low[0]);
  }
  return last[1];
};

/**
 * A level from the battery's voltage, when its gauge cannot measure charge itself. Only for a
 * design voltage around 4.4 V; anything else (or a battery without the file) falls back to capacity.
 * The averaged registers are preferred because they are a consistent pair, falling back to "now".
 * @param name the supply's name, so the qcom_qg current sign is only applied to qcom_qg
 * @param base the supply's folder
 */
const estimatedLevel = (name: string, base: string): number | undefined => {
  const designMax = micro(join(base, "voltage_max_design"));
  if (designMax === undefined || designMax < 4.3 || designMax > 4.45) return undefined;
  let voltage = micro(join(base, "voltage_avg"));
  let current = micro(join(base, "current_avg"));
  if (voltage === undefined) {
    voltage = micro(join(base, "voltage_now"));
    current = micro(join(base, "current_now"));
  }
  if (voltage === undefined) return undefined;
  const ocv = name === "qcom_qg" && current !== undefined ? voltage + current * INTERNAL_RESISTANCE : voltage;
  const scaled = Math.abs(designMax - DESIGN_MAX) < 1e-6 ? ocv : CURVE_MIN + ((ocv - CURVE_MIN) * (designMax - CURVE_MIN)) / (CURVE_MAX - CURVE_MIN);
  return levelFromCurve(scaled);
};

// How far past zero qcom_qg's current must read to count as the cell discharging (amperes; the
// sign is the driver's own, positive while discharging): a phone at rest on a full charger reads
// a few milliamperes either way.
const DISCHARGING_AMPS = 0.05;

/**
 * Whether the cell is plainly discharging by its own current, which a supply's online cannot
 * overrule: the Redmi Note 9 Pro's Type-C port (pm6150) keeps its partner, and its supply online,
 * after the cable is pulled. Only qcom_qg, whose sign is known.
 * @param name the supply's name
 * @param base the supply's folder
 */
const draining = (name: string, base: string): boolean => {
  if (name !== "qcom_qg") return false;
  const current = micro(join(base, "current_now"));
  return current !== undefined && current > DISCHARGING_AMPS;
};

/** Whether a supply other than a battery is online: "unknown" when none says. @param root @param names */
const plugged = (root: string, names: string[]): Battery["charging"] => {
  let seen = false;
  for (const name of names) {
    const base = join(root, name);
    if (read(join(base, "type")) === "Battery") continue;
    const online = read(join(base, "online"));
    if (online === "1") return "yes";
    if (online === "0") seen = true;
  }
  return seen ? "no" : "unknown";
};

/** The status of the first battery supply, or "" when there is none. @param root */
const statusOf = (root: string): string => {
  let names: string[] = [];
  try {
    names = readdirSync(root);
  } catch {
    return "";
  }
  for (const name of names) {
    const base = join(root, name);
    if (read(join(base, "type")) === "Battery") return read(join(base, "status"));
  }
  return "";
};

/** @param root the power_supply folder (a test passes its own) */
export const battery = (root: string): Battery => {
  let names: string[] = [];
  try {
    names = readdirSync(root);
  } catch {
    names = [];
  }
  for (const name of names) {
    const base = join(root, name);
    if (read(join(base, "type")) !== "Battery") continue;
    const status = read(join(base, "status"));
    const estimate = status === "Unknown" ? estimatedLevel(name, base) : undefined;
    const level = estimate ?? Number(read(join(base, "capacity")));
    if (!Number.isFinite(level)) continue;
    const online = status === "Charging" || status === "Full" ? "yes" : status === "Discharging" || status === "Not charging" ? "no" : plugged(root, names);
    const charging = online === "yes" && status !== "Charging" && status !== "Full" && draining(name, base) ? "no" : online;
    return { present: true, level: Math.max(0, Math.min(100, Math.round(level))), charging };
  }
  return { present: false, level: 0, charging: "unknown" };
};

/**
 * A battery reading that remembers the last one. The shown level creeps toward the raw level and
 * never moves against the direction of charge, and it restarts at the raw level on the first
 * reading, a change in whether it charges, or a gap of more than ten minutes (a suspend).
 * @param root the power_supply folder
 * @param now the clock, a test passes its own
 */
export const gauge = (root: string, now: () => number = Date.now): (() => Battery) => {
  let smoothed: number | undefined;
  let shown = 0;
  let charging: Battery["charging"] | undefined;
  let at = 0;
  return () => {
    const reading = battery(root);
    if (!reading.present) return reading;
    const time = now();
    const restarted = smoothed === undefined || (charging === "yes") !== (reading.charging === "yes") || time - at > 10 * 60 * 1000;
    charging = reading.charging;
    at = time;
    if (statusOf(root) === "Full") {
      smoothed = 100;
      shown = 100;
      return { ...reading, level: 100 };
    }
    if (restarted || smoothed === undefined) {
      smoothed = Math.max(0, Math.min(100, Math.round(reading.level)));
      shown = smoothed;
      return { ...reading, level: shown };
    }
    smoothed += 0.3 * (reading.level - smoothed);
    let next = Math.max(0, Math.min(100, Math.round(smoothed)));
    next = reading.charging === "yes" ? Math.max(next, shown) : Math.min(next, shown);
    shown = next;
    return { ...reading, level: shown };
  };
};

const UEVENTS = ["udevadm", "monitor", "--kernel", "--subsystem-match=power_supply"];

/**
 * Calls `changed` a moment after the kernel reports a change on any power supply (a charger plugged
 * in or out, a battery's own event), once for a burst: a plug sends three in 0.1 s, and its online
 * file holds the new value by the last. A monitor that ends comes back; one that cannot start (no
 * udevadm) leaves the 30-second reading alone.
 * @param changed what reads the battery again
 * @param command the monitor (a test passes its own)
 */
export const watchPower = (changed: () => void, command: string[] = UEVENTS): (() => void) => {
  let child: ChildProcess | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;
  const start = (): void => {
    const [file, ...args] = command;
    if (stopped || file === undefined) return;
    const current = spawn(file, args, { stdio: ["ignore", "pipe", "ignore"] });
    child = current;
    current.stdout?.on("data", (chunk: Buffer) => {
      if (!/\(power_supply\)/.test(chunk.toString())) return;
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        changed();
      }, 300);
    });
    let failed = false;
    current.on("error", () => {
      failed = true;
    });
    current.on("close", () => {
      if (!failed && !stopped) setTimeout(start, 5000).unref();
    });
  };
  start();
  return () => {
    stopped = true;
    if (timer !== null) clearTimeout(timer);
    child?.kill();
  };
};
