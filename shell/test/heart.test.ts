import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Heart, parseHeartRate, type BusCall, type BusMonitor, type BusRead, type ScanSession, type HeartWorkout, plainError } from "../src/heart.ts";
import { BluetoothGatt } from "../src/bluetooth-gatt.ts";
import type { HeartRateEvent } from "../contract.ts";

const HEART = "0000180d-0000-1000-8000-00805f9b34fb";
const MEASURE = "00002a37-0000-1000-8000-00805f9b34fb";
const POLAR = "C8:1F:2A:3B:4C:5D";
const POLAR_PATH = "/org/bluez/hci0/dev_C8_1F_2A_3B_4C_5D";
const CHARACTERISTIC_PATH = POLAR_PATH + "/service000d/char000e";

const prop = (type: string, data: unknown): Record<string, unknown> => ({ type, data });

interface Objects {
  [path: string]: Record<string, unknown>;
}

const objectsWith = (value: number[], connected = true): Objects => ({
  "/org/bluez/hci0": { "org.bluez.Adapter1": {} },
  [POLAR_PATH]: {
    "org.bluez.Device1": {
      Address: prop("s", POLAR),
      Name: prop("s", "Polar H10"),
      RSSI: prop("n", -58),
      Paired: prop("b", false),
      Connected: prop("b", connected),
      ServicesResolved: prop("b", connected),
      UUIDs: prop("as", [HEART]),
    },
    "org.bluez.Battery1": { Percentage: prop("y", 82) },
  },
  [POLAR_PATH + "/service000d"]: {
    "org.bluez.GattService1": { UUID: prop("s", HEART) },
  },
  [CHARACTERISTIC_PATH]: {
    "org.bluez.GattCharacteristic1": { UUID: prop("s", MEASURE), Value: prop("ay", value) },
  },
});

const setValue = (objects: Objects, value: number[]): void => {
  const object = objects[CHARACTERISTIC_PATH];
  if (object === undefined) return;
  const characteristic = object["org.bluez.GattCharacteristic1"];
  if (typeof characteristic !== "object" || characteristic === null || Array.isArray(characteristic)) return;
  (characteristic as Record<string, unknown>)["Value"] = prop("ay", value);
};

class FakeBus {
  objects: Objects = objectsWith([0x00, 72]);
  offline = false;
  listener: (() => void) | null = null;
  calls: string[] = [];
  call: BusCall;
  read: BusRead;
  monitor: BusMonitor;

