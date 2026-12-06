import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Report, composeReport, crashCount, safeModeNow } from "../src/report.ts";

const withDirs = (run: (dir: string) => void): void => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-report-"));
  try {
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

describe("the bug report", () => {
  it("assembles versions, the last 2000 journal lines and the crash record", () => {
    withDirs((dir) => {
      const state = join(dir, "state");
      const downloads = join(dir, "Downloads");
      const osRelease = join(dir, "os-release");
      const meminfo = join(dir, "meminfo");
      mkdirSync(state, { recursive: true });
      writeFileSync(osRelease, 'NAME="carlOS"\nID=carlos\nIMAGE_VERSION=20261206\n');
      writeFileSync(meminfo, "MemTotal: 4194304 kB\nMemAvailable: 2097152 kB\n");
      writeFileSync(join(state, "journal.1.log"), "old line\n");
      const many = Array.from({ length: 2100 }, (_, index) => "line-" + String(index).padStart(4, "0"));
      writeFileSync(join(state, "journal.log"), many.join("\n") + "\n");
      writeFileSync(join(state, "crashes.log"), "2026-12-06T10:00:00+0000 139\n");

      const report = new Report({
        downloads,
        stateDir: state,
        osRelease,
        meminfo,
        now: () => new Date("2026-12-06T12:00:00.000Z"),
        run: () => ({ code: 0, stdout: "carlos-0.2.0-r1\n" }),
        kernel: () => "6.12.0-test",
        uptime: () => 3661,
      });
      const name = report.save();
      assert.equal(name, "carlos-report-2026-12-06.txt");
      const text = readFileSync(join(downloads, name), "utf8");
      assert.match(text, /^carlOS report/);
      assert.match(text, /carlOS version: 20261206/);
      assert.match(text, /carlos package: carlos-0\.2\.0-r1/);
      assert.match(text, /Kernel: 6\.12\.0-test/);
      assert.match(text, /Uptime: .*3661 seconds/);
      assert.match(text, /Memory: 2048 MB available of 4096 MB/);
      assert.match(text, /line-0101/, "the last 2000 lines keep line 101 and later");
      assert.doesNotMatch(text, /line-0000/);
      assert.match(text, /2026-12-06T10:00:00\+0000 139/);
    });
  });

  it("says so when the package is absent and the journal is empty", () => {
    withDirs((dir) => {
      const state = join(dir, "state");
      mkdirSync(state, { recursive: true });
      const report = new Report({
        downloads: join(dir, "Downloads"),
        stateDir: state,
        osRelease: join(dir, "missing"),
        meminfo: join(dir, "missing"),
        now: () => new Date("2026-12-06T12:00:00.000Z"),
        run: () => ({ code: 1, stdout: "" }),
        kernel: () => "unknown",
        uptime: () => 0,
      });
      const text = report.text();
      assert.match(text, /carlOS version: unknown/);
      assert.match(text, /carlos package: not installed/);
      assert.match(text, /\(no journal lines\)/);
      assert.match(text, /\(no crashes recorded\)/);
    });
  });

  it("composes the text from facts a fake journal provides", () => {
    const text = composeReport({
      at: new Date("2026-12-06T00:00:00.000Z"),
      version: "1",
      packageVersion: "carlos-1",
      kernel: "k",
      uptime: 60,
      memory: { total: 2, available: 1 },
      journal: ["a", "b", "c"],
      crashes: ["x 1"],
    });
    assert.match(text, /Journal \(last 2000 lines\):\na\nb\nc/);
    assert.match(text, /Session crashes \(time and exit code\):\nx 1/);
  });

  it("counts crash lines and reads safe mode from the environment", () => {
    withDirs((dir) => {
      writeFileSync(join(dir, "crashes.log"), "a 1\nb 2\n");
      assert.equal(crashCount(dir), 2);
      const before = process.env["CARLOS_SAFE"];
      process.env["CARLOS_SAFE"] = "1";
      assert.deepEqual(safeModeNow(dir), { on: true, crashes: 2 });
      delete process.env["CARLOS_SAFE"];
      assert.deepEqual(safeModeNow(dir), { on: false, crashes: 2 });
      if (before !== undefined) process.env["CARLOS_SAFE"] = before;
    });
  });
});

describe("the report's journal", () => {
  it("cuts every address to its site", async () => {
    const { redactAddresses } = await import("../src/report.ts");
    assert.equal(redactAddresses("tab loaded https://example.com/inbox?id=7#top done"), "tab loaded https://example.com done");
    assert.equal(redactAddresses("x http://10.0.0.2:8000/a/b y"), "x http://10.0.0.2:8000 y");
    assert.equal(redactAddresses("no address here"), "no address here");
  });
});
