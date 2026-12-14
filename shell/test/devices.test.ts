import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { RunResult } from "../host/run.ts";
import { Devices, devicesService, type Run } from "../src/devices.ts";

const result = (stdout: string, status = 0, stderr = ""): RunResult => new RunResult(status, stdout, stderr, false);

const withRoot = (run: (root: string) => Promise<void>): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "carlos-devices-"));
  return run(root).finally(() => rmSync(root, { recursive: true, force: true }));
};

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe("devices", () => {
  it("reads the machine's form, from the deviceinfo and the input devices", async () => {
    const files: Record<string, string> = {
      "/etc/deviceinfo": 'deviceinfo_chassis="handset"\n',
      "/proc/bus/input/devices": 'N: Name="touchscreen"\nH: Handlers=event1\nB: ABS=600000000000003\n',
    };
    const devices = new Devices({ run: async () => result(""), readFile: (path) => files[path] ?? "" });
    assert.deepEqual(await devices.form(), { chassis: "handset", virtual: false, touch: true, keyboard: false, pointer: false, mode: "phone" });
  });

  it("reads the backlight's level and reports absent without a backlight", async () => {
    await withRoot(async (root) => {
      mkdirSync(join(root, "intel_backlight"));
      writeFileSync(join(root, "intel_backlight", "max_brightness"), "100\n");
      writeFileSync(join(root, "intel_backlight", "brightness"), "50\n");
      const devices = new Devices({ run: async () => result(""), backlightRoot: root });
      assert.deepEqual(await devices.brightness(), { present: true, level: 50 });

      const none = new Devices({ run: async () => result(""), backlightRoot: join(root, "missing") });
      assert.deepEqual(await none.brightness(), { present: false, level: 0 });
      assert.deepEqual(await none.setBrightness(20), { present: false, level: 0 });
    });
  });

  it("sets the backlight through logind, at least one step above black", async () => {
    await withRoot(async (root) => {
      mkdirSync(join(root, "intel_backlight"));
      writeFileSync(join(root, "intel_backlight", "max_brightness"), "100\n");
      writeFileSync(join(root, "intel_backlight", "brightness"), "50\n");
      const calls: string[][] = [];
      const run: Run = async (command, args) => {
        calls.push([command, ...args]);
        const raw = Number(args[args.length - 1]);
        writeFileSync(join(root, "intel_backlight", "brightness"), String(raw) + "\n");
        return result("");
      };
      const devices = new Devices({ run, backlightRoot: root });
      assert.deepEqual(await devices.setBrightness(20), { present: true, level: 20 });
      assert.deepEqual(calls[0], [
        "busctl",
        "call",
        "org.freedesktop.login1",
        "/org/freedesktop/login1/session/auto",
        "org.freedesktop.login1.Session",
        "SetBrightness",
        "ssu",
        "backlight",
        "intel_backlight",
        "20",
      ]);
      assert.deepEqual(await devices.setBrightness(0.1), { present: true, level: 1 }, "never below 1% of the range");
    });
  });

  it("sets the backlight through dbus-send where busctl is missing (elogind)", async () => {
    await withRoot(async (root) => {
      mkdirSync(join(root, "intel_backlight"));
      writeFileSync(join(root, "intel_backlight", "max_brightness"), "100\n");
      writeFileSync(join(root, "intel_backlight", "brightness"), "50\n");
      const calls: string[] = [];
      const run: Run = async (command, args) => {
        calls.push(command);
        if (command === "busctl") return result("", -1);
        writeFileSync(join(root, "intel_backlight", "brightness"), (args[args.length - 1] ?? "").replace("uint32:", "") + "\n");
        return result("");
      };
      const devices = new Devices({ run, backlightRoot: root });
      assert.deepEqual(await devices.setBrightness(30), { present: true, level: 30 });
      assert.deepEqual(calls, ["busctl", "dbus-send"]);
    });
  });

  it("vibrates for a touch through feedbackd's carlos-tap, staying until it plays, at most every 60 ms", async () => {
    const calls: string[][] = [];
    const run: Run = async (command, args) => {
      calls.push([command, ...args]);
      return command === "fbcli" ? result("Triggering feedback for event 'carlos-tap'\n") : result("", 1);
    };
    const devices = new Devices({ run });
    assert.equal(await devices.haptic(1000), true);
    assert.equal(await devices.haptic(1030), false, "too soon after the last");
    assert.equal(await devices.haptic(1100), true);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0], ["fbcli", "-E", "carlos-tap", "-w", "1"]);
    const missing = new Devices({ run: async () => result("", 1, "spawn fbcli ENOENT") });
    assert.equal(await missing.haptic(5000), false);
  });

  it("plays a named effect as one, two or three carlos-taps", async () => {
    /** @type {string[][]} */
    const calls: string[][] = [];
    const devices = new Devices({ run: async (command, args) => {
      calls.push([command, ...args]);
      return result("");
    } });
    assert.equal(await devices.vibrate("tap"), true);
    assert.equal(calls.length, 1);
    assert.equal(await devices.vibrate("drop"), true);
    assert.equal(calls.length, 3);
    assert.equal(await devices.vibrate("win"), true);
    assert.equal(calls.length, 6);
    assert.deepEqual(calls[0], ["fbcli", "-E", "carlos-tap", "-w", "1"]);
    const missing = new Devices({ run: async () => result("", 1, "spawn fbcli ENOENT") });
    assert.equal(await missing.vibrate("win"), false);
  });

  it("reads the volume and mute from wpctl", async () => {
    const run: Run = async (command, args) => {
      if (command === "wpctl" && args[0] === "get-volume") return result("Volume: 0.75 [MUTED]\n");
      return result("", 1, "unexpected command");
    };
    const devices = new Devices({ run });
    assert.deepEqual(await devices.volume(), { present: true, level: 75, muted: true });
  });

  it("falls back to pactl when wpctl exits 0 after a translate ID error", async () => {
    const calls: string[][] = [];
    const run: Run = async (command, args) => {
      calls.push([command, ...args]);
      if (command === "wpctl" && args[0] === "get-volume") return result("Translate ID error: '-1' is not a valid ID");
      if (command === "pactl" && args[0] === "get-sink-volume") return result("Volume: front-left: 26214 / 40% / -23.88 dB\n");
      if (command === "pactl" && args[0] === "get-sink-mute") return result("Mute: yes\n");
      if (command === "pactl" && args[0] === "set-sink-volume") return result("");
      if (command === "pactl" && args[0] === "set-sink-mute") return result("");
      return result("", 1, "unexpected command");
    };
    const devices = new Devices({ run });
    assert.deepEqual(await devices.volume(), { present: true, level: 40, muted: true });
    assert.deepEqual(await devices.setVolume(30), { present: true, level: 40, muted: true });
    assert.deepEqual(await devices.setMuted(true), { present: true, level: 40, muted: true });
    assert.ok(calls.some((call) => call[0] === "pactl" && call[1] === "set-sink-volume" && call[3] === "30%"), "setVolume uses pactl");
    assert.ok(calls.some((call) => call[0] === "pactl" && call[1] === "set-sink-mute" && call[3] === "1"), "setMuted uses pactl");
    assert.equal(calls.some((call) => call[0] === "wpctl" && call[1] === "set-volume"), false);
    assert.equal(calls.some((call) => call[0] === "wpctl" && call[1] === "set-mute"), false);
  });

  it("uses wpctl to set the volume when it answers", async () => {
    const calls: string[][] = [];
    const run: Run = async (command, args) => {
      calls.push([command, ...args]);
      if (command === "wpctl" && args[0] === "get-volume") return result("Volume: 0.50\n");
      if (command === "pactl" && args[0] === "get-sink-volume") return result("", 1, "no pulseaudio");
      if (command === "wpctl" && (args[0] === "set-volume" || args[0] === "set-mute")) return result("");
      return result("", 1, "unexpected command");
    };
    const devices = new Devices({ run });
    await devices.setVolume(60);
    await devices.setMuted(false);
    assert.ok(calls.some((call) => call[0] === "wpctl" && call[1] === "set-volume" && call[3] === "0.6"));
    assert.ok(calls.some((call) => call[0] === "wpctl" && call[1] === "set-mute" && call[3] === "0"));
    assert.equal(calls.some((call) => call[0] === "pactl" && call[1] === "set-sink-volume"), false);
  });

  it("reads Wi-Fi's radio and device state together", async () => {
    const run: Run = async (command, args) => {
      if (command !== "nmcli") return result("", 1, "unexpected command");
      if (args[0] === "-t" && args[2] === "WIFI") return result("enabled\n");
      if (args[0] === "-t" && args[2] === "TYPE,STATE,CONNECTION") return result("wifi:connected:Home-5G\nethernet:connected:Wired\n");
      return result("", 1, "unexpected arguments");
    };
    const devices = new Devices({ run });
    assert.deepEqual(await devices.wifi(), { present: true, on: true, connected: true, network: "Home-5G" });
  });

  it("reads a Wi-Fi name with colons and backslashes from nmcli's terse output", async () => {
    const run: Run = async (command, args) => {
      if (command !== "nmcli") return result("", 1, "unexpected command");
      if (args[0] === "-t" && args[2] === "WIFI") return result("enabled\n");
      if (args[0] === "-t" && args[2] === "TYPE,STATE,CONNECTION") return result("wifi:connected:Home\\:5G\\:Casa\\\\back\n");
      return result("", 1, "unexpected arguments");
    };
    const devices = new Devices({ run });
    assert.deepEqual(await devices.wifi(), { present: true, on: true, connected: true, network: "Home:5G:Casa\\back" });
  });

  it("reports Wi-Fi on without a name when it is not connected, and absent when nmcli is missing", async () => {
    const idle: Run = async (command, args) => {
      if (command !== "nmcli") return result("", 1, "unexpected command");
      if (args[0] === "-t" && args[2] === "WIFI") return result("enabled\n");
      if (args[0] === "-t" && args[2] === "TYPE,STATE,CONNECTION") return result("wifi:disconnected:\n");
      return result("", 1, "unexpected arguments");
    };
    assert.deepEqual(await new Devices({ run: idle }).wifi(), { present: true, on: true, connected: false, network: "" });
    const devices = new Devices({ run: async () => result("", 1, "spawn nmcli ENOENT") });
    assert.deepEqual(await devices.wifi(), { present: false, on: false, connected: false, network: "" });
    assert.deepEqual(await devices.setWifi(false), { present: false, on: false, connected: false, network: "" });
  });

  it("runs two Wi-Fi calls at once without one waiting for the other", async () => {
    const slow: Run = async (command, args) => {
      await delay(50);
      if (command !== "nmcli") return result("", 1, "unexpected command");
      if (args[0] === "-t" && args[2] === "WIFI") return result("enabled\n");
      if (args[0] === "-t" && args[2] === "TYPE,STATE,CONNECTION") return result("wifi:connected:Home-5G\n");
      return result("", 1, "unexpected arguments");
    };
    const devices = new Devices({ run: slow });
    const started = Date.now();
    const [first, second] = await Promise.all([devices.wifi(), devices.wifi()]);
    const elapsed = Date.now() - started;
    assert.deepEqual(first, second);
    assert.ok(elapsed < 95, "two concurrent calls took " + String(elapsed) + " ms, about one delay");
  });

  it("exposes the devices service and reaches the module through it", async () => {
    await withRoot(async (root) => {
      mkdirSync(join(root, "intel_backlight"));
      writeFileSync(join(root, "intel_backlight", "max_brightness"), "100\n");
      writeFileSync(join(root, "intel_backlight", "brightness"), "50\n");
      const calls: string[][] = [];
      const run: Run = async (command, args) => {
        calls.push([command, ...args]);
        writeFileSync(join(root, "intel_backlight", "brightness"), (args[args.length - 1] ?? "0") + "\n");
        return result("");
      };
      const devices = new Devices({ run, backlightRoot: root });
      const service = devicesService(devices);
      assert.equal(service.name, "devices");
      assert.deepEqual(service.methods.map((entry) => entry.name), ["haptic", "vibrate"]);
      assert.deepEqual(await devices.setBrightness(40), { present: true, level: 40 });
      assert.equal(calls[0]?.[0], "busctl");
    });
  });
});
