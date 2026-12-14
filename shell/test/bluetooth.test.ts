import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Bluetooth, kindOfDevice, type BluetoothAgentControl } from "../src/bluetooth.ts";
import type { BusCall, BusMonitor, BusRead } from "../src/heart.ts";
import type { BluetoothState } from "../contract.ts";

const ADAPTER_PATH = "/org/bluez/hci0";
const HEADSET = "AC:80:0A:12:34:56";
const HEADSET_PATH = ADAPTER_PATH + "/dev_AC_80_0A_12_34_56";
const KEYBOARD = "D4:3A:2C:5B:6E:90";
const KEYBOARD_PATH = ADAPTER_PATH + "/dev_D4_3A_2C_5B_6E_90";
const HEART = "C8:1F:2A:3B:4C:5D";
const HEART_PATH = ADAPTER_PATH + "/dev_C8_1F_2A_3B_4C_5D";
const SPEAKER = "F1:2A:3B:4C:5D:6E";
const SPEAKER_PATH = ADAPTER_PATH + "/dev_F1_2A_3B_4C_5D_6E";

const prop = (type: string, data: unknown): Record<string, unknown> => ({ type, data });

interface Objects {
  [path: string]: Record<string, unknown>;
}

const interfaceProps = (objects: Objects, path: string, iface: string): Record<string, unknown> | undefined => {
  const value = objects[path]?.[iface];
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
};

const adapterProps = (objects: Objects): Record<string, unknown> | undefined => interfaceProps(objects, ADAPTER_PATH, "org.bluez.Adapter1");

const objectsWith = (): Objects => ({
  [ADAPTER_PATH]: {
    "org.bluez.Adapter1": {
      Address: prop("s", "00:00:00:00:00:00"),
      Name: prop("s", "carlOS"),
      Alias: prop("s", "carlOS"),
      Powered: prop("b", true),
    },
  },
  [HEADSET_PATH]: {
    "org.bluez.Device1": {
      Address: prop("s", HEADSET),
      Alias: prop("s", "Sony WH-1000XM4"),
      Icon: prop("s", "audio-headset"),
      Paired: prop("b", true),
      Connected: prop("b", true),
      RSSI: prop("n", -52),
    },
    "org.bluez.Battery1": { Percentage: prop("y", 80) },
  },
  [KEYBOARD_PATH]: {
    "org.bluez.Device1": {
      Address: prop("s", KEYBOARD),
      Name: prop("s", "Keychron K2"),
      Icon: prop("s", "input-keyboard"),
      Paired: prop("b", true),
      Connected: prop("b", false),
    },
  },
  [HEART_PATH]: {
    "org.bluez.Device1": {
      Address: prop("s", HEART),
      Name: prop("s", "Polar H10"),
      UUIDs: prop("as", ["0000180d-0000-1000-8000-00805f9b34fb"]),
      Paired: prop("b", false),
      Connected: prop("b", false),
      RSSI: prop("n", -70),
    },
    "org.bluez.Battery1": { Percentage: prop("y", 64) },
  },
  [SPEAKER_PATH]: {
    "org.bluez.Device1": {
      Address: prop("s", SPEAKER),
      Name: prop("s", "JBL Flip 6"),
      Icon: prop("s", "audio-card"),
      Paired: prop("b", false),
      Connected: prop("b", false),
      RSSI: prop("n", -61),
    },
  },
});

interface Call {
  path: string;
  iface: string;
  method: string;
  args: string[];
  timeout: number | undefined;
}

class FakeBus {
  objects: Objects = objectsWith();
  offline = false;
  poweredTimeouts = 0;
  failPoweredWith = "";
  /** Methods that are killed at their timeout, as busctl would answer. */
  timeouts = new Set<string>();
  listener: (() => void) | null = null;
  calls: Call[] = [];
  call: BusCall;
  read: BusRead;
  monitor: BusMonitor;

