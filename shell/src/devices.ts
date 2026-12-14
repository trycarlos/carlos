/**
 * @file The quick settings' devices: the backlight, the default audio sink and the Wi-Fi radio.
 * Every outside reach is a field (a command runner or a sysfs root, a path), so tests run it
 * against fakes; on a machine without the tool or the device a call answers `present: false`
 * quickly and never throws.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Brightness, Volume, Wifi } from "../contract.ts";
import type { Form } from "@carlos/models/device.ts";
import { formMode, readForm } from "../host/form.ts";
import { defineService, asyncMethod, type Service } from "../host/service.ts";
import { run, type RunResult, type Runner } from "../host/run.ts";

export type Run = Runner;

export interface DevicesOptions {
  run?: Run;
  /** /sys/class/backlight: one directory per backlight device. */
  backlightRoot?: string;
  /** A file's text, "" when it cannot be read; the form's reader is given in for tests. */
  readFile?: (path: string) => string;
}

const read = (path: string): string => {
  try {
    return readFileSync(path, "utf8").trim();
  } catch {
    return "";
  }
};

/** A missing tool or a timeout is a failed run, not an exception; the child is killed. */
const defaultRun: Run = (command, args, options) =>
  run(command, args, {
    timeoutMs: options?.timeoutMs ?? 2000,
    stdin: options?.stdin,
    env: options?.env,
    cwd: options?.cwd,
  });

const percent = (value: number): number => Math.max(0, Math.min(100, Math.round(value)));

/** One nmcli terse line's fields: ':' splits, a backslash keeps the next character literal. */
const terseFields = (line: string): string[] => {
  const fields: string[] = [];
  let field = "";
  for (let at = 0; at < line.length; at += 1) {
    const char = line[at];
    if (char === "\\" && at + 1 < line.length) {
      field += line[at + 1];
      at += 1;
    } else if (char === ":") {
      fields.push(field);
      field = "";
    } else field += char;
  }
  fields.push(field);
  return fields;
};

export class Devices {
  run: Run;
  backlightRoot: string;
  readFile: (path: string) => string;
  /** When the last touch vibration went, in milliseconds since the epoch. */
  lastHaptic: number;

  constructor(options: DevicesOptions = {}) {
    this.run = options.run ?? defaultRun;
    this.backlightRoot = options.backlightRoot ?? "/sys/class/backlight";
    this.readFile = options.readFile ?? ((path) => {
      try {
        return readFileSync(path, "utf8");
      } catch {
        return "";
      }
    });
    this.lastHaptic = 0;
  }

  /** What kind of machine this is (host/form.ts): a phone, a tablet, a laptop or a virtual machine. */
  async form(): Promise<Form> {
    const form = readForm(this.readFile);
    return { ...form, mode: formMode(form) };
  }

  /**
   * A short vibration for a touch on the shell's own buttons: feedbackd's carlos-tap event, which a
   * phone's feedback theme defines for its own motor (packaging/apk/carlos-xiaomi-excalibur); a
   * phone without one gives none, not a faint pulse or a click. fbcli stays on the bus until the tap
   * has played: feedbackd ends an event the moment the one who asked for it leaves, so a request
   * that leaves at once (gdbus call) never moved the motor. At most every 60 ms, so a run of taps
   * is not a buzz. False when it did not go (no feedbackd, too soon).
   * @param now
   */
  async haptic(now: number = Date.now()): Promise<boolean> {
    if (now - this.lastHaptic < 60) return false;
    this.lastHaptic = now;
    const result = await this.run("fbcli", ["-E", "carlos-tap", "-w", "1"], { timeoutMs: 2000 });
    return result.code === 0;
  }

  /**
   * A named effect for an app: the same carlos-tap the navigation bar plays, once for a short tap,
   * twice for a medium drop and three times for a long win. False when none went.
   * @param effect
   */
  async vibrate(effect: string): Promise<boolean> {
    const times = effect === "win" ? 3 : effect === "drop" ? 2 : 1;
    let went = false;
    for (let count = 0; count < times; count += 1) {
      const result = await this.run("fbcli", ["-E", "carlos-tap", "-w", "1"], { timeoutMs: 2000 });
      if (result.code === 0) went = true;
    }
    return went;
  }

  async brightness(): Promise<Brightness> {
    const found = this.backlight();
    if (found === null) return { present: false, level: 0 };
    return { present: true, level: percent((found.raw / found.max) * 100) };
  }

  async setBrightness(level: number): Promise<Brightness> {
    const found = this.backlight();
    if (found === null) return { present: false, level: 0 };
    const asked = percent(Number.isFinite(level) ? level : 0);
    // The files are root-owned; logind sets them as the session's user. At least 1% of the
    // device's range, so a low setting can never make the screen go black.
    const lowest = Math.max(1, Math.ceil(found.max / 100));
    const raw = Math.max(lowest, Math.min(found.max, Math.round((asked / 100) * found.max)));
    const set = await this.run("busctl", [
      "call",
      "org.freedesktop.login1",
      "/org/freedesktop/login1/session/auto",
      "org.freedesktop.login1.Session",
      "SetBrightness",
      "ssu",
      "backlight",
      found.name,
      String(raw),
    ]);
    // busctl comes with systemd; with elogind (Alpine with OpenRC) the same call goes by dbus-send.
    if (set.code !== 0)
      await this.run("dbus-send", [
        "--system",
        "--print-reply",
        "--dest=org.freedesktop.login1",
        "/org/freedesktop/login1/session/auto",
        "org.freedesktop.login1.Session.SetBrightness",
        "string:backlight",
        "string:" + found.name,
        "uint32:" + String(raw),
      ]);
    return this.brightness();
  }

