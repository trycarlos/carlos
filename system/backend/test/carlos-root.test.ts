/**
 * @file The root helper's handler, run as a shell script against a temporary tree with fake apk and
 * logger commands first on PATH: an unknown verb ignored, a check's state, the lock, an install that
 * keeps the previous carlos package, a rollback that adds it, the channel switch, the PIN and the
 * time zone.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const handler = fileURLToPath(new URL("../../../distribution/apk/carlos/carlos-root", import.meta.url));

interface Tree {
  root: string;
  run: string;
  requests: string;
  previous: string;
  cache: string;
  repositories: string;
  pin: string;
  zoneInfo: string;
  localtime: string;
  timezoneFile: string;
  timezoneState: string;
  simAnswer: string;
  bin: string;
  env: NodeJS.ProcessEnv;
  log(): string;
  state(): Record<string, unknown> | null;
  zoneState(): Record<string, unknown> | null;
}

const FAKE_APK = `#!/bin/sh
log=\${FAKE_APK_LOG:-}
[ -n "$log" ] && printf '%s\\n' "$*" >> "$log"
cmd=\${1:-}
case $cmd in
  update) exit 0 ;;
  version) cat "\${FAKE_APK_VERSION:-/dev/null}"; exit 0 ;;
  info)
    if [ -n "\${FAKE_APK_MARK:-}" ] && [ -f "$FAKE_APK_MARK" ]; then
      echo carlos-0.2.0-r14
    else
      cat "\${FAKE_APK_INFO:-/dev/null}"
    fi
    exit 0 ;;
  list) cat "\${FAKE_APK_LIST:-/dev/null}"; exit 0 ;;
  fetch) exit 0 ;;
  upgrade) [ -n "\${FAKE_APK_MARK:-}" ] && : > "$FAKE_APK_MARK"; exit 0 ;;
  add) exit 0 ;;
  *) exit 0 ;;
esac
`;

const FAKE_LOGGER = `#!/bin/sh
[ -n "\${FAKE_LOGGER_LOG:-}" ] && printf '%s\\n' "$*" >> "$FAKE_LOGGER_LOG"
exit 0
`;

const FAKE_CHPASSWD = `#!/bin/sh
[ -n "\${FAKE_CHPASSWD_LOG:-}" ] && printf 'args %s\\n' "$*" >> "$FAKE_CHPASSWD_LOG"
[ -n "\${FAKE_CHPASSWD_LOG:-}" ] && { printf 'stdin '; cat; printf '\\n'; } >> "$FAKE_CHPASSWD_LOG"
exit 0
`;

// A made-up wget: the repository holds a package when FAKE_WGET_HAS names its file.
const FAKE_WGET = `#!/bin/sh
out=
url=
while [ $# -gt 0 ]; do
  case $1 in
    -O) out=$2; shift 2 ;;
    -q) shift ;;
    *) url=$1; shift ;;
  esac
done
[ -n "\${FAKE_WGET_LOG:-}" ] && printf '%s\\n' "$url" >> "$FAKE_WGET_LOG"
case " \${FAKE_WGET_HAS:-} " in *" \${url##*/} "*) printf 'a package\\n' > "$out"; exit 0 ;; esac
exit 1
`;

// Record the migration helper calls without changing the account password.
const FAKE_IDENTITY_ADOPT = `#!/bin/sh
[ -n "\${FAKE_IDENTITY_ADOPT_LOG:-}" ] && printf '%s\\n' "$*" >> "$FAKE_IDENTITY_ADOPT_LOG"
exit 0
`;

// A made-up qmicli: the SIM's file attributes and records, as the phone's QMI service answers them.
const FAKE_QMICLI = `#!/bin/sh
[ -n "\${FAKE_QMICLI_LOG:-}" ] && printf '%s\\n' "$*" >> "$FAKE_QMICLI_LOG"
mode=\${FAKE_QMICLI_MODE:-ok}
args="$*"
case $args in
  *--uim-get-card-status*)
    [ "$mode" = nomodem ] && exit 1
    if [ "$mode" = nosim ]; then echo "Card state: 'absent'"; exit 0; fi
    echo "Card state: 'present'"
    exit 0 ;;
  *--uim-get-file-attributes=*)
    case $args in
      *0x5F3A,0x4F30*) printf 'Record size: 24\\nRecord count: 1\\n' ;;
      *0x6F3A*) printf 'Record size: 29\\nRecord count: 2\\n' ;;
      *0x5F3A,0x4F3A*) printf 'Record size: 29\\nRecord count: 1\\n' ;;
      *) exit 1 ;;
    esac
    exit 0 ;;
  *--uim-read-record=*)
    case $args in
      *'file=0x3F00-0x7F10-0x6F3A'*)
        echo 'Read result:'
        case $args in
          *record-number=1*) echo '41:4E:41:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:07:91:55:12:55:05:10:46:FF:FF:FF:FF:FF:FF:FF' ;;
          *) echo 'FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF' ;;
        esac ;;
      *'file=0x3F00-0x7F10-0x5F3A-0x4F30'*)
        echo 'Read result:'
        echo 'A8:0F:C0:03:4F:3A:02:C5:03:4F:09:01:C9:03:4F:21:0C:AA:05:CB:03:4F:3D:10' ;;
      *'file=0x3F00-0x7F10-0x5F3A-0x4F3A'*)
        echo 'Read result:'
        echo '80:00:4A:00:6F:00:73:00:E9:FF:FF:FF:FF:FF:FF:07:91:55:12:55:05:10:46:FF:FF:FF:FF:FF:FF:FF' ;;
      *) exit 1 ;;
    esac
    exit 0 ;;