  constructor() {
    this.call = async (_service, path, iface, method, _signature, args, timeout) => {
      this.calls.push({ path, iface, method, args, timeout });
      if (this.offline) return { ok: false, data: null, error: "Call failed: org.freedesktop.DBus.Error.ServiceUnknown: org.bluez was not provided" };
      if (this.timeouts.has(method)) return { ok: false, data: null, error: "", timedOut: true };
      if (method === "GetManagedObjects") return { ok: true, data: [this.objects], error: "" };
      if (method === "Set") {
        const key = args[1] ?? "";
        const value = args[3] ?? "";
        if (key === "Powered") {
          if (this.poweredTimeouts > 0) {
            this.poweredTimeouts -= 1;
            return { ok: false, data: null, error: "", timedOut: true };
          }
          if (this.failPoweredWith.length > 0) return { ok: false, data: null, error: this.failPoweredWith };
        }
        const adapter = interfaceProps(this.objects, path, "org.bluez.Adapter1");
        if (adapter !== undefined) {
          if (key === "Powered") adapter["Powered"] = prop("b", value === "true");
          if (key === "Alias") adapter["Alias"] = prop("s", value);
          if (key === "Pairable") adapter["Pairable"] = prop("b", value === "true");
          if (key === "Discoverable") adapter["Discoverable"] = prop("b", value === "true");
        }
        const device = interfaceProps(this.objects, path, "org.bluez.Device1");
        if (device !== undefined && key === "Trusted") device["Trusted"] = prop("b", value === "true");
      }
      return { ok: true, data: null, error: "" };
    };
    this.read = async () => {
      if (this.offline) return { ok: false, data: null, error: "Call failed: org.freedesktop.DBus.Error.ServiceUnknown: org.bluez was not provided" };
      return { ok: true, data: this.objects, error: "" };
    };
    this.monitor = (signal) => {
      this.listener = signal;
      return () => {
        this.listener = null;
      };
    };
  }

  setDiscovering(on: boolean): void {
    const adapter = adapterProps(this.objects);
    if (adapter !== undefined) adapter["Discovering"] = prop("b", on);
  }

  fire(): void {
    if (this.listener !== null) this.listener();
  }

  count(iface: string, method: string): number {
    return this.calls.filter((call) => call.iface === iface && call.method === method).length;
  }
}

class FakeAgent implements BluetoothAgentControl {
  started = 0;
  stopped = 0;
  scanStarts: Array<[string, string[] | undefined]> = [];
  scanStops = 0;
  answers: Array<[string, boolean, string | undefined]> = [];
  private bus: FakeBus | null;

  constructor(bus: FakeBus | null = null) {
    this.bus = bus;
  }

  start(): void {
    this.started += 1;
  }

  stop(): void {
    this.stopped += 1;
    if (this.bus !== null) this.bus.setDiscovering(false);
  }

  answer(askId: string, accept: boolean, pin?: string): boolean {
    this.answers.push([askId, accept, pin]);
    return true;
  }

  scanStart(transport: "auto" | "le", uuids?: string[]): boolean {
    this.scanStarts.push([transport, uuids]);
    if (this.bus !== null) this.bus.setDiscovering(true);
    return true;
  }

  scanStop(): boolean {
    this.scanStops += 1;
    if (this.bus !== null) this.bus.setDiscovering(false);
    return true;
  }
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 8; i += 1) await new Promise<void>((resolve) => setImmediate(resolve));
};

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const deviceOf = (state: BluetoothState, id: string) => state.devices.find((device) => device.id === id);

describe("the Bluetooth device kinds", () => {
  it("reads the icon and then the service UUIDs", () => {
    assert.equal(kindOfDevice({ Icon: prop("s", "audio-headset") }), "headset");
    assert.equal(kindOfDevice({ Icon: prop("s", "audio-card") }), "speaker");
    assert.equal(kindOfDevice({ Icon: prop("s", "input-keyboard") }), "keyboard");
    assert.equal(kindOfDevice({ Icon: prop("s", "input-mouse") }), "mouse");
    assert.equal(kindOfDevice({ Icon: prop("s", "phone") }), "phone");
    assert.equal(kindOfDevice({ UUIDs: prop("as", ["0000180d-0000-1000-8000-00805f9b34fb"]) }), "heart");
    assert.equal(kindOfDevice({ UUIDs: prop("as", ["00001812-0000-1000-8000-00805f9b34fb"]) }), "keyboard");
    assert.equal(kindOfDevice({ UUIDs: prop("as", ["0000110b-0000-1000-8000-00805f9b34fb"]) }), "speaker");
    assert.equal(kindOfDevice({}), "other");
  });
});

