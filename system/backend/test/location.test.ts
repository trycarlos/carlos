import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RunResult, type Run } from "../src/modem.ts";
import { Location, parseLocation, type Timers } from "../src/location.ts";
import type { Frame } from "../engine/engine.ts";

const result = (stdout: string, code = 0, stderr = ""): RunResult => new RunResult(code, stdout, stderr, false);

const flush = async (): Promise<void> => {
  for (let i = 0; i < 6; i += 1) await new Promise<void>((resolve) => setImmediate(resolve));
};

/** Timers a test drives by hand: advancing runs what is due, in order. */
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

const RAW = `  -------------------------
  Location | GPS:
           |   NMEA:
           |     $GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,*47
           |   Raw:
           |     Longitude: -122.4194
           |     Latitude: 37.7749
           |     Altitude: 15.2
`;

const NOT_AVAILABLE = `  -------------------------
  Location | GPS:
           |   NMEA:
           |     n/a
           |   Raw:
           |     n/a
`;

interface FakeRun {
  run: Run;
  calls: string[][];
  count: (name: string) => number;
}

const fakeRun = (output: string, code = 0, listed = true): FakeRun => {
  const calls: string[][] = [];
  const run: Run = async (command, args) => {
    calls.push([command, ...args]);
    if (args.includes("-L")) return result(listed ? "  /org/freedesktop/ModemManager1/Modem/0 [Quectel]\n" : "No modems were found\n", 0);
    if (args.includes("--location-enable-gps-nmea")) return result("", 0);
    if (args.includes("--location-disable-gps-nmea")) return result("", 0);
    if (args.includes("--location-get")) return result(output, code);
    return result("", 1, "unexpected arguments");
  };
  return {
    run,
    calls,
    count: (name) => calls.filter((call) => call.includes(name)).length,
  };
};

interface SentPosition {
  session: string;
  method: string;
  params: Record<string, unknown> | undefined;
}

/** A frame that records the positions Location gives it. */
const fakeFrame = (id: string, sent: SentPosition[]): Frame => ({
  id,
  partition: null,
  tag: () => Promise.resolve(null),
  url: () => Promise.resolve(null),
  addPageScript: () => Promise.resolve(""),
  removePageScript: () => Promise.resolve(),
  binding: () => Promise.resolve(),
  evaluate: () => Promise.resolve(undefined),
  setIdentity: () => Promise.resolve(),
  keepAwake: () => Promise.resolve(),
  setPosition: (position) => {
    if (position === null) {
      sent.push({ session: id, method: "Emulation.clearGeolocationOverride", params: {} });
      return Promise.resolve();
    }
    const params: Record<string, unknown> = { latitude: position.latitude, longitude: position.longitude, accuracy: position.accuracy };
    if (position.altitude !== undefined) params["altitude"] = position.altitude;
    sent.push({ session: id, method: "Emulation.setGeolocationOverride", params });
    return Promise.resolve();
  },
  print: () => Promise.resolve(new Uint8Array()),
  tools: null,
});

/** Location's frames over a mutable set of session ids. */
const fakeLocationFrames = (sessions: Set<string>, sent: SentPosition[]) => ({
  all: () => [...sessions].map((id) => fakeFrame(id, sent)),
});

describe("the modem's GPS output", () => {
  it("reads the raw latitude, longitude and altitude from mmcli's human output", () => {
    assert.deepEqual(parseLocation(RAW), { latitude: 37.7749, longitude: -122.4194, accuracy: 10, altitude: 15.2 });
  });

  it("reads the same fields from mmcli's JSON", () => {
    const json = JSON.stringify({ modem: { location: { gps: { raw: { latitude: 37.7749, longitude: -122.4194, altitude: 15.2 } } } } });
    assert.deepEqual(parseLocation(json), { latitude: 37.7749, longitude: -122.4194, accuracy: 10, altitude: 15.2 });
  });

  it("answers null when no position is available", () => {
    assert.equal(parseLocation(NOT_AVAILABLE), null);
    assert.equal(parseLocation(""), null);
    assert.equal(parseLocation("not available"), null);
  });
});