  constructor() {
    this.call = async (_service, _path, iface, method) => {
      this.calls.push(iface + "." + method);
      if (this.offline) return { ok: false, data: null, error: "Call failed: org.freedesktop.DBus.Error.ServiceUnknown: org.bluez was not provided" };
      if (method === "GetManagedObjects") return { ok: true, data: [this.objects], error: "" };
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

  fire(): void {
    if (this.listener !== null) this.listener();
  }
}

const flush = async (): Promise<void> => {
  for (let i = 0; i < 8; i += 1) await new Promise<void>((resolve) => setImmediate(resolve));
};

const withDir = async (run: (dir: string) => Promise<void>): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "os-heart-"));
  const dir = join(root, "state");
  mkdirSync(dir, { recursive: true });
  try {
    await run(dir);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

describe("the heart rate measurement parser", () => {
  it("reads an 8-bit value and no contact when the sensor does not support it", () => {
    assert.deepEqual(parseHeartRate([0x00, 72]), { bpm: 72, contact: null, rr: [] });
  });

  it("reads a 16-bit value", () => {
    assert.deepEqual(parseHeartRate([0x01, 0x2c, 0x01]), { bpm: 300, contact: null, rr: [] });
  });

  it("reads the contact bits: supported and detected, and supported and not", () => {
    assert.deepEqual(parseHeartRate([0x06, 80]), { bpm: 80, contact: true, rr: [] });
    assert.deepEqual(parseHeartRate([0x04, 80]), { bpm: 80, contact: false, rr: [] });
  });

  it("skips energy expended when it is present", () => {
    assert.deepEqual(parseHeartRate([0x08, 70, 0x10, 0x00]), { bpm: 70, contact: null, rr: [] });
  });

  it("reads RR intervals in 1/1024 s", () => {
    assert.deepEqual(parseHeartRate([0x10, 60, 0x00, 0x04, 0x00, 0x02]), { bpm: 60, contact: null, rr: [1, 0.5] });
  });

  it("reads a notification with every flag set", () => {
    assert.deepEqual(parseHeartRate([0x1f, 0x2c, 0x01, 0x10, 0x00, 0x00, 0x04]), { bpm: 300, contact: true, rr: [1] });
  });

  it("answers null for malformed data", () => {
    assert.equal(parseHeartRate([]), null);
    assert.equal(parseHeartRate([0x00]), null, "flags without a value");
    assert.equal(parseHeartRate([0x01, 0x2c]), null, "a 16-bit value missing its second byte");
    assert.equal(parseHeartRate([0x08, 0x50, 0x00]), null, "energy expended missing its second byte");
    assert.equal(parseHeartRate([0x00, 0x50, 0x00]), null, "an unread trailing byte");
    assert.equal(parseHeartRate([0x10, 60, 0x00]), null, "an odd RR interval");
    assert.equal(parseHeartRate([0x00, 300]), null, "a value that is not a byte");
    assert.equal(parseHeartRate([0x00, -1]), null, "a negative byte");
  });
});

class FakeSession implements ScanSession {
  started = 0;
  starts: Array<[string, string[] | undefined]> = [];
  stops = 0;

  start(): void {
    this.started += 1;
  }

  scanStart(transport: "auto" | "le", uuids?: string[]): boolean {
    this.starts.push([transport, uuids]);
    return true;
  }

  scanStop(): boolean {
    this.stops += 1;
    return true;
  }
}

describe("heart-rate sensors", () => {
  it("scans LE-only through the shared bluetoothctl session when it is given one", async () => {
    await withDir(async (dir) => {
      const bus = new FakeBus();
      const session = new FakeSession();
      let clock = 0;
      const heart = new Heart({ dir, session, call: bus.call, read: bus.read, monitor: bus.monitor, now: () => (clock += 600) });
      const devices = await heart.scan(1);
      assert.equal(devices.length, 1);
      assert.equal(session.started, 1);
      assert.deepEqual(session.starts, [["le", [HEART]]]);
      assert.equal(session.stops, 1);
      assert.equal(bus.calls.includes("org.bluez.Adapter1.StartDiscovery"), false, "the session owns discovery");
    });
  });

  it("answers empty and a plain reason on a machine without BlueZ", async () => {
    await withDir(async (dir) => {
      const bus = new FakeBus();
      bus.offline = true;
      const heart = new Heart({ dir, call: bus.call, read: bus.read, monitor: bus.monitor });
      assert.deepEqual(await heart.scan(1), []);
      assert.deepEqual(await heart.connect("fitness", POLAR), { ok: false, reason: "Bluetooth is not available" });
      assert.equal(await heart.disconnect(POLAR), false);
    });
  });

  it("owns a device for the app that connected it first", async () => {
    await withDir(async (dir) => {
      const bus = new FakeBus();
      const heart = new Heart({ dir, call: bus.call, read: bus.read, monitor: bus.monitor, now: () => 1000 });
      assert.deepEqual(await heart.connect("fitness", POLAR), { ok: true, reason: "" });
      const gatt = new BluetoothGatt({ dir, call: bus.call, read: bus.read, monitor: bus.monitor });
      const grants = await gatt.granted("fitness");
      assert.equal(grants[0]?.services.includes(HEART), true, "the heart rate service is granted");
      const refused = await heart.connect("runs", POLAR);
      assert.equal(refused.ok, false);
      assert.equal(refused.reason, POLAR + " belongs to fitness");
      const owned = await heart.devices("fitness");
      assert.equal(owned.length, 1);
      assert.equal(owned[0]?.id, POLAR);
      assert.equal(owned[0]?.name, "Polar H10");
      assert.equal(owned[0]?.battery, 82);
      assert.equal(owned[0]?.connected, true);
      assert.deepEqual(await heart.devices("runs"), []);
    });
  });

  it("turns a PropertiesChanged value into a heartRate event and a workout reading", async () => {
    await withDir(async (dir) => {
      const bus = new FakeBus();
      const notes: Array<[number, number]> = [];
      const workout: HeartWorkout = {
        state: () => ({ app: "fitness" }),
        noteHeart: (at, bpm) => notes.push([at, bpm]),
      };
      const events: Array<{ name: string; value: unknown }> = [];
      let now = 5000;
      const heart = new Heart({
        dir,
        workout,
        call: bus.call,
        read: bus.read,
        monitor: bus.monitor,
        now: () => now,
        emit: (name, value) => events.push({ name, value }),
      });

      assert.deepEqual(await heart.connect("fitness", POLAR), { ok: true, reason: "" });
      assert.notEqual(bus.listener, null, "connecting starts the property monitor");

      now = 6000;
      setValue(bus.objects, [0x06, 150]);
      bus.fire();
      await flush();

      const rates = events.filter((event) => event.name === "heartRate").map((event) => event.value as HeartRateEvent);
      assert.equal(rates.length, 1);
      assert.deepEqual(rates[0], { device: POLAR, app: "fitness", at: 6000, bpm: 150, rr: [], contact: true });
      assert.deepEqual(notes, [[6000, 150]]);

      bus.fire();
      await flush();
      assert.equal(events.filter((event) => event.name === "heartRate").length, 1, "the same bytes are not repeated");

      now = 7000;
      setValue(bus.objects, [0x10, 60, 0x00, 0x04]);
      bus.fire();
      await flush();
      const latest = events.filter((event) => event.name === "heartRate").at(-1)?.value as HeartRateEvent;
      assert.equal(latest.bpm, 60);
      assert.deepEqual(latest.rr, [1]);
      assert.deepEqual(notes, [[6000, 150], [7000, 60]]);
    });
  });

  it("does not send a reading to a workout of another app", async () => {
    await withDir(async (dir) => {
      const bus = new FakeBus();
      const notes: Array<[number, number]> = [];
      const workout: HeartWorkout = {
        state: () => ({ app: "runs" }),
        noteHeart: (at, bpm) => notes.push([at, bpm]),
      };
      const heart = new Heart({ dir, workout, call: bus.call, read: bus.read, monitor: bus.monitor, now: () => 1000 });
      await heart.connect("fitness", POLAR);
      setValue(bus.objects, [0x00, 140]);
      bus.fire();
      await flush();
      assert.deepEqual(notes, []);
    });
  });
});

describe("plainError", () => {
  it("names BlueZ's common failures in plain words", () => {
    assert.equal(plainError("Page Timeout"), "the device did not answer: is it on, near and ready to pair?");
    assert.equal(plainError("Authentication Canceled"), "the pairing was cancelled on the device");
    assert.equal(plainError("org.bluez.Error.AuthenticationRejected: Authentication Rejected"), "the device refused to pair");
    assert.equal(plainError('Method "Pair" with signature "" on interface "org.bluez.Device1" doesn\'t exist'), "the device is no longer in reach: look for it again");
    assert.equal(plainError("org.bluez.Error.AlreadyExists: Already Exists"), "the device is already paired");
    assert.equal(plainError("br-connection-profile-unavailable"), "the device offers nothing this phone can use with it");
    assert.equal(plainError("org.bluez.Error.Failed: Something new"), "Something new");
    assert.equal(plainError(""), "the device did not answer");
  });
});