esac
exit 1
`;

const FAKE_RFKILL = `#!/bin/sh
[ -n "\${FAKE_RFKILL_LOG:-}" ] && printf '%s\\n' "$*" >> "$FAKE_RFKILL_LOG"
exit 0
`;

const FAKE_RC_SERVICE = `#!/bin/sh
[ -n "\${FAKE_RC_SERVICE_LOG:-}" ] && printf '%s\\n' "$*" >> "$FAKE_RC_SERVICE_LOG"
if [ "\${2:-}" = status ] && [ -z "\${FAKE_RC_SERVICE_RUNNING:-}" ]; then exit 3; fi
exit 0
`;

// A made-up mmcli: one modem on QRTR, unless the test says there is none.
const FAKE_MMCLI = `#!/bin/sh
[ -n "\${FAKE_MMCLI_LOG:-}" ] && printf '%s\\n' "$*" >> "$FAKE_MMCLI_LOG"
case "$*" in
  *-J*)
    if [ -n "\${FAKE_MMCLI_EMPTY:-}" ]; then printf '{}\\n'; else printf '{"modem":{"generic":{"primary-port":"qrtr://0"}}}\\n'; fi
    exit 0 ;;
esac
exit 0
`;

const makeTree = (): Tree => {
  const root = mkdtempSync(join(tmpdir(), "carlos-root-"));
  const run = join(root, "run");
  const requests = join(run, "requests");
  const previous = join(root, "previous");
  const cache = join(root, "cache");
  const repositories = join(root, "repositories");
  const pin = join(run, "pin.json");
  const zoneInfo = join(root, "zoneinfo");
  const localtime = join(root, "localtime");
  const timezoneFile = join(root, "timezone");
  const timezoneState = join(run, "timezone.json");
  const simAnswer = join(run, "sim-phonebook.txt");
  const bin = join(root, "bin");
  for (const dir of [run, requests, previous, cache, bin, join(zoneInfo, "America"), join(zoneInfo, "Europe")]) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(join(zoneInfo, "UTC"), "UTC\n");
  writeFileSync(join(zoneInfo, "America", "Sao_Paulo"), "BR\n");
  writeFileSync(join(zoneInfo, "Europe", "Lisbon"), "PT\n");
  writeFileSync(join(bin, "apk"), FAKE_APK, { mode: 0o755 });
  writeFileSync(join(bin, "logger"), FAKE_LOGGER, { mode: 0o755 });
  writeFileSync(join(bin, "chpasswd"), FAKE_CHPASSWD, { mode: 0o755 });
  writeFileSync(join(bin, "identity-adopt"), FAKE_IDENTITY_ADOPT, { mode: 0o755 });
  writeFileSync(join(bin, "wget"), FAKE_WGET, { mode: 0o755 });
  writeFileSync(join(bin, "qmicli"), FAKE_QMICLI, { mode: 0o755 });
  writeFileSync(join(bin, "mmcli"), FAKE_MMCLI, { mode: 0o755 });
  writeFileSync(join(bin, "rfkill"), FAKE_RFKILL, { mode: 0o755 });
  writeFileSync(join(bin, "rc-service"), FAKE_RC_SERVICE, { mode: 0o755 });
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: bin + ":" + (process.env.PATH ?? ""),
    CARLOS_ROOT_DIR: run,
    CARLOS_ROOT_PREVIOUS: previous,
    CARLOS_ROOT_CACHE: cache,
    CARLOS_ROOT_REPOSITORIES: repositories,
    CARLOS_ROOT_WORLD: join(root, "world"),
    CARLOS_ROOT_IDENTITY_ADOPT: join(bin, "identity-adopt"),
    CARLOS_ROOT_ZONEINFO: zoneInfo,
    CARLOS_ROOT_LOCALTIME: localtime,
    CARLOS_ROOT_TIMEZONE_FILE: timezoneFile,
    CARLOS_ROOT_SIM_PHONEBOOK: simAnswer,
    FAKE_APK_LOG: join(root, "apk.log"),
    FAKE_LOGGER_LOG: join(root, "logger.log"),
    FAKE_APK_VERSION: join(root, "version.txt"),
    FAKE_APK_INFO: join(root, "info.txt"),
    FAKE_APK_LIST: join(root, "list.txt"),
    FAKE_APK_MARK: join(root, "upgraded"),
    FAKE_CHPASSWD_LOG: join(root, "chpasswd.log"),
    FAKE_IDENTITY_ADOPT_LOG: join(root, "identity-adopt.log"),
    FAKE_QMICLI_LOG: join(root, "qmicli.log"),
    FAKE_MMCLI_LOG: join(root, "mmcli.log"),
    FAKE_RFKILL_LOG: join(root, "rfkill.log"),
    FAKE_RC_SERVICE_LOG: join(root, "rc-service.log"),
  };
  return {
    root,
    run,
    requests,
    previous,
    cache,
    repositories,
    pin,
    zoneInfo,
    localtime,
    timezoneFile,
    timezoneState,
    simAnswer,
    bin,
    env,
    log(): string {
      try {
        return readFileSync(join(root, "logger.log"), "utf8");
      } catch {
        return "";
      }
    },
    state(): Record<string, unknown> | null {
      try {
        return JSON.parse(readFileSync(join(run, "state.json"), "utf8")) as Record<string, unknown>;
      } catch {
        return null;
      }
    },
    zoneState(): Record<string, unknown> | null {
      try {
        return JSON.parse(readFileSync(timezoneState, "utf8")) as Record<string, unknown>;
      } catch {
        return null;
      }
    },
  };
};

const run = (tree: Tree, verb: string, env: NodeJS.ProcessEnv = {}): void => {
  const result = spawnSync("sh", [handler, "n", tree.requests, verb], { env: { ...tree.env, ...env }, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
};

const withTree = (body: (tree: Tree) => void): void => {
  const tree = makeTree();
  try {
    body(tree);
  } finally {
    rmSync(tree.root, { recursive: true, force: true });
  }
};

describe("carlos-root", () => {
  it("ignores an unknown request and says so", () => {
    withTree((tree) => {
      run(tree, "self-destruct");
      assert.equal(tree.state(), null, "no state is written");
      assert.match(tree.log(), /ignoring unknown request: self-destruct/);
      assert.equal(existsSync(join(tree.requests, "self-destruct")), false);
    });
  });

  it("checks with apk and writes the changes the state names", () => {
    withTree((tree) => {
      writeFileSync(
        tree.env.FAKE_APK_VERSION ?? "",
        "Installed:                          Available:\n" +
          "musl-1.2.5-r0                       < 1.2.5-r1 main\n" +
          "carlos-0.2.0-r13                    < 0.2.0-r14 carlos\n",
      );
      run(tree, "check");
      const state = tree.state();
      assert.equal(state?.["state"], "idle");
      assert.equal(state?.["available"], "0.2.0-r14");
      assert.equal(state?.["message"], "2 updates are available.");
      assert.equal(state?.["previous"], "");
      assert.ok(typeof state?.["checked"] === "number" && (state["checked"] as number) > 0);
      assert.deepEqual(state?.["changes"], [
        { name: "carlos", from: "0.2.0-r13", to: "0.2.0-r14" },
        { name: "musl", from: "1.2.5-r0", to: "1.2.5-r1" },
      ]);
    });
  });

  it("refuses a second verb while the lock is held", () => {
    withTree((tree) => {
      writeFileSync(join(tree.requests, "check"), "1\n");
      mkdirSync(join(tree.run, "lock"));
      writeFileSync(join(tree.run, "lock", "pid"), String(process.pid) + "\n");
      run(tree, "check");
      assert.equal(tree.state(), null, "the busy helper writes nothing");
      assert.match(tree.log(), /busy, ignoring check/);
    });
  });

  it("installs after keeping the previous carlos package", () => {
    withTree((tree) => {
      writeFileSync(tree.env.FAKE_APK_INFO ?? "", "carlos-0.2.0-r13\n");
      writeFileSync(tree.env.FAKE_APK_LIST ?? "", "carlos-0.2.0-r13 aarch64 {carlos} (MIT) [installed]\n");
      writeFileSync(tree.env.FAKE_APK_VERSION ?? "", "carlos-0.2.0-r13 < 0.2.0-r14 carlos\n");
      writeFileSync(join(tree.cache, "carlos-0.2.0-r13.apk"), "the old package\n");
      run(tree, "install");
      assert.equal(existsSync(join(tree.previous, "carlos-0.2.0-r13.apk")), true, "the old package is kept");
      const state = tree.state();
      assert.equal(state?.["state"], "installed");
      assert.equal(state?.["previous"], "0.2.0-r13");
      assert.equal(state?.["available"], "0.2.0-r14");
      assert.deepEqual(state?.["changes"], [{ name: "carlos", from: "0.2.0-r13", to: "0.2.0-r14" }]);
    });
  });

  it("keeps the previous package from apk's cache under its hashed name", () => {
    withTree((tree) => {
      writeFileSync(tree.env.FAKE_APK_INFO ?? "", "carlos-0.3.5-r0\n");
      writeFileSync(tree.env.FAKE_APK_LIST ?? "", "carlos-0.3.5-r0 aarch64 {carlos} (MIT) [installed]\n");
      writeFileSync(tree.env.FAKE_APK_VERSION ?? "", "carlos-0.3.5-r0 < 0.3.6-r0 carlos\n");
      writeFileSync(join(tree.cache, "carlos-0.3.5-r0.1a2b3c4d.apk"), "the old package\n");
      run(tree, "install");
      assert.equal(existsSync(join(tree.previous, "carlos-0.3.5-r0.apk")), true);
      assert.equal(tree.state()?.["previous"], "0.3.5-r0");
    });
  });

  it("downloads the previous package from carlOS's repository when apk has none, signature checked", () => {
    withTree((tree) => {
      writeFileSync(tree.repositories, "https://dl-cdn.alpinelinux.org/alpine/v3.24/main\nhttps://packages.trycarlos.dev/alpine/v3.24/carlos\n");
      writeFileSync(tree.env.FAKE_APK_INFO ?? "", "carlos-0.3.5-r0\n");
      writeFileSync(tree.env.FAKE_APK_LIST ?? "", "carlos-0.3.5-r0 aarch64 {carlos} (MIT) [installed]\n");
      writeFileSync(tree.env.FAKE_APK_VERSION ?? "", "carlos-0.3.5-r0 < 0.3.6-r0 carlos\n");
      const log = join(tree.root, "wget.log");
      run(tree, "install", { FAKE_WGET_HAS: "carlos-0.3.5-r0.apk", FAKE_WGET_LOG: log });
      assert.equal(existsSync(join(tree.previous, "carlos-0.3.5-r0.apk")), true, "kept from the repository");
      assert.equal(tree.state()?.["previous"], "0.3.5-r0");
      assert.match(readFileSync(log, "utf8"), /^https:\/\/packages\.trycarlos\.dev\/alpine\/v3\.24\/carlos\/[a-z0-9_]+\/carlos-0\.3\.5-r0\.apk$/m);
      assert.match(readFileSync(tree.env.FAKE_APK_LOG ?? "", "utf8"), /verify .*carlos-0\.3\.5-r0\.apk/);
      assert.equal(existsSync(join(tree.previous, ".download")), false);
    });
  });

  it("releases carlOS's packages pinned to a file before it installs, and nothing else", () => {
    withTree((tree) => {
      const world = tree.env.CARLOS_ROOT_WORLD ?? "";
      writeFileSync(world, "busybox\ncarlos><Q19YNd5UM2CH5evQb=\ncarlos-autologin><Q1pp=\ncarlos-release=0.3.0-r0\ncarlos-sample-music\nfoo><Q1x=\n");
      writeFileSync(tree.env.FAKE_APK_INFO ?? "", "carlos-0.3.0-r0\n");
      writeFileSync(tree.env.FAKE_APK_VERSION ?? "", "carlos-0.3.0-r0 < 0.3.0-r1 carlos\n");
      run(tree, "install");
      assert.equal(readFileSync(world, "utf8"), "busybox\ncarlos\ncarlos-autologin\ncarlos-release\ncarlos-sample-music\nfoo><Q1x=\n");
    });
  });

  it("rolls back by adding the kept package", () => {
    withTree((tree) => {
      const kept = join(tree.previous, "carlos-0.1.0-r1.apk");
      writeFileSync(kept, "the package to go back to\n");
      run(tree, "rollback");
      assert.equal(readFileSync(tree.env.FAKE_IDENTITY_ADOPT_LOG ?? "", "utf8"), "release\n", "the secret is handed back");
      const log = readFileSync(tree.env.FAKE_APK_LOG ?? "", "utf8");
      assert.match(log, new RegExp("add " + kept.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      const state = tree.state();
      assert.equal(state?.["state"], "installed");
      assert.equal(state?.["available"], "0.1.0-r1");
      assert.equal(state?.["previous"], "");
      assert.equal(existsSync(kept), false, "the package is used up");
    });
  });

  it("removes a set-pin request and writes no pin.json", () => {
    withTree((tree) => {
      writeFileSync(join(tree.requests, "set-pin"), "0000\n1357\n");
      run(tree, "set-pin");
      assert.equal(existsSync(join(tree.requests, "set-pin")), false, "the request is gone");
      assert.equal(existsSync(tree.pin), false, "no pin.json is written");
    });
  });

  it("keeps the devices repository line when the channel changes", () => {
    withTree((tree) => {
      writeFileSync(
        tree.repositories,
        "https://packages.trycarlos.dev/alpine/v3.24/carlos\nhttps://packages.trycarlos.dev/alpine/v3.24/devices\n",
      );
      run(tree, "channel-testing");
      assert.equal(
        readFileSync(tree.repositories, "utf8"),
        "https://packages.trycarlos.dev/alpine/v3.24/devices\nhttps://packages.trycarlos.dev/alpine/v3.24/carlos/testing\n",
      );
      run(tree, "channel-stable");
      assert.equal(
        readFileSync(tree.repositories, "utf8"),
        "https://packages.trycarlos.dev/alpine/v3.24/devices\nhttps://packages.trycarlos.dev/alpine/v3.24/carlos\n",
      );
    });
  });

  it("switches the carlOS repository line between stable and testing", () => {
    withTree((tree) => {
      writeFileSync(
        tree.repositories,
        "https://dl-cdn.alpinelinux.org/alpine/v3.24/main\nhttps://packages.trycarlos.dev/alpine/v3.24/carlos\n",
      );
      run(tree, "channel-testing");
      assert.equal(
        readFileSync(tree.repositories, "utf8"),
        "https://dl-cdn.alpinelinux.org/alpine/v3.24/main\nhttps://packages.trycarlos.dev/alpine/v3.24/carlos/testing\n",
      );
      run(tree, "channel-stable");
      assert.equal(
        readFileSync(tree.repositories, "utf8"),
        "https://dl-cdn.alpinelinux.org/alpine/v3.24/main\nhttps://packages.trycarlos.dev/alpine/v3.24/carlos\n",
      );
      assert.equal(tree.state()?.["state"], "idle");
    });
  });

  it("reads a request whose last line has no newline", () => {
    withTree((tree) => {
      writeFileSync(join(tree.requests, "timezone"), "America/Sao_Paulo");
      run(tree, "timezone");
      assert.equal(tree.zoneState()?.["zone"], "America/Sao_Paulo");
    });
  });

  it("sets the time zone's link and /etc/timezone from the request", () => {
    withTree((tree) => {
      writeFileSync(join(tree.requests, "timezone"), "America/Sao_Paulo\n");
      run(tree, "timezone");
      assert.equal(existsSync(join(tree.requests, "timezone")), false, "the request is gone");
      assert.equal(readlinkSync(tree.localtime), join(tree.zoneInfo, "America", "Sao_Paulo"));
      assert.equal(readFileSync(tree.timezoneFile, "utf8"), "America/Sao_Paulo\n");
      assert.equal(tree.zoneState()?.["state"], "idle");
      assert.equal(tree.zoneState()?.["zone"], "America/Sao_Paulo");
      assert.match(String(tree.zoneState()?.["message"]), /America\/Sao_Paulo/);
      assert.match(tree.log(), /time zone set to America\/Sao_Paulo/);
    });
  });

  it("refuses a zone path that escapes /usr/share/zoneinfo", () => {
    withTree((tree) => {
      writeFileSync(tree.localtime, "not a link yet\n");
      writeFileSync(tree.timezoneFile, "UTC\n");
      writeFileSync(join(tree.requests, "timezone"), "../etc/passwd\n");
      run(tree, "timezone");
      assert.equal(existsSync(join(tree.requests, "timezone")), false, "the request is gone");
      assert.equal(readFileSync(tree.localtime, "utf8"), "not a link yet\n");
      assert.equal(readFileSync(tree.timezoneFile, "utf8"), "UTC\n");
      assert.equal(tree.zoneState()?.["state"], "error");
      assert.match(tree.log(), /time zone refused/);
    });
  });

  it("refuses an absent zone and garbage, changing nothing", () => {
    withTree((tree) => {
      writeFileSync(tree.localtime, "not a link yet\n");
      writeFileSync(tree.timezoneFile, "UTC\n");
      for (const asked of ["Nowhere/Atlantis\n", "not a zone! #\n"]) {
        writeFileSync(join(tree.requests, "timezone"), asked);
        run(tree, "timezone");
        assert.equal(existsSync(join(tree.requests, "timezone")), false, "the request is gone");
        assert.equal(readFileSync(tree.localtime, "utf8"), "not a link yet\n");
        assert.equal(readFileSync(tree.timezoneFile, "utf8"), "UTC\n");
        assert.equal(tree.zoneState()?.["state"], "error");
        assert.match(tree.log(), /time zone refused/);
      }
    });
  });

  it("unblocks Bluetooth with rfkill and starts its OpenRC service only when stopped", () => {
    withTree((tree) => {
      writeFileSync(join(tree.requests, "bluetooth-up"), "ignored arguments\n");
      run(tree, "bluetooth-up");
      assert.equal(existsSync(join(tree.requests, "bluetooth-up")), false, "the request is gone");
      assert.equal(readFileSync(tree.env.FAKE_RFKILL_LOG ?? "", "utf8").trim(), "unblock bluetooth");
      assert.equal(readFileSync(tree.env.FAKE_RC_SERVICE_LOG ?? "", "utf8"), "bluetooth status\nbluetooth start\n");

      writeFileSync(tree.env.FAKE_RC_SERVICE_LOG ?? "", "");
      run(tree, "bluetooth-up", { FAKE_RC_SERVICE_RUNNING: "1" });
      assert.equal(readFileSync(tree.env.FAKE_RC_SERVICE_LOG ?? "", "utf8"), "bluetooth status\n", "a running service is not started again");
      assert.match(tree.log(), /bluetooth-up: started bluetooth/);
    });
  });

  it("unblocks Bluetooth by writing 0 to its rfkill soft files when rfkill is missing", () => {
    withTree((tree) => {
      const rfkillDir = join(tree.root, "rfkill");
      mkdirSync(join(rfkillDir, "rfkill0"), { recursive: true });
      mkdirSync(join(rfkillDir, "rfkill1"), { recursive: true });
      writeFileSync(join(rfkillDir, "rfkill0", "type"), "bluetooth\n");
      writeFileSync(join(rfkillDir, "rfkill0", "soft"), "1\n");
      writeFileSync(join(rfkillDir, "rfkill1", "type"), "wlan\n");
      writeFileSync(join(rfkillDir, "rfkill1", "soft"), "1\n");
      run(tree, "bluetooth-up", { CARLOS_ROOT_RFKILL: "missing-rfkill", CARLOS_ROOT_RFKILL_DIR: rfkillDir });
      assert.equal(readFileSync(join(rfkillDir, "rfkill0", "soft"), "utf8").trim(), "0");
      assert.equal(readFileSync(join(rfkillDir, "rfkill1", "soft"), "utf8").trim(), "1", "other radios are left alone");
      assert.equal(readFileSync(tree.env.FAKE_RC_SERVICE_LOG ?? "", "utf8"), "bluetooth status\nbluetooth start\n");
    });
  });

  it("reads the SIM's classic and USIM phonebooks over qmicli, read only", () => {
    withTree((tree) => {
      writeFileSync(join(tree.requests, "sim-phonebook"), "token-1\n");
      run(tree, "sim-phonebook");
      assert.equal(existsSync(join(tree.requests, "sim-phonebook")), false, "the request is gone");
      const answer = readFileSync(tree.simAnswer, "utf8");
      assert.match(answer, /^token token-1$/m);
      assert.match(answer, /^ADN 1 41:4E:41:/m, "the GSM name and number came from the classic ADN");
      assert.match(answer, /^USIM 1 80:/m, "the UCS2 name came from the USIM ADN the PBR names");
      assert.doesNotMatch(answer, /^ADN 2 /m, "an all-FF record is left out");
      assert.doesNotMatch(answer, /^error /m);
      const log = readFileSync(tree.env.FAKE_QMICLI_LOG ?? "", "utf8");
      assert.match(log, /--uim-read-record=record-number=1,record-length=29,file=0x3F00-0x7F10-0x5F3A-0x4F3A/);
      assert.doesNotMatch(log, /--uim-write|--uim-set|--uim-reset/, "nothing is written to the SIM");
      assert.match(tree.log(), /sim phonebook read/);
    });
  });

  it("answers no modem when there is none to read the SIM with", () => {
    withTree((tree) => {
      writeFileSync(join(tree.requests, "sim-phonebook"), "token-2\n");
      run(tree, "sim-phonebook", { FAKE_QMICLI_MODE: "nomodem", FAKE_MMCLI_EMPTY: "1" });
      assert.equal(readFileSync(tree.simAnswer, "utf8"), "token token-2\nerror no-modem\n");
      assert.match(tree.log(), /sim phonebook: no modem/);
    });
  });

  it("answers no SIM when the modem holds no card", () => {
    withTree((tree) => {
      writeFileSync(join(tree.requests, "sim-phonebook"), "token-3\n");
      run(tree, "sim-phonebook", { FAKE_QMICLI_MODE: "nosim" });
      assert.equal(readFileSync(tree.simAnswer, "utf8"), "token token-3\nerror no-sim\n");
      assert.match(tree.log(), /sim phonebook: no SIM/);
    });
  });
});
