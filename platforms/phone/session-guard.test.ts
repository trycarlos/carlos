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
const guard = (dir: string, script: string, env: Record<string, string> = {}): string =>
  execFileSync("sh", ["-c", 'set -e; . "$SESSION"; ' + script], {
    encoding: "utf8",
    env: { ...process.env, CARLOS_GUARD_ONLY: "1", CARLOS_STATE_DIR: dir, SESSION: session, ...env },
  });

/** This boot, as the guard sees it in a test: its id and the seconds since it booted. */
const boot = { CARLOS_BOOT_ID: "boot-now", CARLOS_UPTIME: "600" };

const linesOf = (file: string): string[] => readFileSync(file, "utf8").split("\n").filter((line) => line.length > 0);

describe("the session's crash guard", () => {
  it("keeps the last ten starts", () => {
    withState((dir) => {
      writeFileSync(join(dir, "starts"), Array.from({ length: 12 }, (_, index) => "boot-old " + String(index)).join("\n") + "\n");
      guard(dir, "guard_record_start", boot);
      const lines = linesOf(join(dir, "starts"));
      assert.equal(lines.length, 10);
      assert.equal(lines[0], "boot-old 3");
      assert.equal(lines[9], "boot-now 600", "the newest line is this boot and its uptime");
    });
  });

  it("is safe mode when this start is the third within two minutes", () => {
    withState((dir) => {
      writeFileSync(join(dir, "starts"), "boot-now 590\nboot-now 580\n");
      assert.equal(guard(dir, "guard_record_start; guard_safe && echo yes || echo no", boot).trim(), "yes");
    });
  });

  it("is not safe mode when the earlier starts are older than two minutes", () => {
    withState((dir) => {
      writeFileSync(join(dir, "starts"), "boot-now 400\nboot-now 300\n");
      assert.equal(guard(dir, "guard_record_start; guard_safe && echo yes || echo no", boot).trim(), "no");
    });
  });

  it("counts no start from an earlier boot, however its clock read: a phone with no hardware clock", () => {
    withState((dir) => {
      // Each boot of a phone with no working hardware clock starts at its image's time, so earlier
      // boots' starts had the same seconds since boot and, by the wall clock, looked recent.
      writeFileSync(join(dir, "starts"), "boot-a 40\nboot-b 41\nboot-c 40\nboot-d 42\n");
      assert.equal(guard(dir, "guard_record_start; guard_safe && echo yes || echo no", { CARLOS_BOOT_ID: "boot-e", CARLOS_UPTIME: "41" }).trim(), "no");
    });
  });

  it("ignores the wall-clock starts written before boot ids, even ones in the future", () => {
    withState((dir) => {
      const now = Math.floor(Date.now() / 1000);
      writeFileSync(join(dir, "starts"), now + 3600 + "\n" + (now - 5) + "\n" + (now + 10) + "\n");
      assert.equal(guard(dir, "guard_record_start; guard_safe && echo yes || echo no", boot).trim(), "no");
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

describe("the session's sleep guard", () => {
  it("turns a pending sleep marker into the backend's flag and removes the marker", () => {
    withState((dir) => {
      writeFileSync(join(dir, "sleep-pending"), String(Math.floor(Date.now() / 1000) - 120) + " 4 80 boot-before\n");
      assert.equal(guard(dir, 'CARLOS_RUNTIME_DIR="$CARLOS_STATE_DIR/run" guard_sleep_failed && echo yes || echo no', boot).trim(), "yes");
      assert.equal(existsSync(join(dir, "sleep-pending")), false, "the marker is gone");
      assert.equal(readFileSync(join(dir, "run", "sleep-did-not-wake"), "utf8").trim(), "1");
      assert.equal(guard(dir, 'CARLOS_RUNTIME_DIR="$CARLOS_STATE_DIR/run" guard_sleep_failed && echo yes || echo no').trim(), "no");
    });
  });

  it("leaves sleep on when the marker is hours old: a battery that ran flat asleep, not a freeze", () => {
    withState((dir) => {
      writeFileSync(join(dir, "sleep-pending"), String(Math.floor(Date.now() / 1000) - 8 * 3600) + " 4 80 boot-before\n");
      assert.equal(guard(dir, 'CARLOS_RUNTIME_DIR="$CARLOS_STATE_DIR/run" guard_sleep_failed && echo yes || echo no', boot).trim(), "no");
      assert.equal(existsSync(join(dir, "sleep-pending")), false, "the stale marker is gone");
      assert.equal(existsSync(join(dir, "run", "sleep-did-not-wake")), false, "and no flag is left");
    });
  });

  it("tells a sleep that froze from a flat battery and a session restart when the clock went back", () => {
    const flag = 'CARLOS_RUNTIME_DIR="$CARLOS_STATE_DIR/run" guard_sleep_failed && echo yes || echo no';
    const future = String(Math.floor(Date.now() / 1000) + 30 * 24 * 3600);
    withState((dir) => {
      // No hardware clock: the sleep's time is ahead of this boot's clock. Battery fine: it froze.
      writeFileSync(join(dir, "sleep-pending"), future + " 4 80 boot-before\n");
      assert.equal(guard(dir, flag, boot).trim(), "yes");
    });
    withState((dir) => {
      writeFileSync(join(dir, "sleep-pending"), future + " 4 6 boot-before\n");
      assert.equal(guard(dir, flag, boot).trim(), "no", "a battery at 6% ran out asleep");
    });
    withState((dir) => {
      writeFileSync(join(dir, "sleep-pending"), future + " 4 80 boot-now\n");
      assert.equal(guard(dir, flag, boot).trim(), "no", "the same boot: only the session restarted");
    });
  });

  it("generates a valid auto-suspend helper whose pure parts read the setting and the sleep checks", () => {
    withState((dir) => {
      const output = guard(dir, [
        'autosuspend_script > "$CARLOS_STATE_DIR/helper"',
        'sh -n "$CARLOS_STATE_DIR/helper"',
        'export CARLOS_AUTOSUSPEND_ONLY=1',
        '. "$CARLOS_STATE_DIR/helper"',
        'sleep_after_seconds "$CARLOS_STATE_DIR/missing"',
        'printf "0\\n" > "$CARLOS_STATE_DIR/zero"',
        'sleep_after_seconds "$CARLOS_STATE_DIR/zero"',
        'printf "300\\n" > "$CARLOS_STATE_DIR/300"',
        'sleep_after_seconds "$CARLOS_STATE_DIR/300"',
        'printf "bad\\n" > "$CARLOS_STATE_DIR/bad"',
        'sleep_after_seconds "$CARLOS_STATE_DIR/bad"',
      ].join("; ")).trim().split("\n");
      assert.deepEqual(output, ["30", "0", "300", "30"]);

      const reasons = guard(dir, [
        'export CARLOS_AUTOSUSPEND_ONLY=1',
        '. "$CARLOS_STATE_DIR/helper"',
        'printf "[%s]\\n" "$(sleep_blocked_reason \'s "yes"\' \'freeze mem\')"',
        'printf "[%s]\\n" "$(sleep_blocked_reason \'s "challenge"\' \'mem\')"',
        'printf "[%s]\\n" "$(sleep_blocked_reason \'s "no"\' \'mem standby\')"',
        'printf "[%s]\\n" "$(sleep_blocked_reason \'s "na"\' \'mem\')"',
        'printf "[%s]\\n" "$(sleep_blocked_reason \'s "yes"\' \'standby\')"',
      ].join("; ")).trim().split("\n");
      assert.deepEqual(reasons, [
        "[]",
        "[]",
        "[elogind does not allow suspend (AllowSuspend=no)]",
        "[elogind does not allow suspend (AllowSuspend=no)]",
        "[the kernel offers no sleep state]",
      ]);

      const pending = guard(dir, [
        'export CARLOS_AUTOSUSPEND_ONLY=1',
        '. "$CARLOS_STATE_DIR/helper"',
        'printf "[%s]\\n" "$(sleep_pending_state 100 110 2 2)"',
        'printf "[%s]\\n" "$(sleep_pending_state 100 110 2 3)"',
        'printf "[%s]\\n" "$(sleep_pending_state 100 160 2 2)"',
      ].join("; ")).trim().split("\n");
      assert.deepEqual(pending, ["[]", "[success]", "[timeout]"]);
    });
  });

  it("counts an ssh session only while it has a child process running", () => {
    withState((dir) => {
      const bin = join(dir, "bin");
      mkdirSync(bin, { recursive: true });
      const fake = join(bin, "pgrep");
      const writeFake = (children: Record<string, string>): void => {
        writeFileSync(
          fake,
          [
            "#!/bin/sh",
            'if [ "$1" = "-f" ]; then printf "41\\n42\\n"; exit 0; fi',
            'if [ "$1" = "-P" ]; then',
            '  case "$2" in',
            ...Object.entries(children).map(([pid, child]) => `    ${pid}) ${child === "" ? "exit 1" : "echo " + child + "; exit 0"} ;;`),
            "    *) exit 1 ;;",
            "  esac",
            "fi",
            "exit 1",
          ].join("\n") + "\n",
          { mode: 0o755 },
        );
      };
      const run = () =>
        guard(
          dir,
          [
            'autosuspend_script > "$CARLOS_STATE_DIR/helper"',
            "export CARLOS_AUTOSUSPEND_ONLY=1",
            '. "$CARLOS_STATE_DIR/helper"',
            "ssh_session_running && echo yes || echo no",
          ].join("; "),
          { PATH: bin + ":" + (process.env.PATH ?? "") },
        ).trim();

      writeFake({ "41": "", "42": "" });
      assert.equal(run(), "no", "an idle shared connection with no child does not hold the phone");
      writeFake({ "41": "", "42": "77" });
      assert.equal(run(), "yes", "a session with a running command does hold the phone");
    });
  });
});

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
