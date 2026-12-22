import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import type { MemoryEngine } from "../engine/engine.ts";
import { ProcessMemory, pssFromSmapsRollup, readProcessMemory, sitesFromTrace } from "../src/process-memory.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const events = JSON.parse(readFileSync(join(here, "fixtures", "process-trace.json"), "utf8")) as Record<string, unknown>[];
const smaps = readFileSync(join(here, "fixtures", "smaps_rollup.txt"), "utf8");

const KiB = 1024;

/** A proc folder with one smaps_rollup per pid, each a different Pss. @param pids */
const proc = (pids: Record<number, string>): string => {
  const root = mkdtempSync(join(tmpdir(), "carlos-process-memory-"));
  for (const [pid, text] of Object.entries(pids)) {
    mkdirSync(join(root, pid));
    writeFileSync(join(root, pid, "smaps_rollup"), text);
  }
  return root;
};

const withPss = (value: number): string => smaps.replace(/^Pss:.*$/m, "Pss: " + String(value) + " kB");

describe("the process memory", () => {
  it("names each process's site from the trace's metadata events", () => {
    const sites = sitesFromTrace(events);
    assert.deepEqual([...sites.entries()].sort((a, b) => a[0] - b[0]), [
      [200, "http://notes.apps.localhost:8471"],
      [201, "https://en.wikipedia.org"],
      [202, "isolated-app://abc123"],
      [203, "http://files.apps.localhost:8471"],
    ]);
  });

  it("reads the Pss, falls back to the Rss, and nothing from a file with neither", () => {
    assert.equal(pssFromSmapsRollup(smaps), 768 * KiB);
    assert.equal(pssFromSmapsRollup(smaps.replace(/^Pss:.*$/m, "")), 1024 * KiB);
    assert.equal(pssFromSmapsRollup("Size: 2048 kB\n"), 0);
  });

  it("sums each site's processes, and puts the shell and the rest apart", () => {
    const root = proc({ 200: withPss(100), 201: withPss(40), 202: withPss(60), 203: withPss(20) });
    try {
      const reading = readProcessMemory([200, 201, 202, 203, 999], sitesFromTrace(events), root, "isolated-app://abc123", 5);
      assert.equal(reading.at, 5);
      assert.deepEqual(reading.apps, [
        { site: "http://notes.apps.localhost:8471", pids: [200], pss: 100 * KiB },
        { site: "http://files.apps.localhost:8471", pids: [203], pss: 20 * KiB },
      ]);
      assert.equal(reading.shell, 60 * KiB);
      assert.equal(reading.other, 40 * KiB);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("traces once, and again only when a process the cache lacks appears", async () => {
    const root = proc({ 200: withPss(100), 201: withPss(40), 202: withPss(60), 203: withPss(20), 204: withPss(10) });
    try {
      let traced = 0;
      let pids = [200, 201, 202, 203];
      const engine: MemoryEngine = {
        processIds: () => Promise.resolve(pids),
        memoryDump: () => {
          traced += 1;
          return Promise.resolve({ trace: events, pids });
        },
      };
      const memory = new ProcessMemory({
        engine: () => engine,
        shellOrigin: () => "isolated-app://abc123",
        root,
        now: () => 1000,
      });
      const first = await memory.read();
      assert.equal(traced, 1);
      assert.equal(first.apps.length, 2);
      await memory.read();
      assert.equal(traced, 1, "the cache answers a known set of processes");
      pids = [...pids, 204];
      const third = await memory.read();
      assert.equal(traced, 2, "a process the cache lacks is traced again");
      assert.equal(third.other, (40 + 10) * KiB);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