describe("the location source", () => {
  it("enables the GPS once, polls it while in use, and disables it 30 s after the last stop", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(RAW);
    const location = new Location({ run: fake.run, timers, now: () => timers.now, pollMs: 2000, offMs: 30000 });
    assert.equal(fake.count("--location-enable-gps-nmea"), 0);

    await location.start();
    assert.equal(fake.count("--location-enable-gps-nmea"), 1, "the GPS is enabled on the first start");
    assert.equal(fake.count("--location-get"), 1, "the first reading is taken at once");
    assert.deepEqual(location.position, { latitude: 37.7749, longitude: -122.4194, accuracy: 10, altitude: 15.2, at: 0 });

    await location.start();
    assert.equal(fake.count("--location-enable-gps-nmea"), 1, "a second user does not enable it again");

    timers.advance(2000);
    await flush();
    assert.equal(fake.count("--location-get"), 2, "it is read every two seconds");

    location.stop();
    assert.equal(fake.count("--location-disable-gps-nmea"), 0, "one user still has it");
    location.stop();
    assert.equal(fake.count("--location-disable-gps-nmea"), 0, "the GPS is not disabled at once");

    timers.advance(29999);
    await flush();
    assert.equal(fake.count("--location-disable-gps-nmea"), 0, "still on just before 30 s");
    timers.advance(1);
    await flush();
    assert.equal(fake.count("--location-disable-gps-nmea"), 1, "off 30 s after the last stop");
  });

  it("does not poll after the last stop", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(RAW);
    const location = new Location({ run: fake.run, timers, now: () => timers.now, pollMs: 2000, offMs: 30000 });
    await location.start();
    location.stop();
    const reads = fake.count("--location-get");
    timers.advance(10000);
    await flush();
    assert.equal(fake.count("--location-get"), reads, "the stopped GPS is not read");
  });

  it("logs once when there is no modem or mmcli", async () => {
    const timers = new FakeTimers();
    const run: Run = async () => result("", 1, "spawn mmcli ENOENT");
    const lines: string[] = [];
    const location = new Location({ run, timers, now: () => timers.now, log: (text) => lines.push(text) });
    await location.start();
    await location.start();
    assert.equal(lines.length, 1, "one log line, not one per start");
    assert.match(lines[0] ?? "", /no modem location source/);
  });

  it("sets the override on every session and on a new one, and clears it on the last stop", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(RAW);
    const sessions = new Set(["s1", "s2"]);
    const sent: SentPosition[] = [];
    const location = new Location({
      run: fake.run,
      timers,
      now: () => timers.now,
      pollMs: 2000,
      offMs: 30000,
      frames: fakeLocationFrames(sessions, sent),
    });

    await location.start();
    const overrides = sent.filter((entry) => entry.method === "Emulation.setGeolocationOverride");
    assert.deepEqual(overrides.map((entry) => entry.session).sort(), ["s1", "s2"], "every session got the position");
    assert.deepEqual(overrides[0]?.params, { latitude: 37.7749, longitude: -122.4194, accuracy: 10, altitude: 15.2 });

    sessions.add("s3");
    location.attach(fakeFrame("s3", sent));
    const forNew = sent.filter((entry) => entry.session === "s3" && entry.method === "Emulation.setGeolocationOverride");
    assert.equal(forNew.length, 1, "a session that attaches later gets the position too");

    location.stop();
    const cleared = sent.filter((entry) => entry.method === "Emulation.clearGeolocationOverride").map((entry) => entry.session).sort();
    assert.deepEqual(cleared, ["s1", "s2", "s3"], "every session's override is cleared on the last stop");
    assert.equal(location.position, null, "the last position is forgotten when the GPS stops");
  });

  it("locates once for a caller that is not a frame, and stops the source again", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(RAW);
    const location = new Location({ run: fake.run, timers, now: () => timers.now, pollMs: 2000, offMs: 30000 });

    const reading = await location.locateOnce(5000);
    assert.deepEqual(reading, { latitude: 37.7749, longitude: -122.4194 });
    assert.equal(location.inUse, false, "the one reading is over");
    assert.equal(fake.count("--location-enable-gps-nmea"), 1);
    await flush();
    timers.advance(30000);
    await flush();
    assert.equal(fake.count("--location-disable-gps-nmea"), 1, "the GPS goes off after the reading");
  });


  it("reports the switch, the source and whether the GPS is on", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(RAW);
    const location = new Location({ run: fake.run, timers, now: () => timers.now, pollMs: 2000, offMs: 30000 });
    await flush();
    assert.deepEqual(location.status(), { enabled: true, source: true, on: false, mode: "gps" });
    await location.start();
    assert.deepEqual(location.status(), { enabled: true, source: true, on: true, mode: "gps" });
    location.stop();
    await flush();
  });

  it("does not power the GPS while switched off, and answers a one-off reading null at once", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(RAW);
    const location = new Location({ run: fake.run, timers, now: () => timers.now, pollMs: 2000, offMs: 30000 });
    await location.setEnabled(false);
    await flush();
    assert.deepEqual(location.status(), { enabled: false, source: true, on: false, mode: "gps" });

    await location.start();
    assert.equal(fake.count("--location-enable-gps-nmea"), 0, "no GPS enable while off");
    assert.equal(fake.count("--location-get"), 0, "no reading while off");
    assert.equal(location.position, null);

    let settled = false;
    const reading = location.locateOnce(60000).then((value) => {
      settled = true;
      return value;
    });
    await flush();
    assert.equal(settled, true, "the one-off reading answers at once");
    assert.equal(await reading, null);
    assert.equal(fake.count("--location-enable-gps-nmea"), 0);
  });

  it("powers the GPS off at once when switched off, clearing the position, and back on for counted users", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(RAW);
    const sessions = new Set(["s1"]);
    const sent: SentPosition[] = [];
    const location = new Location({
      run: fake.run,
      timers,
      now: () => timers.now,
      pollMs: 2000,
      offMs: 30000,
      frames: fakeLocationFrames(sessions, sent),
    });
    await location.start();
    assert.deepEqual(location.status(), { enabled: true, source: true, on: true, mode: "gps" });
    assert.notEqual(location.position, null);

    await location.setEnabled(false);
    assert.equal(fake.count("--location-disable-gps-nmea"), 1, "off at once, not after 30 s");
    assert.deepEqual(location.status(), { enabled: false, source: true, on: false, mode: "gps" });
    assert.equal(location.position, null, "the position is forgotten");
    assert.ok(sent.some((entry) => entry.method === "Emulation.clearGeolocationOverride" && entry.session === "s1"));

    await location.setEnabled(true);
    assert.equal(fake.count("--location-enable-gps-nmea"), 2, "the counted user powers it on again");
    assert.deepEqual(location.status(), { enabled: true, source: true, on: true, mode: "gps" });
    assert.notEqual(location.position, null);

    timers.advance(2000);
    await flush();
    assert.ok(fake.count("--location-get") >= 2, "it polls again");
  });

  it("reports no GPS source after enable fails", async () => {
    const timers = new FakeTimers();
    const run: Run = async () => result("", 1, "spawn mmcli ENOENT");
    const location = new Location({ run, timers, now: () => timers.now, log: () => undefined });
    await location.start();
    assert.deepEqual(location.status(), { enabled: true, source: false, on: false, mode: "gps" });
  });

  it("checks mmcli -L at construction for a modem and reports mode", async () => {
    const timers = new FakeTimers();
    const listed = fakeRun(RAW);
    const withModem = new Location({ run: listed.run, timers, now: () => timers.now });
    const absent = fakeRun(RAW, 0, false);
    const withoutModem = new Location({ run: absent.run, timers, now: () => timers.now, log: () => undefined });
    await flush();
    assert.equal(listed.count("-L"), 1, "the modem is looked for once at construction");
    assert.equal(withModem.status().source, true);
    assert.equal(withModem.status().mode, "gps");
    assert.equal(absent.count("-L"), 1);
    assert.equal(withoutModem.status().source, false, "no modem listed means no GPS source");
  });

  it("clears the source when enable fails even after a modem was listed", async () => {
    const timers = new FakeTimers();
    const calls: string[][] = [];
    const run: Run = async (_command, args) => {
      calls.push(args);
      if (args.includes("-L")) return result("/org/freedesktop/ModemManager1/Modem/0\n", 0);
      if (args.includes("--location-enable-gps-nmea")) return result("", 1, "enable failed");
      return result("", 0);
    };
    const location = new Location({ run, timers, now: () => timers.now, log: () => undefined });
    await flush();
    assert.equal(location.status().source, true);
    await location.start();
    assert.equal(location.status().source, false);
    assert.equal(location.status().on, false);
    assert.ok(calls.some((args) => args.includes("--location-enable-gps-nmea")));
  });

  it("uses a set place without powering the GPS, feeds frames and answers locateOnce at once", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(RAW);
    const sessions = new Set(["s1"]);
    const sent: SentPosition[] = [];
    const location = new Location({
      run: fake.run,
      timers,
      now: () => timers.now,
      pollMs: 2000,
      offMs: 30000,
      frames: fakeLocationFrames(sessions, sent),
    });
    await location.setLocationSource({ source: "place", place: { name: "Lisbon", latitude: 38.7, longitude: -9.1 } });
    assert.deepEqual(location.status(), { enabled: true, source: true, on: false, mode: "place" });
    assert.deepEqual(await location.locateOnce(5000), { latitude: 38.7, longitude: -9.1 });
    assert.equal(fake.count("--location-enable-gps-nmea"), 0, "the GPS is never enabled for a place");

    timers.now = 1234;
    await location.start();
    assert.equal(fake.count("--location-enable-gps-nmea"), 0);
    assert.equal(fake.count("--location-get"), 0);
    assert.deepEqual(location.position, { latitude: 38.7, longitude: -9.1, accuracy: 5000, at: 1234 });
    const override = sent.find((entry) => entry.method === "Emulation.setGeolocationOverride");
    assert.deepEqual(override?.params, { latitude: 38.7, longitude: -9.1, accuracy: 5000 });
    assert.equal(override?.session, "s1");

    sessions.add("s2");
    location.attach(fakeFrame("s2", sent));
    assert.ok(sent.some((entry) => entry.session === "s2" && entry.method === "Emulation.setGeolocationOverride"));

    location.stop();
    assert.equal(location.position, null);
    assert.ok(sent.some((entry) => entry.method === "Emulation.clearGeolocationOverride"));
  });

  it("behaves as having no source when the source is place but no place is set, and holds get nothing from a place", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(RAW);
    const location = new Location({ run: fake.run, timers, now: () => timers.now, pollMs: 2000, offMs: 30000 });
    await location.setLocationSource({ source: "place", place: null });
    assert.deepEqual(location.status(), { enabled: true, source: true, on: false, mode: "place" });
    assert.equal(await location.locateOnce(5000), null);
    await location.start();
    assert.equal(fake.count("--location-enable-gps-nmea"), 0);
    assert.equal(location.position, null);
    location.stop();

    await location.setLocationSource({ source: "place", place: { name: "Lisbon", latitude: 38.7, longitude: -9.1 } });
    const heard: unknown[] = [];
    const listener = (position: unknown) => heard.push(position);
    await location.hold(listener, 1000);
    timers.advance(5000);
    await flush();
    assert.deepEqual(heard, [], "a fixed place gives a workout hold no positions");
    assert.equal(fake.count("--location-enable-gps-nmea"), 0);
    location.release(listener);
  });

  it("switches between a place and the GPS while users are counted, and the switch off wins over both", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(RAW);
    const sessions = new Set(["s1"]);
    const sent: SentPosition[] = [];
    const location = new Location({
      run: fake.run,
      timers,
      now: () => timers.now,
      pollMs: 2000,
      offMs: 30000,
      frames: fakeLocationFrames(sessions, sent),
    });
    await location.start();
    assert.equal(location.status().on, true);

    await location.setLocationSource({ source: "place", place: { name: "Lisbon", latitude: 38.7, longitude: -9.1 } });
    assert.equal(fake.count("--location-disable-gps-nmea"), 1, "choosing a place turns the GPS off at once");
    assert.equal(location.status().on, false);
    assert.deepEqual(location.position, { latitude: 38.7, longitude: -9.1, accuracy: 5000, at: 0 });

    await location.setLocationSource({ source: "gps", place: null });
    assert.equal(fake.count("--location-enable-gps-nmea"), 2, "going back to GPS powers it again for the counted user");
    assert.equal(location.status().on, true);
    assert.equal(location.status().mode, "gps");
    assert.equal(location.position?.latitude, 37.7749);

    await location.setLocationSource({ source: "place", place: { name: "Lisbon", latitude: 38.7, longitude: -9.1 } });
    await location.setEnabled(false);
    assert.equal(location.position, null, "off clears the place too");
    assert.equal(await location.locateOnce(5000), null, "off wins over the set place");
    const before = sent.filter((entry) => entry.method === "Emulation.setGeolocationOverride").length;
    await location.setEnabled(true);
    const after = sent.filter((entry) => entry.method === "Emulation.setGeolocationOverride").length;
    assert.equal(after, before + 1, "on gives the counted frame the place again");
    assert.deepEqual(location.position, { latitude: 38.7, longitude: -9.1, accuracy: 5000, at: 0 });
  });

  it("answers null after the timeout when no fix comes, with the start and stop balanced", async () => {
    const timers = new FakeTimers();
    const fake = fakeRun(NOT_AVAILABLE);
    const location = new Location({ run: fake.run, timers, now: () => timers.now, pollMs: 2000, offMs: 30000 });

    let settled = false;
    const reading = location.locateOnce(5000).then((value) => {
      settled = true;
      return value;
    });
    await flush();
    assert.equal(settled, false, "it waits for the timeout");
    timers.advance(5000);
    await flush();
    assert.equal(await reading, null);
    assert.equal(location.inUse, false, "the start and stop are balanced");
  });
});
