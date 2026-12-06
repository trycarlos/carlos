import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Journal, journalLine, levelOf } from "../src/journal.ts";

const withDir = (run: (dir: string) => void): void => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-journal-"));
  try {
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const linesOf = (file: string): string[] => readFileSync(file, "utf8").split("\n").filter((line) => line.length > 0);

describe("the persistent journal", () => {
  it("writes an ISO time, the level and the text on one line", () => {
    withDir((dir) => {
      const at = new Date("2026-12-06T12:34:56.789Z");
      const journal = new Journal({ dir, now: () => at });
      journal.writeLine("warn", "something happened\non two lines");
      const [line] = linesOf(join(dir, "journal.log"));
      assert.equal(line, "2026-12-06T12:34:56.789Z warn something happened on two lines");
      assert.equal(journalLine(at, "info", "hi"), "2026-12-06T12:34:56.789Z info hi\n");
    });
  });

  it("tees carlOS's stderr lines and the page's log, with their levels", () => {
    withDir((dir) => {
      const at = new Date("2026-12-06T00:00:00.000Z");
      const journal = new Journal({ dir, now: () => at });
      journal.writeStderr("carlos-shell: page ready\n[page warn] the keyboard gave way\ncarlos-shell: could not read it\n");
      const lines = linesOf(join(dir, "journal.log"));
      assert.deepEqual(lines.map((line) => line.split(" ")[1]), ["info", "warn", "warn"]);
      assert.equal(lines[0], "2026-12-06T00:00:00.000Z info page ready");
      assert.equal(lines[1], "2026-12-06T00:00:00.000Z warn the keyboard gave way");
    });
  });

  it("renames to journal.1.log at the cap, replacing the older one, and starts again", () => {
    withDir((dir) => {
      const at = new Date("2026-12-06T00:00:00.000Z");
      const journal = new Journal({ dir, now: () => at, maxBytes: 90 });
      for (let index = 0; index < 6; index += 1) journal.writeLine("info", "line " + String(index) + " padding padding padding");
      assert.ok(existsSync(join(dir, "journal.1.log")), "the first file rotated");
      const rotated = linesOf(join(dir, "journal.1.log"));
      const current = linesOf(join(dir, "journal.log"));
      assert.ok(rotated.length > 0 && current.length > 0);
      assert.ok(rotated.some((line) => /line [0-4]/.test(line)), "the rotated file holds earlier lines");
      assert.ok(current[current.length - 1]?.includes("line 5"));
      assert.ok(readFileSync(join(dir, "journal.log")).byteLength <= 90 || current.length === 1);
    });
  });

  it("reports a write failure once and never throws", () => {
    withDir((dir) => {
      const reports: string[] = [];
      const journal = new Journal({
        dir,
        now: () => new Date("2026-12-06T00:00:00.000Z"),
        write: () => {
          throw new Error("disk full");
        },
        stderr: (text) => reports.push(text),
      });
      assert.doesNotThrow(() => journal.writeLine("info", "one"));
      assert.doesNotThrow(() => journal.writeLine("info", "two"));
      assert.equal(reports.length, 1);
      assert.match(reports[0] ?? "", /carlos journal: could not write the journal: disk full/);
    });
  });

  it("names a failure a warning and everything else information", () => {
    assert.equal(levelOf("page ready"), "info");
    assert.equal(levelOf("could not open the display"), "warn");
    assert.equal(levelOf("startup attempt failed"), "warn");
  });
});
