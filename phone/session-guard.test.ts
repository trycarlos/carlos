import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

/** Source session.sh and run a snippet with a chosen HOME and marker folder. */
const erase = (home: string, state: string, script: string): string =>
  execFileSync("sh", ["-c", 'set -e; . "$SESSION"; ' + script], {
    encoding: "utf8",
    env: { ...process.env, HOME: home, CARLOS_GUARD_ONLY: "1", CARLOS_STATE_DIR: state, SESSION: session },
  });

const writeAt = (path: string, text = "x"): void => {
  mkdirSync(path.slice(0, path.lastIndexOf("/")), { recursive: true });
  writeFileSync(path, text);
};

describe("the session's erase step", () => {
  it("removes carlOS's folders but the crash record, and keeps the person's files unless asked", () => {
    withState((dir) => {
      const home = join(dir, "home");
      const state = join(home, ".local", "state", "carlos");
      writeAt(join(home, ".local", "share", "carlos", "profile", "Default", "Cookies"), "login\n");
      writeAt(join(state, "journal.log"), "a line\n");
      writeAt(join(state, "crashes.log"), "a crash\n");
      writeAt(join(state, "starts"), "1\n");
      writeAt(join(state, "erase"), "state\n");
      writeAt(join(home, "Pictures", "IMG_1.jpg"), "photo\n");

      erase(home, state, "erase_now");

      assert.equal(existsSync(join(home, ".local", "share", "carlos")), false, "the profile and the stores are gone");
      assert.equal(existsSync(join(state, "journal.log")), false);
      assert.equal(existsSync(join(state, "starts")), false);
      assert.equal(existsSync(join(state, "crashes.log")), true, "the crash record stays");
      assert.equal(existsSync(join(state, "erase")), false, "the marker is gone");
      assert.equal(existsSync(join(home, "Pictures", "IMG_1.jpg")), true, "the person's files stay");
    });
  });

  it("removes Pictures, Music, Downloads and Documents when the marker asks for them", () => {
    withState((dir) => {
      const home = join(dir, "home");
      const state = join(home, ".local", "state", "carlos");
      writeAt(join(state, "erase"), "state\nfiles\n");
      for (const folder of ["Pictures", "Music", "Downloads", "Documents"]) writeAt(join(home, folder, "a file"), "x\n");
      writeAt(join(home, "Notes", "keep me"), "x\n");

      erase(home, state, "erase_now");

      for (const folder of ["Pictures", "Music", "Downloads", "Documents"]) assert.equal(existsSync(join(home, folder)), false, folder + " is gone");
      assert.equal(existsSync(join(home, "Notes", "keep me")), true, "another folder stays");
    });
  });

  it("refuses an empty or / HOME and leaves the marker", () => {
    withState((dir) => {
      writeAt(join(dir, "erase"), "state\nfiles\n");
      for (const home of ["", "/"]) {
        assert.equal(erase(home, dir, "erase_now && echo ran || echo refused").trim(), "refused");
        assert.equal(existsSync(join(dir, "erase")), true, "the marker stays when HOME cannot be trusted");
      }
    });
  });
});
