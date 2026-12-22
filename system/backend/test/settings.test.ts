import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { defineApp } from "@lightstart/app";
import { openServedStore } from "@lightstart/app/serve";
import { models } from "@carlos/models/index.ts";
import settingModel from "@carlos/models/setting.ts";
import { stores } from "@carlos/models/stores.ts";
import { RunResult } from "../host/run.ts";
import { countBlocklistHosts, isScreenOffAuto, readBlocking, readScreenSettings, readUpdateRepository, needsRestart, Settings, settingsService, SLEEP_DID_NOT_WAKE_NOTICE, type Run, type RunAsync, type Timers } from "../src/settings.ts";
import { Devices, type Run as DeviceRun } from "../src/devices.ts";

const result = (stdout: string, status = 0, stderr = ""): RunResult => new RunResult(status, stdout, stderr, false);

/** A root for the system's files, and carlOS's models in memory, for one case. */
const withRoot = async (run: (root: string) => void | Promise<void>): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "carlos-settings-"));
  const store = await openServedStore({ app: defineApp({ name: "settings-test", host: "web", stores }), models, memoryOnly: true });
  try {
    await run(root);
  } finally {
    await store.close();
    rmSync(root, { recursive: true, force: true });
  }
};

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Timers a test drives by hand, as Location's test does. */
class FakeTimers implements Timers {
  now = 0;
  next = 1;
  tasks = new Map<number, { at: number; fn: () => void }>();

  setTimeout(fn: () => void, ms: number): number {
    const id = this.next++;
    this.tasks.set(id, { at: this.now + ms, fn });
    return id;
  }

  clearTimeout(id: unknown): void {
    if (typeof id === "number") this.tasks.delete(id);
  }

  advance(ms: number): void {
    this.now += ms;
    let ran = true;
    while (ran) {
      ran = false;
      for (const [id, task] of [...this.tasks]) {
        if (task.at > this.now) continue;
        this.tasks.delete(id);
        task.fn();
        ran = true;
      }
    }
  }
}

const write = (path: string, body: string): void => {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, body);
};

const fakeNet = (root: string): { net: string; resolv: string } => {
  const net = join(root, "net");
  mkdirSync(join(net, "lo"), { recursive: true });
  writeFileSync(join(net, "lo", "type"), "772\n");
  mkdirSync(join(net, "eth0"), { recursive: true });
  writeFileSync(join(net, "eth0", "type"), "1\n");
  writeFileSync(join(net, "eth0", "address"), "52:54:00:12:34:56\n");
  writeFileSync(join(net, "eth0", "operstate"), "up\n");
  mkdirSync(join(net, "wlan0", "wireless"), { recursive: true });
  writeFileSync(join(net, "wlan0", "type"), "1\n");
  writeFileSync(join(net, "wlan0", "address"), "00:11:22:33:44:55\n");
  writeFileSync(join(net, "wlan0", "operstate"), "dormant\n");
  const resolv = join(root, "resolv.conf");
  writeFileSync(resolv, "nameserver 127.0.0.53\n");
  return { net, resolv };
};