  /**
   * The output's volume: PipeWire's default sink (wpctl), else PulseAudio's (pactl), which some
   * phones run instead (postmarketOS with Phosh starts pulseaudio).
   */
  async volume(): Promise<Volume> {
    const wp = await this.run("wpctl", ["get-volume", "@DEFAULT_AUDIO_SINK@"]);
    const match = this.wpctlAnswers(wp) ? /Volume:\s*([0-9]*\.?[0-9]+)/.exec(wp.stdout) : null;
    if (match !== null) {
      const value = Number(match[1]);
      if (Number.isFinite(value)) return { present: true, level: percent(value * 100), muted: wp.stdout.includes("[MUTED]") };
    }
    const [pa, mute] = await Promise.all([
      this.run("pactl", ["get-sink-volume", "@DEFAULT_SINK@"]),
      this.run("pactl", ["get-sink-mute", "@DEFAULT_SINK@"]),
    ]);
    const level = pa.code === 0 ? /(\d+)%/.exec(pa.stdout) : null;
    if (level === null) return { present: false, level: 0, muted: false };
    return { present: true, level: percent(Number(level[1])), muted: mute.code === 0 && /yes/i.test(mute.stdout) };
  }

  /**
   * Whether wpctl named a real default sink. Some phones' wpctl exits 0 after printing
   * "Translate ID error: '-1' is not a valid ID" (their default sink has no PipeWire ID), and
   * PulseAudio's pactl is the tool that answers there.
   */
  private wpctlAnswers(result: RunResult): boolean {
    if (result.code !== 0) return false;
    const output = result.stdout + result.stderr;
    if (/Translate ID error|not a valid ID/i.test(output)) return false;
    return /Volume:/.test(result.stdout);
  }

  /** Which tool answers for the output: "wpctl", "pactl" or "" without either. */
  private async audioTool(): Promise<string> {
    const [wp, pa] = await Promise.all([
      this.run("wpctl", ["get-volume", "@DEFAULT_AUDIO_SINK@"]),
      this.run("pactl", ["get-sink-volume", "@DEFAULT_SINK@"]),
    ]);
    if (this.wpctlAnswers(wp)) return "wpctl";
    if (pa.code === 0 && /%/.test(pa.stdout)) return "pactl";
    return "";
  }

  async setVolume(level: number): Promise<Volume> {
    const tool = await this.audioTool();
    if (tool.length === 0) return { present: false, level: 0, muted: false };
    const asked = percent(Number.isFinite(level) ? level : 0);
    if (tool === "wpctl") await this.run("wpctl", ["set-volume", "@DEFAULT_AUDIO_SINK@", String(asked / 100)]);
    else await this.run("pactl", ["set-sink-volume", "@DEFAULT_SINK@", String(asked) + "%"]);
    return this.volume();
  }

  async setMuted(muted: boolean): Promise<Volume> {
    const tool = await this.audioTool();
    if (tool.length === 0) return { present: false, level: 0, muted: false };
    if (tool === "wpctl") await this.run("wpctl", ["set-mute", "@DEFAULT_AUDIO_SINK@", muted ? "1" : "0"]);
    else await this.run("pactl", ["set-sink-mute", "@DEFAULT_SINK@", muted ? "1" : "0"]);
    return this.volume();
  }

  async wifi(): Promise<Wifi> {
    const [radio, devices] = await Promise.all([
      this.run("nmcli", ["-t", "-f", "WIFI", "g"]),
      this.run("nmcli", ["-t", "-f", "TYPE,STATE,CONNECTION", "dev"]),
    ]);
    if (radio.code !== 0) return { present: false, on: false, connected: false, network: "" };
    const on = radio.stdout.trim() === "enabled";
    let connected = false;
    let network = "";
    if (devices.code === 0) {
      for (const rawLine of devices.stdout.split("\n")) {
        const line = rawLine.trim();
        if (line.length === 0) continue;
        const fields = terseFields(line);
        if ((fields[0] ?? "") === "wifi" && (fields[1] ?? "") === "connected") {
          connected = true;
          network = fields[2] ?? "";
          break;
        }
      }
    }
    const up = on && connected;
    return { present: true, on, connected: up, network: up ? network : "" };
  }

  async setWifi(on: boolean): Promise<Wifi> {
    if (!(await this.wifi()).present) return { present: false, on: false, connected: false, network: "" };
    await this.run("nmcli", ["radio", "wifi", on ? "on" : "off"]);
    return this.wifi();
  }

  /** The first backlight device that reports a positive maximum, if there is one. */
  private backlight(): { name: string; raw: number; max: number } | null {
    let names: string[] = [];
    try {
      names = readdirSync(this.backlightRoot);
    } catch {
      return null;
    }
    names.sort();
    for (const name of names) {
      const base = join(this.backlightRoot, name);
      const max = Number(read(join(base, "max_brightness")));
      const raw = Number(read(join(base, "brightness")));
      if (!Number.isFinite(max) || max <= 0) continue;
      if (!Number.isFinite(raw)) continue;
      return { name, raw: Math.max(0, Math.min(max, raw)), max };
    }
    return null;
  }
}

export const devicesService = (devices: Devices): Service =>
  defineService({
    name: "devices",
    methods: [
      asyncMethod("haptic", [], () => devices.haptic()),
      asyncMethod("vibrate", ["string"], (args) => devices.vibrate(args.str(0))),
    ],
    events: [],
  });