describe("the system's Bluetooth", () => {
  it("reads the adapter and every device under it, with battery and no RSSI when not scanning", async () => {
    const bus = new FakeBus();
    const agent = new FakeAgent(bus);
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent });
    const state = await bluetooth.state();
    assert.equal(state.available, true);
    assert.equal(state.powered, true);
    assert.equal(state.name, "carlOS");
    assert.equal(state.scanning, false);
    assert.equal(state.devices.length, 4);
    assert.deepEqual(deviceOf(state, HEADSET), {
      id: HEADSET,
      name: "Sony WH-1000XM4",
      kind: "headset",
      paired: true,
      connected: true,
      battery: 80,
      rssi: null,
    });
    assert.equal(deviceOf(state, KEYBOARD)?.kind, "keyboard");
    assert.equal(deviceOf(state, HEART)?.kind, "heart");
    assert.equal(deviceOf(state, HEART)?.battery, 64);
    assert.equal(deviceOf(state, SPEAKER)?.kind, "speaker");
    assert.equal(agent.started, 1, "the agent runs while Bluetooth is powered");
  });

  it("answers unavailable and a plain reason on a machine without BlueZ", async () => {
    const bus = new FakeBus();
    bus.offline = true;
    const agent = new FakeAgent(bus);
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent });
    assert.deepEqual(await bluetooth.state(), { available: false, powered: false, name: "", scanning: false, devices: [] });
    assert.deepEqual(await bluetooth.setPowered(true), { ok: false, reason: "Bluetooth is not available", state: await bluetooth.state() });
    const setName = await bluetooth.setName("carlOS");
    assert.equal(setName.ok, false);
    assert.equal(setName.reason, "Bluetooth is not available");
    const scan = await bluetooth.scan(true);
    assert.equal(scan.ok, false);
    assert.equal(scan.reason, "Bluetooth is not available");
    for (const result of [await bluetooth.pair(HEADSET), await bluetooth.connect(HEADSET), await bluetooth.disconnect(HEADSET), await bluetooth.forget(HEADSET)]) {
      assert.deepEqual(result, { ok: false, reason: "Bluetooth is not available" });
    }
    assert.equal(agent.started, 0);
  });

  it("pushes the state on a BlueZ change, and only when it changed", async () => {
    const bus = new FakeBus();
    const events: Array<{ name: string; value: unknown }> = [];
    const bluetooth = new Bluetooth({
      call: bus.call,
      read: bus.read,
      monitor: bus.monitor,
      agent: new FakeAgent(bus),
      emit: (name, value) => events.push({ name, value }),
    });
    await bluetooth.state();
    assert.equal(events.filter((event) => event.name === "bluetoothState").length, 1);
    const adapter = adapterProps(bus.objects);
    assert.ok(adapter !== undefined);
    adapter["Alias"] = prop("s", "My phone");
    bus.fire();
    await flush();
    const states = events.filter((event) => event.name === "bluetoothState").map((event) => event.value as BluetoothState);
    assert.equal(states.length, 2);
    assert.equal(states[1]?.name, "My phone");
    bus.fire();
    await flush();
    assert.equal(events.filter((event) => event.name === "bluetoothState").length, 2, "an unchanged state is not sent again");
  });

  it("sets the adapter's name", async () => {
    const bus = new FakeBus();
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent: new FakeAgent(bus) });
    const result = await bluetooth.setName("Alan's phone");
    assert.equal(result.ok, true);
    assert.equal(result.state.name, "Alan's phone");
    const empty = await bluetooth.setName("   ");
    assert.equal(empty.ok, false);
    assert.equal(empty.reason, "a name is needed");
  });

  it("retries one power timeout, then says the chip did not answer", async () => {
    const bus = new FakeBus();
    const adapter = adapterProps(bus.objects);
    assert.ok(adapter !== undefined);
    adapter["Powered"] = prop("b", false);
    bus.poweredTimeouts = 1;
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent: new FakeAgent(bus) });
    const retried = await bluetooth.setPowered(true);
    assert.equal(retried.ok, true);
    assert.equal(retried.state.powered, true);
    assert.equal(bus.count("org.freedesktop.DBus.Properties", "Set") >= 2, true);

    const second = new FakeBus();
    const secondAdapter = adapterProps(second.objects);
    assert.ok(secondAdapter !== undefined);
    secondAdapter["Powered"] = prop("b", false);
    second.poweredTimeouts = 2;
    const again = new Bluetooth({ call: second.call, read: second.read, monitor: second.monitor, agent: new FakeAgent(second) });
    const failed = await again.setPowered(true);
    assert.equal(failed.ok, false);
    assert.equal(failed.reason, "the Bluetooth chip did not answer");
  });

  it("starts and stops the agent with power", async () => {
    const bus = new FakeBus();
    const agent = new FakeAgent(bus);
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent });
    await bluetooth.state();
    assert.equal(agent.started, 1);
    const off = await bluetooth.setPowered(false);
    assert.equal(off.ok, true);
    assert.equal(off.state.powered, false);
    assert.equal(agent.stopped >= 1, true);
    const on = await bluetooth.setPowered(true);
    assert.equal(on.ok, true);
    assert.equal(agent.started >= 2, true);
  });

  it("scans with Pairable and Discoverable on, shows RSSI, and stops itself", async () => {
    const bus = new FakeBus();
    const agent = new FakeAgent(bus);
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent, scanMs: 10 });
    const started = await bluetooth.scan(true);
    assert.equal(started.ok, true);
    assert.equal(started.state.scanning, true);
    assert.equal(deviceOf(started.state, SPEAKER)?.rssi, -61);
    assert.equal(deviceOf(started.state, HEADSET)?.rssi, -52, "every device shows its signal while scanning");
    const sets = bus.calls.filter((call) => call.method === "Set");
    assert.equal(sets.some((call) => call.args[1] === "Pairable" && call.args[3] === "true"), true);
    assert.equal(sets.some((call) => call.args[1] === "Discoverable" && call.args[3] === "true"), true);
    assert.deepEqual(agent.scanStarts, [["auto", undefined]], "the system scan asks bluetoothctl for both transports");
    assert.equal(bus.count("org.bluez.Adapter1", "StartDiscovery"), 0, "no discovery call goes through busctl");

    await wait(40);
    assert.equal(agent.scanStops, 1, "the scan is stopped through bluetoothctl");
    assert.equal(bus.count("org.bluez.Adapter1", "StopDiscovery"), 0);
    const offs = bus.calls.filter((call) => call.method === "Set" && call.args[1] === "Pairable");
    assert.equal(offs.at(-1)?.args[3], "false");
  });

  it("pairs then trusts, connects, disconnects and forgets by address", async () => {
    const bus = new FakeBus();
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent: new FakeAgent(bus) });
    assert.deepEqual(await bluetooth.pair(HEADSET.toLowerCase()), { ok: true, reason: "" });
    assert.equal(bus.calls.some((call) => call.iface === "org.bluez.Device1" && call.method === "Pair" && call.path === HEADSET_PATH), true);
    assert.equal(bus.calls.some((call) => call.method === "Set" && call.path === HEADSET_PATH && call.args[1] === "Trusted" && call.args[3] === "true"), true);
    assert.deepEqual(await bluetooth.connect(KEYBOARD), { ok: true, reason: "" });
    assert.equal(bus.calls.some((call) => call.method === "Connect" && call.path === KEYBOARD_PATH), true);
    assert.deepEqual(await bluetooth.disconnect(HEADSET), { ok: true, reason: "" });
    assert.equal(bus.calls.some((call) => call.method === "Disconnect" && call.path === HEADSET_PATH), true);
    assert.deepEqual(await bluetooth.forget(KEYBOARD), { ok: true, reason: "" });
    const removed = bus.calls.find((call) => call.method === "RemoveDevice");
    assert.equal(removed?.path, ADAPTER_PATH);
    assert.deepEqual(removed?.args, [KEYBOARD_PATH]);
  });

  it("gives each call its own timeout and words a timeout with the device's name", async () => {
    const bus = new FakeBus();
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent: new FakeAgent(bus) });
    bus.timeouts.add("Pair");
    const pair = await bluetooth.pair(HEADSET);
    assert.deepEqual(pair, { ok: false, reason: "Sony WH-1000XM4 did not answer in time" });
    assert.equal(bus.calls.find((call) => call.method === "Pair")?.timeout, 60000);

    bus.timeouts.add("Connect");
    const unconnected = interfaceProps(bus.objects, HEADSET_PATH, "org.bluez.Device1");
    if (unconnected !== undefined) unconnected["Connected"] = prop("b", false);
    const connect = await bluetooth.connect(HEADSET);
    assert.deepEqual(connect, { ok: false, reason: "Sony WH-1000XM4 did not answer in time" });
    assert.equal(bus.calls.find((call) => call.method === "Connect" && call.path === HEADSET_PATH)?.timeout, 30000);

    const disconnect = await bluetooth.disconnect(HEADSET);
    assert.equal(disconnect.ok, true);
    assert.equal(bus.calls.find((call) => call.method === "Disconnect")?.timeout, 15000);

    const forget = await bluetooth.forget(KEYBOARD);
    assert.equal(forget.ok, true);
    assert.equal(bus.calls.find((call) => call.method === "RemoveDevice")?.timeout, 5000);

    await bluetooth.setName("carlOS 2");
    const set = bus.calls.find((call) => call.method === "Set");
    assert.equal(set?.timeout, 5000, "property sets keep their five seconds");
  });

  it("answers a Connect that timed out as connected when BlueZ holds the device connected (a phone's profiles that never answer)", async () => {
    const bus = new FakeBus();
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent: new FakeAgent(bus) });
    bus.timeouts.add("Connect");
    const headset = interfaceProps(bus.objects, HEADSET_PATH, "org.bluez.Device1");
    assert.ok(headset !== undefined);
    headset["Connected"] = prop("b", true);
    assert.deepEqual(await bluetooth.connect(HEADSET), { ok: true, reason: "" });
  });

  it("connecting after pairing answers a failed connect as a good pairing", async () => {
    const bus = new FakeBus();
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent: new FakeAgent(bus) });
    bus.timeouts.add("Connect");
    const lines: string[] = [];
    const original = process.stderr.write;
    process.stderr.write = ((text: string) => {
      lines.push(text);
      return true;
    }) as typeof process.stderr.write;
    try {
      assert.deepEqual(await bluetooth.pair(HEADSET), { ok: true, reason: "" });
    } finally {
      process.stderr.write = original;
    }
    assert.equal(bus.calls.some((call) => call.method === "Pair" && call.path === HEADSET_PATH), true);
    assert.equal(bus.calls.some((call) => call.method === "Set" && call.args[1] === "Trusted" && call.args[3] === "true"), true);
    assert.equal(lines.some((line) => line.includes("connecting after pairing failed")), true);
  });

  it("connects a device after pairing when its kind is one that does, not a heart sensor", async () => {
    const bus = new FakeBus();
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent: new FakeAgent(bus) });
    assert.deepEqual(await bluetooth.pair(HEADSET), { ok: true, reason: "" });
    assert.equal(bus.calls.some((call) => call.method === "Connect" && call.path === HEADSET_PATH), true);
    bus.calls = [];
    assert.deepEqual(await bluetooth.pair(HEART), { ok: true, reason: "" });
    assert.equal(bus.calls.some((call) => call.method === "Connect" && call.path === HEART_PATH), false);
  });

  it("forwards an answer to the agent", async () => {
    const bus = new FakeBus();
    const agent = new FakeAgent(bus);
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent });
    bluetooth.answer("bt-1", true, "123456");
    assert.deepEqual(agent.answers, [["bt-1", true, "123456"]]);
  });

  it("stops the agent, the scan and the monitor on stop", async () => {
    const bus = new FakeBus();
    const agent = new FakeAgent(bus);
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent, scanMs: 1000 });
    await bluetooth.scan(true);
    assert.notEqual(bus.listener, null);
    bluetooth.stop();
    assert.equal(agent.stopped, 1);
    assert.equal(bus.listener, null);
    await wait(10);
    assert.equal(agent.scanStops, 1);
    assert.equal(bus.count("org.bluez.Adapter1", "StopDiscovery"), 0);
  });

  it("gives BlueZ's default name the machine's hostname once", async () => {
    const bus = new FakeBus();
    const adapter = adapterProps(bus.objects);
    assert.ok(adapter !== undefined);
    adapter["Alias"] = prop("s", "BlueZ 5.86");
    adapter["Name"] = prop("s", "BlueZ 5.86");
    const agent = new FakeAgent(bus);
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent });
    const state = await bluetooth.state();
    assert.notEqual(state.name, "BlueZ 5.86");
    assert.equal((adapter["Alias"] as Record<string, unknown>)["data"], state.name);
    const aliases = bus.calls.filter((call) => call.method === "Set" && call.args[1] === "Alias");
    assert.equal(aliases.length, 1, "the name is set once");
    await bluetooth.state();
    assert.equal(bus.calls.filter((call) => call.method === "Set" && call.args[1] === "Alias").length, 1);
  });

  it("keeps the last good state when a read fails, and does not repeat the journal line", async () => {
    const bus = new FakeBus();
    const bluetooth = new Bluetooth({ call: bus.call, read: bus.read, monitor: bus.monitor, agent: new FakeAgent(bus) });
    const good = await bluetooth.state();
    assert.equal(good.available, true);
    const lines: string[] = [];
    const original = process.stderr.write;
    process.stderr.write = ((text: string) => {
      lines.push(text);
      return true;
    }) as typeof process.stderr.write;
    try {
      bus.offline = true;
      const failed = await bluetooth.state();
      assert.equal(failed.available, true, "a failed read keeps the last good state");
      assert.equal(failed.devices.length, good.devices.length);
      await bluetooth.state();
    } finally {
      process.stderr.write = original;
    }
    const ours = lines.filter((line) => line.startsWith("carlos-shell: bluetooth:"));
    assert.equal(ours.length, 1, "the same failure in a row is written once");
    assert.match(ours[0] ?? "", /reading BlueZ failed/);
  });
});
