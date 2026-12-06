import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const session = fileURLToPath(new URL("./session.sh", import.meta.url));

const withState = (run: (dir: string) => void): void => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-guard-"));
  try {
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

/** Source session.sh just for its guard functions (CARLOS_GUARD_ONLY) and run a snippet. */
const guard = (dir: string, script: string): string =>
  execFileSync("sh", ["-c", 'set -e; . "$SESSION"; ' + script], {
    encoding: "utf8",
    env: { ...process.env, CARLOS_GUARD_ONLY: "1", CARLOS_STATE_DIR: dir, SESSION: session },
  });

const linesOf = (file: string): string[] => readFileSync(file, "utf8").split("\n").filter((line) => line.length > 0);

describe("the session's crash guard", () => {
  it("keeps the last ten starts", () => {
    withState((dir) => {
      writeFileSync(join(dir, "starts"), Array.from({ length: 12 }, (_, index) => String(index)).join("\n") + "\n");
      guard(dir, "guard_record_start");
      const lines = linesOf(join(dir, "starts"));
      assert.equal(lines.length, 10);
      assert.equal(lines[0], "3");
      assert.ok(Number(lines[9]) > 1_000_000_000, "the newest line is this start's time");
    });
  });

  it("is safe mode when this start is the third within two minutes", () => {
    withState((dir) => {
      const now = Math.floor(Date.now() / 1000);
      writeFileSync(join(dir, "starts"), now - 10 + "\n" + (now - 20) + "\n");
      assert.equal(guard(dir, "guard_record_start; guard_safe && echo yes || echo no").trim(), "yes");
    });
  });

  it("is not safe mode when the earlier starts are older than two minutes", () => {
    withState((dir) => {
      const now = Math.floor(Date.now() / 1000);
      writeFileSync(join(dir, "starts"), now - 200 + "\n" + (now - 300) + "\n");
      assert.equal(guard(dir, "guard_record_start; guard_safe && echo yes || echo no").trim(), "no");
    });
  });

  it("records an unclean exit with its time and code", () => {
    withState((dir) => {
      guard(dir, "guard_record_crash 139");
      const lines = linesOf(join(dir, "crashes.log"));
      assert.equal(lines.length, 1);
      assert.match(lines[0] ?? "", /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4} 139$/);
    });
  });

  it("keeps at most fifty crash lines, the newest last", () => {
    withState((dir) => {
      writeFileSync(join(dir, "crashes.log"), Array.from({ length: 50 }, (_, index) => "old 0").join("\n") + "\n");
      guard(dir, "guard_record_crash 1");
      const lines = linesOf(join(dir, "crashes.log"));
      assert.equal(lines.length, 50);
      assert.match(lines[49] ?? "", / 1$/);
    });
  });
});
