import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RunResult, type Run } from "../src/modem.ts";
import { Location, parseLocation, type Timers } from "../src/location.ts";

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

const fakeRun = (output: string, code = 0): FakeRun => {
  const calls: string[][] = [];
  const run: Run = async (command, args) => {
    calls.push([command, ...args]);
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
    const sent: { session: string; method: string; params: Record<string, unknown> | undefined }[] = [];
    const location = new Location({
      run: fake.run,
      timers,
      now: () => timers.now,
      pollMs: 2000,
      offMs: 30000,
      frames: {
        sessions: () => sessions,
        send: (session, method, params) => sent.push({ session, method, params }),
      },
    });

    await location.start();
    const overrides = sent.filter((entry) => entry.method === "Emulation.setGeolocationOverride");
    assert.deepEqual(overrides.map((entry) => entry.session).sort(), ["s1", "s2"], "every session got the position");
    assert.deepEqual(overrides[0]?.params, { latitude: 37.7749, longitude: -122.4194, accuracy: 10, altitude: 15.2 });

    sessions.add("s3");
    location.attach("s3");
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