describe("settings", () => {
  it("reports interfaces, addresses, gateways, DNS and whether it is online", async () => {
    await withRoot(async (root) => {
      const { net, resolv } = fakeNet(root);
      const run: Run = (command, args) => {
        if (command === "networkctl") {
          if (args[args.length - 1] === "eth0") return result('{"State":"routable","DHCP":"yes"}\n');
          return result("", 1, "networkd is not running");
        }
        if (command === "ip" && args.includes("addr")) {
          return result(
            JSON.stringify([
              { ifname: "lo", addr_info: [{ family: "inet", local: "127.0.0.1", prefixlen: 8 }] },
              { ifname: "eth0", addr_info: [{ family: "inet", local: "10.0.2.15", prefixlen: 24 }] },
              {
                ifname: "wlan0",
                addr_info: [
                  { family: "inet", local: "192.168.1.20", prefixlen: 24 },
                  { family: "inet6", local: "fe80::1", prefixlen: 64 },
                  { family: "link", local: "aa:bb", prefixlen: 0 },
                ],
              },
            ]),
          );
        }
        if (command === "ip" && args.includes("route")) {
          return result(JSON.stringify([{ dst: "default", gateway: "10.0.2.2", dev: "eth0" }]));
        }
        if (command === "resolvectl") return result("Global: 1.1.1.1 8.8.8.8\nLink 3 (wlan0): 192.168.1.1\n");
        return result("", 1);
      };
      const settings = new Settings({ run, netRoot: net, resolvConf: resolv });
      const network = await settings.network();
      assert.deepEqual(network.interfaces.map((entry) => entry.name), ["eth0", "wlan0"]);
      const eth0 = network.interfaces[0];
      assert.equal(eth0?.kind, "wired");
      assert.equal(eth0?.state, "routable");
      assert.equal(eth0?.mac, "52:54:00:12:34:56");
      assert.deepEqual(eth0?.addresses, ["10.0.2.15/24"]);
      assert.equal(eth0?.gateway, "10.0.2.2");
      assert.equal(eth0?.method, "DHCP");
      const wlan0 = network.interfaces[1];
      assert.equal(wlan0?.kind, "wireless");
      assert.equal(wlan0?.state, "dormant");
      assert.deepEqual(wlan0?.addresses, ["192.168.1.20/24", "fe80::1/64"]);
      assert.equal(wlan0?.method, "static", "an address with no DHCP lease is static");
      assert.deepEqual(network.dns, ["1.1.1.1", "8.8.8.8", "192.168.1.1"]);
      assert.equal(network.online, true);
    });
  });

  it("falls back to operstate and resolv.conf when networkd and resolvectl are unavailable", async () => {
    await withRoot(async (root) => {
      const net = join(root, "net");
      mkdirSync(join(net, "eth0"), { recursive: true });
      writeFileSync(join(net, "eth0", "type"), "1\n");
      writeFileSync(join(net, "eth0", "operstate"), "up\n");
      const resolv = join(root, "resolv.conf");
      writeFileSync(resolv, "nameserver 9.9.9.9\nnameserver 9.9.9.9\n");
      const settings = new Settings({
        run: (command) => result("", 1, command + " missing"),
        netRoot: net,
        resolvConf: resolv,
      });
      const network = await settings.network();
      assert.equal(network.interfaces[0]?.state, "up");
      assert.equal(network.interfaces[0]?.method, "");
      assert.deepEqual(network.dns, ["9.9.9.9"]);
      assert.equal(network.online, false);
    });
  });

  it("reads BusyBox ip -o addr and plain ip route, keeps Wi-Fi routable and first", async () => {
    await withRoot(async (root) => {
      const net = join(root, "net");
      mkdirSync(join(net, "lo"), { recursive: true });
      writeFileSync(join(net, "lo", "type"), "772\n");
      mkdirSync(join(net, "wlan0", "wireless"), { recursive: true });
      writeFileSync(join(net, "wlan0", "type"), "1\n");
      writeFileSync(join(net, "wlan0", "address"), "00:11:22:33:44:55\n");
      writeFileSync(join(net, "wlan0", "operstate"), "up\n");
      mkdirSync(join(net, "usb0"), { recursive: true });
      writeFileSync(join(net, "usb0", "type"), "1\n");
      writeFileSync(join(net, "usb0", "address"), "aa:bb:cc:dd:ee:ff\n");
      writeFileSync(join(net, "usb0", "operstate"), "down\n");
      const resolv = join(root, "resolv.conf");
      writeFileSync(resolv, "nameserver 192.168.1.1\n");
      const addresses =
        "3: wlan0    inet 192.168.1.20/24 brd 192.168.1.255 scope global dynamic noprefixroute wlan0\\       valid_lft 86000sec preferred_lft 86000sec\n" +
        "3: wlan0    inet6 fe80::1234/64 scope link \\       valid_lft forever preferred_lft forever\n";
      const routes =
        "default via 192.168.1.1 dev wlan0  proto dhcp  metric 600\n" +
        "192.168.1.0/24 dev wlan0 scope link  src 192.168.1.20\n";
      const run: Run = (command, args) => {
        if (command === "networkctl") return result("", 1, "networkd is not running");
        if (command === "ip" && args.includes("-j")) return result("BusyBox ip: unrecognized option '-j'\n", 1);
        if (command === "ip" && args[0] === "-o" && args[1] === "addr") return result(addresses);
        if (command === "ip" && args[0] === "route") return result(routes);
        if (command === "resolvectl") return result("", 1, "resolvectl missing");
        return result("", 1);
      };
      const settings = new Settings({ run, netRoot: net, resolvConf: resolv });
      const network = await settings.network();
      assert.deepEqual(network.interfaces.map((entry) => entry.name), ["wlan0", "usb0"]);
      const wlan0 = network.interfaces[0];
      assert.equal(wlan0?.kind, "wireless");
      assert.equal(wlan0?.state, "routable", "an up link with a BusyBox address and route is routable");
      assert.deepEqual(wlan0?.addresses, ["192.168.1.20/24", "fe80::1234/64"]);
      assert.equal(wlan0?.gateway, "192.168.1.1");
      assert.equal(wlan0?.method, "DHCP", "BusyBox marks the lease dynamic");
      const usb0 = network.interfaces[1];
      assert.equal(usb0?.kind, "wired");
      assert.equal(usb0?.state, "down");
      assert.deepEqual(usb0?.addresses, []);
      assert.equal(network.online, true);
      assert.deepEqual(network.dns, ["192.168.1.1"]);
    });
  });

  it("takes the method from NetworkManager when networkd has none", async () => {
    await withRoot(async (root) => {
      const net = join(root, "net");
      mkdirSync(join(net, "wlan0", "wireless"), { recursive: true });
      writeFileSync(join(net, "wlan0", "type"), "1\n");
      writeFileSync(join(net, "wlan0", "operstate"), "up\n");
      let method = "auto\n";
      const nmcliCalls: string[][] = [];
      const run: Run = (command, args) => {
        if (command === "networkctl") return result("", 1, "networkd is not running");
        if (command === "ip" && args.includes("-j")) return result("", 1, "no -j");
        if (command === "ip" && args[0] === "-o" && args[1] === "addr") {
          return result("3: wlan0    inet 192.168.1.20/24 scope global noprefixroute wlan0\\       valid_lft forever preferred_lft forever\n");
        }
        if (command === "ip" && args[0] === "route") {
          return result("default via 192.168.1.1 dev wlan0  proto static  metric 600\n");
        }
        if (command === "nmcli") {
          nmcliCalls.push(args);
          return result(method);
        }
        return result("", 1);
      };
      const settings = new Settings({ run, netRoot: net, resolvConf: join(root, "resolv.conf") });
      assert.equal((await settings.network()).interfaces[0]?.method, "DHCP");
      method = "manual\n";
      assert.equal((await settings.network()).interfaces[0]?.method, "static");
      assert.deepEqual(nmcliCalls[0], ["-t", "-f", "IP4.METHOD", "dev", "show", "wlan0"], "only the method is asked for");
    });
  });

  it("reads sway's outputs, dedupes modes and validates changes", async () => {
    await withRoot(async () => {
      const calls: string[][] = [];
      const outputs = JSON.stringify([
        {
          name: "DP-1",
          make: "Red Hat, Inc.",
          model: "QEMU Monitor",
          current_mode: { width: 1920, height: 1200, refresh: 59951 },
          modes: [
            { width: 1920, height: 1200, refresh: 59951 },
            { width: 1920, height: 1200, refresh: 60000 },
            { width: 1280, height: 800, refresh: 60000 },
            { width: 1280, height: 800, refresh: 59940 },
            { width: 1024, height: 768, refresh: 75000 },
          ],
          scale: 1,
        },
        {
          name: "HDMI-A-1",
          make: "",
          model: "",
          current_mode: { width: 1280, height: 800, refresh: 60000 },
          modes: [{ width: 1280, height: 800, refresh: 60000 }],
          scale: 1.25,
        },
      ]);
      const run: Run = (command, args) => {
        if (command !== "swaymsg") return result("", 1, "unexpected command");
        if (args[0] === "output") calls.push(args);
        return result(outputs);
      };
      const settings = new Settings({ run });
      const display = settings.display();
      assert.equal(display.outputs.length, 2);
      const first = display.outputs[0];
      assert.equal(first?.description, "Red Hat, Inc. QEMU Monitor");
      assert.deepEqual(first?.current, { width: 1920, height: 1200, refresh: 60 });
      assert.deepEqual(first?.modes, [
        { width: 1920, height: 1200, refresh: 60 },
        { width: 1280, height: 800, refresh: 60 },
        { width: 1024, height: 768, refresh: 75 },
      ]);
      assert.equal(first?.scale, 1);
      assert.equal(display.outputs[1]?.scale, 1.25);

      settings.setScale("DP-1", 1.5);
      assert.deepEqual(calls[0], ["output", "DP-1", "scale", "1.5"]);
      settings.setMode("DP-1", 1280, 800);
      assert.deepEqual(calls[1], ["output", "DP-1", "mode", "1280x800@60Hz"]);
      assert.throws(() => settings.setScale("DP-1", 1.1), /scale must be/);
      assert.throws(() => settings.setScale("DP-9", 1), /no such output/);
      assert.throws(() => settings.setMode("DP-1", 640, 480), /no mode/);
    });
  });

  it("reports privacy, counts hosts and saves blocking atomically", async () => {
    await withRoot(async (root) => {
      const settingsFile = join(root, "config", "settings.json");
      const hostsFile = join(root, "hosts");
      writeFileSync(hostsFile, "# comment\n0.0.0.0 ads.example\n0.0.0.0 tracker.example ads.example\n");
      const settings = new Settings({ settingsFile, blocklist: hostsFile, now: () => 42 });
      await settings.open();
      assert.equal(settings.blocking(), true, "on until the person turns it off");
      const privacy = settings.privacy();
      assert.equal(privacy.blocking, true);
      assert.equal(privacy.hosts, 2);
      const off = await settings.setBlocking(false);
      assert.equal(off.blocking, false);
      assert.equal((await settingModel.get("device"))?.["blocking"], false, "kept in the person's setting row");
      assert.equal(settings.blocking(), false);
    });
  });

  it("counts the names the page parses from a hosts list, duplicates once", () => {
    const text = "# a list\n0.0.0.0 Ads.Example.\n\n127.0.0.1 tracker.example ads.example # two\n  0.0.0.0\t\tpixel.example\r\n0.0.0.0 .\n0.0.0.0\n";
    assert.equal(countBlocklistHosts(text), 3);
    assert.equal(countBlocklistHosts(""), 0);
    const many = Array.from({ length: 5000 }, (_, i) => "0.0.0.0 host" + String(i) + ".example").join("\n");
    assert.equal(countBlocklistHosts(many + "\n" + many), 5000);
  });

  it("reads the screen settings, saves valid choices and refuses others", async () => {
    await withRoot(async (root) => {
      const settingsFile = join(root, "config", "settings.json");
      const settings = new Settings({ settingsFile, now: () => 42 });
      await settings.open();
      assert.deepEqual(settings.screenSettings(), { screenOffSeconds: 60, sleepAfterSeconds: 30, sleepBlocked: "", screenOffAuto: true, mode: "auto" });

      assert.deepEqual(await settings.setScreenOffSeconds(300), { screenOffSeconds: 300, sleepAfterSeconds: 30, sleepBlocked: "", screenOffAuto: false, mode: "auto" });
      assert.deepEqual(await settings.setDeviceMode("desktop"), { screenOffSeconds: 300, sleepAfterSeconds: 30, sleepBlocked: "", screenOffAuto: false, mode: "desktop" });
      const row = await settingModel.get("device");
      assert.deepEqual([row?.["screenOffSeconds"], row?.["mode"]], [300, "desktop"]);

      await assert.rejects(() => settings.setScreenOffSeconds(45), /screen off must be/);
      await assert.rejects(() => settings.setDeviceMode("tablet"), /mode must be/);
      assert.deepEqual(settings.screenSettings(), { screenOffSeconds: 300, sleepAfterSeconds: 30, sleepBlocked: "", screenOffAuto: false, mode: "desktop" }, "a refused change leaves the row as it was");

      await settingModel.edit("device", { screenOffSeconds: 45, mode: "tablet" });
      await new Promise((resolve) => setTimeout(resolve, 10));
      assert.deepEqual(settings.screenSettings(), { screenOffSeconds: 60, sleepAfterSeconds: 30, sleepBlocked: "", screenOffAuto: false, mode: "auto" }, "values outside the list fall back to the defaults");
    });
  });

  it("writes the sleep setting to the runtime file, and passes the helper's reason back", async () => {
    await withRoot(async (root) => {
      const runtime = join(root, "run", "carlos");
      const settings = new Settings({ settingsFile: join(root, "settings.json"), runtimeDir: runtime });
      await settings.open();
      assert.equal(readFileSync(join(runtime, "sleep-after"), "utf8").trim(), "30", "the helper's default until chosen");
      assert.equal(settings.screenSettings().sleepAfterSeconds, 30);
      assert.equal(settings.screenSettings().sleepBlocked, "");

      assert.equal((await settings.setSleepAfterSeconds(300)).sleepAfterSeconds, 300);
      assert.equal(readFileSync(join(runtime, "sleep-after"), "utf8").trim(), "300");
      assert.equal((await settingModel.get("device"))?.["sleepAfterSeconds"], 300);
      await assert.rejects(() => settings.setSleepAfterSeconds(45), /sleep after must be/);
      await settings.setSleepAfterSeconds(0);
      assert.equal(readFileSync(join(runtime, "sleep-after"), "utf8").trim(), "0", "never sleeps");

      const reason = "elogind does not allow suspend (AllowSuspend=no)";
      writeFileSync(join(runtime, "sleep-blocked"), reason + "\n");
      assert.equal(settings.screenSettings().sleepBlocked, reason);
      assert.equal((await settings.setSleepAfterSeconds(30)).sleepBlocked, reason);
      rmSync(join(runtime, "sleep-blocked"));
      assert.equal(settings.screenSettings().sleepBlocked, "");
    });
  });

  it("turns automatic sleep off and posts the notice when the last sleep never woke", async () => {
    await withRoot(async (root) => {
      const runtime = join(root, "run", "carlos");
      mkdirSync(runtime, { recursive: true });
      writeFileSync(join(runtime, "sleep-after"), "300\n");
      writeFileSync(join(runtime, "sleep-did-not-wake"), "1\n");
      const notices: string[] = [];
      const settings = new Settings({ settingsFile: join(root, "settings.json"), runtimeDir: runtime, notice: (text) => notices.push(text) });
      await settingModel.add({ id: "device", sleepAfterSeconds: 300 });
      await settings.open();
      assert.equal((await settingModel.get("device"))?.["sleepAfterSeconds"], 0);
      assert.equal(settings.screenSettings().sleepAfterSeconds, 0);
      assert.equal(readFileSync(join(runtime, "sleep-after"), "utf8").trim(), "0");
      assert.equal(existsSync(join(runtime, "sleep-did-not-wake")), false, "the flag is taken once");
      assert.deepEqual(notices, [SLEEP_DID_NOT_WAKE_NOTICE]);

      const again = new Settings({ settingsFile: join(root, "settings.json"), runtimeDir: runtime, notice: (text) => notices.push(text) });
      await again.open();
      assert.equal(notices.length, 1, "no notice on the next start");
    });
  });

  it("keeps the machine's own timeout until the person chooses one, and treats the old minute as its own", async () => {
    await withRoot(async (root) => {
      const settings = new Settings({ settingsFile: join(root, "settings.json") });
      await settings.open();
      assert.equal(settings.screenSettings().screenOffAuto, true, "a row with no choice follows the machine");
      assert.deepEqual(await settings.setScreenOffAuto(false), { screenOffSeconds: 60, sleepAfterSeconds: 30, sleepBlocked: "", screenOffAuto: false, mode: "auto" });
      assert.deepEqual(await settings.setScreenOffAuto(true), { screenOffSeconds: 60, sleepAfterSeconds: 30, sleepBlocked: "", screenOffAuto: true, mode: "auto" });
      assert.equal(isScreenOffAuto({}), true, "an empty row is automatic");
      assert.equal(isScreenOffAuto({ screenOffSeconds: 60 }), true, "the old default was never a choice");
      assert.equal(isScreenOffAuto({ screenOffSeconds: 300 }), false, "another value was a choice");
      assert.equal(isScreenOffAuto({ screenOffSeconds: 60, screenOffAuto: false }), false, "a saved choice stands");
      const old = join(root, "old-settings.json");
      writeFileSync(old, JSON.stringify({ screenOffSeconds: 60 }));
      assert.equal(readScreenSettings(old).screenOffAuto, true, "an old file's default minute is the machine's own");
      writeFileSync(old, JSON.stringify({ screenOffSeconds: 300 }));
      assert.equal(readScreenSettings(old).screenOffAuto, false, "an old file's other value was a choice");
    });
  });

  it("brings the old settings.json into the setting row once, kept as settings.json.bak", async () => {
    await withRoot(async (root) => {
      const settingsFile = join(root, "config", "settings.json");
      mkdirSync(join(root, "config"), { recursive: true });
      writeFileSync(settingsFile, JSON.stringify({ blocking: false, screenOffSeconds: 120, lockOn: "screen-off" }));
      assert.equal(readBlocking(settingsFile), false);
      assert.deepEqual(readScreenSettings(settingsFile), { screenOffSeconds: 120, sleepAfterSeconds: 30, sleepBlocked: "", screenOffAuto: false, mode: "auto" });
      const settings = new Settings({ settingsFile, now: () => 42 });
      await settings.open();
      assert.equal(settings.blocking(), false);
      assert.deepEqual(settings.screenSettings(), { screenOffSeconds: 120, sleepAfterSeconds: 30, sleepBlocked: "", screenOffAuto: false, mode: "auto" });
      assert.equal(existsSync(settingsFile), false);
      assert.equal(existsSync(settingsFile + ".bak"), true);
    });
  });

  it("reads a packaged carlOS's whole version, and an install already running as done", async () => {
    await withRoot(async (root) => {
      const osRelease = join(root, "os-release");
      writeFileSync(osRelease, 'ID=carlos\nNAME="carlOS"\nVERSION_ID="0.3.0"\nCARLOS_PACKAGE="0.3.0-r1"\n');
      const updateState = join(root, "run", "state.json");
      write(updateState, '{"state":"installed","available":"0.3.0-r1","checked":1,"message":"Restart to use it.","previous":"0.3.0-r0","changes":[]}\n');
      const settings = new Settings({ osRelease, updateState, requestsDir: join(root, "requests"), now: () => 1 });
      const running = settings.updates();
      assert.equal(running.current, "0.3.0-r1");
      assert.equal(running.state, "idle", "the installed version is the one running");
      assert.equal(running.available, "");
      assert.equal(running.server, "", "no repository named in this fixture");
      write(updateState, '{"state":"installed","available":"0.3.0-r2","checked":1,"message":"Restart to use it.","previous":"0.3.0-r1","changes":[]}\n');
      const waiting = settings.updates();
      assert.equal(waiting.state, "installed", "a newer version installed waits for the restart");
      assert.equal(waiting.available, "0.3.0-r2");
    });
  });

  it("offers the other packages when no carlos version is named, and settles an install that needs no restart", async () => {
    await withRoot(async (root) => {
      const osRelease = join(root, "os-release");
      writeFileSync(osRelease, 'ID=carlos\nVERSION_ID="0.3.0"\nCARLOS_PACKAGE="0.3.0-r1"\n');
      const updateState = join(root, "run", "state.json");
      const settings = new Settings({ osRelease, updateState, requestsDir: join(root, "requests"), now: () => 1 });
      const changes = [{ name: "musl", from: "1.2.5-r0", to: "1.2.5-r1" }];
      write(updateState, JSON.stringify({ state: "idle", available: "", checked: 1, message: "1 update is available.", previous: "", changes }));
      const checked = settings.updates();
      assert.equal(checked.state, "idle");
      assert.equal(checked.available, "", "the other packages have no carlOS version");
      assert.deepEqual(checked.changes, changes, "they are still offered");

      write(updateState, JSON.stringify({ state: "installed", available: "", checked: 2, message: "Updates installed.", previous: "", changes }));
      const after = settings.updates();
      assert.equal(after.state, "idle", "an install with no carlOS version is done");
      assert.equal(after.available, "");
      assert.deepEqual(after.changes, [], "and no longer offers the installed changes");

      write(updateState, JSON.stringify({ state: "installed", available: "0.3.0-r1", checked: 2, message: "Updates installed.", previous: "", changes }));
      const renamed = settings.updates();
      assert.equal(renamed.state, "idle", "an install writing the running carlOS version is done");
      assert.deepEqual(renamed.changes, []);
    });
  });

  it("keeps the restart flow when a package the session uses was installed", async () => {
    await withRoot(async (root) => {
      const osRelease = join(root, "os-release");
      writeFileSync(osRelease, 'ID=carlos\nVERSION_ID="0.3.0"\nCARLOS_PACKAGE="0.3.0-r1"\n');
      const updateState = join(root, "run", "state.json");
      const changes = [{ name: "chromium", from: "130", to: "131" }];
      write(updateState, JSON.stringify({ state: "installed", available: "", checked: 2, message: "Updates installed.", previous: "", changes }));
      const settings = new Settings({ osRelease, updateState, requestsDir: join(root, "requests"), now: () => 1 });
      const after = settings.updates();
      assert.equal(after.state, "installed", "the session restart is offered");
      assert.deepEqual(after.changes, changes);
    });
  });

  it("knows which packages need a restart", () => {
    assert.equal(needsRestart([{ name: "musl" }, { name: "carlos" }]), false);
    assert.equal(needsRestart([{ name: "chromium" }]), true);
    assert.equal(needsRestart([{ name: "mesa-vulkan" }]), true);
    assert.equal(needsRestart([{ name: "linux-postmarketos-qcom" }]), true);
    assert.equal(needsRestart([{ name: "linux-firmware-qcom" }]), true);
  });

  it("names carlOS's package repository as the server, and takes a check offering the running version as up to date", async () => {
    await withRoot(async (root) => {
      const osRelease = join(root, "os-release");
      writeFileSync(osRelease, 'ID=carlos\nVERSION_ID="0.3.0"\nCARLOS_PACKAGE="0.3.0-r1"\n');
      const repositories = join(root, "repositories");
      writeFileSync(repositories, "https://dl-cdn.alpinelinux.org/alpine/v3.24/main\nhttps://packages.trycarlos.dev/alpine/v3.24/carlos\n");
      const updateState = join(root, "run", "state.json");
      write(updateState, '{"state":"idle","available":"0.3.0-r1","checked":1,"message":"3 updates are available.","previous":"","changes":[{"name":"carlos","from":"0.3.0-r0","to":"0.3.0-r1"}]}\n');
      const settings = new Settings({ osRelease, updateState, repositories, transfersDir: join(root, "none"), requestsDir: join(root, "requests"), now: () => 1 });
      const updates = settings.updates();
      assert.equal(updates.server, "https://packages.trycarlos.dev/alpine/v3.24/carlos");
      assert.equal(updates.state, "idle");
      assert.equal(updates.available, "", "what it offered is what runs");
      assert.equal(updates.message, "");
      assert.deepEqual(updates.changes, []);
    });
  });

  it("knows the running carlOS from its start, not the os-release an install just replaced", async () => {
    await withRoot(async (root) => {
      const osRelease = join(root, "os-release");
      writeFileSync(osRelease, 'ID=carlos\nVERSION_ID="0.3.0"\nCARLOS_PACKAGE="0.3.0-r0"\n');
      const updateState = join(root, "run", "state.json");
      write(updateState, '{"state":"idle","available":"0.3.0-r1","checked":1,"message":"","previous":"","changes":[]}\n');
      const settings = new Settings({ osRelease, updateState, requestsDir: join(root, "requests"), now: () => 1 });
      assert.equal(settings.updates().current, "0.3.0-r0");
      writeFileSync(osRelease, 'ID=carlos\nVERSION_ID="0.3.0"\nCARLOS_PACKAGE="0.3.0-r1"\n');
      write(updateState, '{"state":"installed","available":"0.3.0-r1","checked":2,"message":"Restart to use them.","previous":"0.3.0-r0","changes":[]}\n');
      const after = settings.updates();
      assert.equal(after.current, "0.3.0-r0", "still the carlOS running until the restart");
      assert.equal(after.state, "installed", "so Restart now is offered");
    });
  });

  it("reads the update state, the server, the channel and the changes, and leaves requests for root", async () => {
    await withRoot(async (root) => {
      const osRelease = join(root, "os-release");
      writeFileSync(osRelease, 'NAME="carlOS"\nPRETTY_NAME="carlOS 20261120"\nIMAGE_VERSION="20261120"\n');
      const transfers = join(root, "sysupdate.d");
      mkdirSync(transfers, { recursive: true });
      writeFileSync(join(transfers, "10-uki.transfer"), "[Source]\nType=url-file\nPath=http://second.example/\n");
      writeFileSync(join(transfers, "05-store.transfer"), '[Source]\nPath="http://first.example/"\n');
      const repositories = join(root, "repositories");
      writeFileSync(repositories, "https://dl-cdn.alpinelinux.org/alpine/v3.24/main\nhttps://packages.trycarlos.dev/alpine/v3.24/carlos/testing\n");
      const updateState = join(root, "run", "state.json");
      write(
        updateState,
        '{"state":"installed","available":"0.2.1-r1","checked":1234,"message":"ready","previous":"0.2.0-r2","changes":[{"name":"carlos","from":"0.2.0-r2","to":"0.2.1-r1"},{"name":"musl","from":"1.2.5-r0","to":"1.2.5-r1"}]}\n',
      );
      const requestsDir = join(root, "requests");
      const settings = new Settings({ osRelease, transfersDir: transfers, updateState, requestsDir, repositories, now: () => 999 });
      const updates = settings.updates();
      assert.equal(updates.current, "20261120");
      assert.equal(updates.server, "http://first.example/");
      assert.equal(updates.available, "0.2.1-r1");
      assert.equal(updates.state, "installed");
      assert.equal(updates.message, "ready");
      assert.equal(updates.checked, 1234);
      assert.equal(updates.channel, "testing");
      assert.equal(updates.previous, "0.2.0-r2");
      assert.deepEqual(updates.changes, [
        { name: "carlos", from: "0.2.0-r2", to: "0.2.1-r1" },
        { name: "musl", from: "1.2.5-r0", to: "1.2.5-r1" },
      ]);

      const checking = settings.checkUpdates();
      assert.equal(checking.state, "checking");
      assert.equal(checking.message, "");
      assert.equal(readFileSync(join(requestsDir, "check"), "utf8"), "999\n");
      assert.equal(settings.updates().state, "installed", "the root's own state is untouched");

      const installing = settings.installUpdate();
      assert.equal(installing.state, "installing");
      assert.equal(readFileSync(join(requestsDir, "install"), "utf8"), "999\n");

      const rollingBack = settings.rollbackUpdate();
      assert.equal(rollingBack.state, "installing");
      assert.equal(readFileSync(join(requestsDir, "rollback"), "utf8"), "999\n");

      const testing = settings.setUpdateChannel("testing");
      assert.equal(testing.channel, "testing");
      assert.equal(readFileSync(join(requestsDir, "channel-testing"), "utf8"), "999\n");
      assert.throws(() => settings.setUpdateChannel("nightly"), /stable.*testing/);

      writeFileSync(repositories, "https://packages.trycarlos.dev/alpine/v3.24/carlos\n");
      assert.equal(settings.updates().channel, "stable");

      rmSync(updateState);
      assert.deepEqual(
        [settings.updates().state, settings.updates().available, settings.updates().checked],
        ["idle", "", 0],
      );
      assert.deepEqual(settings.updates().changes, []);
      assert.equal(settings.updates().previous, "");

      write(updateState, "{not json\n");
      assert.deepEqual(
        [settings.updates().state, settings.updates().available, settings.updates().changes],
        ["idle", "", []],
        "a malformed state file reads as idle",
      );
    });
  });

  it("fetches a release's notes from the repository and refuses a missing or oversized answer", async () => {
    await withRoot(async (root) => {
      const server = createServer((request, response) => {
        if (request.url === "/alpine/v3.24/carlos/notes/0.3.0.md") {
          response.writeHead(200, { "content-type": "text/markdown" });
          response.end("# carlOS 0.3.0\n\nA change.\n");
          return;
        }
        if (request.url === "/alpine/v3.24/carlos/notes/big.md") {
          response.writeHead(200, { "content-length": String(40 * 1024) });
          response.end("x".repeat(40 * 1024));
          return;
        }
        response.writeHead(404);
        response.end("not found");
      });
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
      const address = server.address();
      if (address === null || typeof address === "string") throw new Error("the test server did not listen");
      const base = "http://127.0.0.1:" + String(address.port) + "/alpine/v3.24/carlos";
      const repositories = join(root, "repositories");
      writeFileSync(repositories, base + "/testing\n");
      try {
        assert.equal(readUpdateRepository(repositories), base, "the channel's /testing is taken off");
        const settings = new Settings({ repositories });
        assert.equal(await settings.updateNotes("0.3.0"), "# carlOS 0.3.0\n\nA change.\n");
        assert.equal(await settings.updateNotes("0.3.0-r0"), "# carlOS 0.3.0\n\nA change.\n", "the package version finds its release's notes");
        assert.equal(await settings.updateNotes("0.2.0"), "", "an older release has no notes");
        assert.equal(await settings.updateNotes("big"), "", "more than 32 KB is refused");
        assert.equal(await settings.updateNotes("../secret"), "", "a version is a file name, not a path");
        const overridden = new Settings({ repositories: join(root, "missing"), updateNotesBase: base });
        assert.equal(await overridden.updateNotes("0.3.0"), "# carlOS 0.3.0\n\nA change.\n");
      } finally {
        await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
      }
    });
  });

  it("runs two network calls at once without one waiting for the other", async () => {
    await withRoot(async (root) => {
      const { net, resolv } = fakeNet(root);
      const slow: RunAsync = async (command, args) => {
        await delay(50);
        if (command === "networkctl") return result("", 1, "networkd is not running");
        if (command === "ip" && args.includes("addr")) return result(JSON.stringify([{ ifname: "eth0", addr_info: [{ family: "inet", local: "10.0.2.15", prefixlen: 24 }] }]));
        if (command === "ip" && args.includes("route")) return result(JSON.stringify([{ dst: "default", gateway: "10.0.2.2", dev: "eth0" }]));
        if (command === "resolvectl") return result("Global: 1.1.1.1\n");
        return result("", 1);
      };
      const settings = new Settings({ runAsync: slow, netRoot: net, resolvConf: resolv });
      const started = Date.now();
      const [first, second] = await Promise.all([settings.network(), settings.network()]);
      const elapsed = Date.now() - started;
      assert.deepEqual(first, second);
      assert.ok(elapsed < 180, "two concurrent calls took " + String(elapsed) + " ms, about one delay");
    });
  });

  it("describes the system in About, from os-release, meminfo, dm and the home", async () => {
    await withRoot(async (root) => {
      const osRelease = join(root, "os-release");
      writeFileSync(osRelease, 'NAME="carlOS"\nPRETTY_NAME="carlOS"\nIMAGE_VERSION="20261120"\n');
      const meminfo = join(root, "meminfo");
      writeFileSync(meminfo, "MemTotal:       16384000 kB\nMemFree:         1000000 kB\nMemAvailable:    8192000 kB\n");
      const sysBlock = join(root, "block");
      mkdirSync(join(sysBlock, "dm-0", "dm"), { recursive: true });
      writeFileSync(join(sysBlock, "dm-0", "dm", "name"), "usr\n");
      const home = join(root, "home");
      mkdirSync(home);
      const settings = new Settings({
        osRelease,
        meminfo,
        sysBlock,
        home,
        hostname: () => "carlos",
        kernel: () => "6.12.0",
        uptime: () => 123.5,
        storage: () => ({ total: 1000, free: 400 }),
      });
      const about = settings.about();
      assert.equal(about.name, "carlOS");
      assert.equal(about.version, "20261120");
      assert.equal(about.sealed, true);
      assert.equal(about.hostname, "carlos");
      assert.equal(about.kernel, "6.12.0");
      assert.equal(about.uptime, 123.5);
      assert.deepEqual(about.memory, { total: 16384000 * 1024, available: 8192000 * 1024 });
      assert.deepEqual(about.storage, { total: 1000, free: 400 });
    });
  });

  it("takes a packaged carlOS's version from os-release, and no other system's", async () => {
    await withRoot(async (root) => {
      const osRelease = join(root, "os-release");
      const about = () => new Settings({ osRelease, home: root, hostname: () => "carlos", kernel: () => "6.14.7", uptime: () => 1, storage: () => ({ total: 1, free: 1 }) }).about();
      writeFileSync(osRelease, 'NAME="carlOS"\nPRETTY_NAME="carlOS 0.1.5"\nID=carlos\nVERSION_ID="0.1.5"\n');
      assert.equal(about().version, "0.1.5");
      writeFileSync(osRelease, 'NAME="postmarketOS"\nPRETTY_NAME="postmarketOS v26.06"\nID="postmarketos"\nVERSION_ID="v26.06"\n');
      assert.equal(about().version, "");
    });
  });

  it("saves brightness and volume levels once, a second after the last change", async () => {
    await withRoot(async (root) => {
      const timers = new FakeTimers();
      const settings = new Settings({ settingsFile: join(root, "settings.json"), timers, now: () => timers.now });
      await settings.open();
      assert.equal(settings.brightnessLevel(), null, "absent until first set");
      assert.equal(settings.volumeLevel(), null, "absent until first set");

      settings.saveBrightness(10);
      timers.advance(600);
      settings.saveBrightness(25);
      timers.advance(999);
      await delay(20);
      assert.equal((await settingModel.get("device"))?.["brightness"] ?? null, null, "not written while the slider is moving");
      timers.advance(1);
      await delay(20);
      assert.equal((await settingModel.get("device"))?.["brightness"], 25, "written once a second after the last change");
      assert.equal(settings.brightnessLevel(), 25);

      settings.saveVolume(40);
      settings.saveVolume(75);
      timers.advance(999);
      await delay(20);
      assert.equal((await settingModel.get("device"))?.["volume"] ?? null, null);
      timers.advance(1);
      await delay(20);
      assert.equal((await settingModel.get("device"))?.["volume"], 75);
      assert.equal(settings.volumeLevel(), 75);
      assert.equal((await settingModel.get("device"))?.["brightness"], 25, "the other level is left alone");
    });
  });

  it("puts the saved brightness and volume back at start, only where the device is present", async () => {
    await withRoot(async (root) => {
      await settingModel.add({ id: "device", brightness: 35, volume: 70 });
      const backlightRoot = join(root, "backlight");
      mkdirSync(join(backlightRoot, "intel_backlight"), { recursive: true });
      writeFileSync(join(backlightRoot, "intel_backlight", "max_brightness"), "100\n");
      const brightnessFile = join(backlightRoot, "intel_backlight", "brightness");
      writeFileSync(brightnessFile, "80\n");
      let volume = 80;
      const calls: string[][] = [];
      const run: DeviceRun = async (command, args) => {
        calls.push([command, ...args]);
        if (command === "busctl" && args[0] === "call") {
          writeFileSync(brightnessFile, (args[args.length - 1] ?? "0") + "\n");
          return result("");
        }
        if (command === "wpctl" && args[0] === "get-volume") return result("Volume: " + String(volume / 100) + "\n");
        if (command === "wpctl" && args[0] === "set-volume") {
          volume = Math.round(Number(args[2]) * 100);
          return result("");
        }
        if (command === "pactl" && args[0] === "get-sink-volume") return result("", 1, "no pulseaudio");
        return result("", 1, "unexpected command");
      };
      const logs: string[] = [];
      const settings = new Settings({ settingsFile: join(root, "settings.json"), log: (text) => logs.push(text) });
      await settings.open();
      await settings.restoreLevels(new Devices({ run, backlightRoot }));
      assert.equal(readFileSync(brightnessFile, "utf8").trim(), "35");
      assert.equal(volume, 70);
      assert.deepEqual(logs, []);
      assert.ok(calls.some((call) => call[0] === "busctl" && call[5] === "SetBrightness" && call[call.length - 1] === "35"));
      assert.ok(calls.some((call) => call[0] === "wpctl" && call[1] === "set-volume" && call[3] === "0.7"));
    });
  });

  it("leaves absent devices alone at start and logs a failed restore without stopping the other", async () => {
    await withRoot(async (root) => {
      await settingModel.add({ id: "device", brightness: 35, volume: 70 });
      const backlightRoot = join(root, "backlight");
      mkdirSync(join(backlightRoot, "intel_backlight"), { recursive: true });
      writeFileSync(join(backlightRoot, "intel_backlight", "max_brightness"), "100\n");
      writeFileSync(join(backlightRoot, "intel_backlight", "brightness"), "80\n");
      let volume = 80;
      const calls: string[][] = [];
      const run: DeviceRun = async (command, args) => {
        calls.push([command, ...args]);
        if (command === "busctl") throw new Error("logind did not answer");
        if (command === "wpctl" && args[0] === "get-volume") return result("Volume: " + String(volume / 100) + "\n");
        if (command === "wpctl" && args[0] === "set-volume") {
          volume = Math.round(Number(args[2]) * 100);
          return result("");
        }
        if (command === "pactl" && args[0] === "get-sink-volume") return result("", 1, "no pulseaudio");
        return result("", 1, "unexpected command");
      };
      const logs: string[] = [];
      const settings = new Settings({ settingsFile: join(root, "settings.json"), log: (text) => logs.push(text) });
      await settings.open();
      await settings.restoreLevels(new Devices({ run, backlightRoot }));
      assert.equal(logs.length, 1);
      assert.match(logs[0] ?? "", /brightness.*logind did not answer/);
      assert.equal(volume, 70, "the volume is still restored after the brightness failed");

      const noneRun: DeviceRun = async (command, args) => {
        calls.push([command, ...args]);
        return result("", 1, "no device");
      };
      calls.length = 0;
      logs.length = 0;
      await settings.restoreLevels(new Devices({ run: noneRun, backlightRoot: join(root, "missing") }));
      assert.equal(calls.length, 3, "only the volume checks ran, no setter on an absent device");
      assert.equal(calls.some((call) => call[0] === "busctl"), false);
      assert.equal(calls.some((call) => call[0] === "wpctl" && call[1] === "set-volume"), false);
      assert.deepEqual(logs, []);
    });
  });

  it("exposes the settings service and reaches the module through it", async () => {
    await withRoot(async (root) => {
      const settings = new Settings({ settingsFile: join(root, "settings.json") });
      const service = settingsService(settings);
      assert.equal(service.name, "settings");
      assert.deepEqual(service.events, ["sleepNotice"]);
      assert.deepEqual(service.methods.map((entry) => entry.name), [
        "display",
        "setScale",
        "setMode",
        "screenSettings",
        "setScreenOffSeconds",
        "setSleepAfterSeconds",
        "setScreenOffAuto",
        "setDeviceMode",
        "updates",
        "updateNotes",
        "checkUpdates",
        "installUpdate",
        "rollbackUpdate",
        "setUpdateChannel",
        "about",
      ]);
      const privacy = await settings.setBlocking(false);
      assert.deepEqual(privacy, { ...settings.privacy(), blocking: false });
    });
  });
});
