import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { MemoryWatch, readMemory } from "../src/memory.ts";

interface Files {
  meminfo?: string;
  /** null leaves /proc/pressure/memory out, as a kernel without pressure data has it. */
  pressure?: string | null;
}

/** A proc folder with the files a test gives it. @param files */
const proc = (files: Files): string => {
  const root = mkdtempSync(join(tmpdir(), "carlos-memory-"));
  if (files.meminfo !== undefined) writeFileSync(join(root, "meminfo"), files.meminfo);
  if (files.pressure !== undefined && files.pressure !== null) {
    mkdirSync(join(root, "pressure"));
    writeFileSync(join(root, "pressure", "memory"), files.pressure);
  }
  return root;
};

const meminfo = (totalMiB: number, availableMiB: number): string =>
  "MemTotal: " + String(totalMiB * 1024) + " kB\nMemAvailable: " + String(availableMiB * 1024) + " kB\n";

const pressure = (some: number, full: number): string =>
  "some avg10=" + String(some) + " avg60=0.00 avg300=0.00 total=0\n" +
  "full avg10=" + String(full) + " avg60=0.00 avg300=0.00 total=0\n";

const overwrite = (root: string, file: string, text: string): void => writeFileSync(join(root, file), text);

describe("the memory reading", () => {
  it("reads each level from meminfo alone", () => {
    const cases: [number, number, string][] = [
      [4000, 2000, "ok"],
      [1000, 100, "low"],
      [1000, 50, "critical"],
    ];
    for (const [total, available, level] of cases) {
      const root = proc({ meminfo: meminfo(total, available), pressure: null });
      try {
        const reading = readMemory(root);
        assert.equal(reading.level, level, String(available) + " of " + String(total));
        assert.equal(reading.totalMiB, total);
        assert.equal(reading.availableMiB, available);
        assert.equal(reading.some10, 0);
        assert.equal(reading.full10, 0);
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    }
  });

  it("reads each level from pressure alone", () => {
    const cases: [number, number, string][] = [
      [5, 1, "ok"],
      [12, 1, "low"],
      [5, 6, "critical"],
    ];
    for (const [some, full, level] of cases) {
      const root = proc({ meminfo: meminfo(4000, 3000), pressure: pressure(some, full) });
      try {
        const reading = readMemory(root);
        assert.equal(reading.level, level, "some " + String(some) + ", full " + String(full));
        assert.equal(reading.some10, some);
        assert.equal(reading.full10, full);
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    }
  });

  it("reads no pressure when the file is missing", () => {
    const root = proc({ meminfo: meminfo(4000, 3000), pressure: null });
    try {
      assert.deepEqual(readMemory(root), { level: "ok", availableMiB: 3000, totalMiB: 4000, some10: 0, full10: 0 });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("the memory events", () => {
  it("sends the first reading at start", () => {
    const root = proc({ meminfo: meminfo(4000, 3000), pressure: pressure(1, 0) });
    try {
      const events: string[] = [];
      const watch = new MemoryWatch({ root, emit: (value) => events.push(value.level) });
      watch.start();
      watch.stop();
      assert.deepEqual(events, ["ok"]);
      assert.deepEqual(watch.reading(), readMemory(root));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("sends one only when the level changes", () => {
    const root = proc({ meminfo: meminfo(4000, 3000), pressure: pressure(1, 0) });
    try {
      const events: string[] = [];
      const watch = new MemoryWatch({ root, emit: (value) => events.push(value.level) });
      watch.start();
      watch.stop();
      assert.deepEqual(events, ["ok"]);

      overwrite(root, "meminfo", meminfo(4000, 2800));
      watch.poll();
      assert.deepEqual(events, ["ok"]);

      overwrite(root, "meminfo", meminfo(1000, 100));
      watch.poll();
      assert.deepEqual(events, ["ok", "low"]);

      overwrite(root, "meminfo", meminfo(1000, 90));
      watch.poll();
      assert.deepEqual(events, ["ok", "low"]);

      overwrite(root, "meminfo", meminfo(1000, 50));
      watch.poll();
      assert.deepEqual(events, ["ok", "low", "critical"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
