/**
 * @file The root helper's handler, run as a shell script against a temporary tree with fake apk and
 * logger commands first on PATH: an unknown verb ignored, a check's state, the lock, an install that
 * keeps the previous carlos package, a rollback that adds it, the channel switch, the PIN and the
 * time zone.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const handler = fileURLToPath(new URL("../../packaging/apk/carlos/carlos-root", import.meta.url));

interface Tree {
  root: string;
  run: string;
  requests: string;
  previous: string;
  cache: string;
  repositories: string;
  shadow: string;
  userFile: string;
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
  pinState(): Record<string, unknown> | null;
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

// A made-up crypt(3): the hash names its salt and the password it was made from, so a shadow line
// the test writes by hand can match. Never a real PIN.
const FAKE_CRYPTPW = `#!/bin/sh
method=sha512
salt=
password=
while [ $# -gt 0 ]; do
  case $1 in
    -m) method=\${2:-}; shift 2 ;;
    -S) salt=\${2:-}; shift 2 ;;
    -s) IFS= read -r password; shift ;;
    *) echo "the PIN must come on stdin, not as an argument" >&2; exit 2 ;;
  esac
done
[ -n "\${FAKE_CRYPT_LOG:-}" ] && printf '%s %s ***\\n' "$method" "$salt" >> "$FAKE_CRYPT_LOG"
printf '$6$%s$%s' "$salt" "$password"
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

const FAKE_PASSWD = `#!/bin/sh
[ -n "\${FAKE_PASSWD_LOG:-}" ] && printf '%s\\n' "$*" >> "$FAKE_PASSWD_LOG"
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
  const shadow = join(root, "shadow");
  const userFile = join(root, "user");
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
  writeFileSync(join(bin, "cryptpw"), FAKE_CRYPTPW, { mode: 0o755 });
  writeFileSync(join(bin, "chpasswd"), FAKE_CHPASSWD, { mode: 0o755 });
  writeFileSync(join(bin, "passwd"), FAKE_PASSWD, { mode: 0o755 });
  writeFileSync(join(bin, "wget"), FAKE_WGET, { mode: 0o755 });
  writeFileSync(join(bin, "qmicli"), FAKE_QMICLI, { mode: 0o755 });
  writeFileSync(join(bin, "mmcli"), FAKE_MMCLI, { mode: 0o755 });
  writeFileSync(shadow, "user::0:0:::::\n");
  writeFileSync(userFile, "user\n");
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: bin + ":" + (process.env.PATH ?? ""),
    CARLOS_ROOT_DIR: run,
    CARLOS_ROOT_PREVIOUS: previous,
    CARLOS_ROOT_CACHE: cache,
    CARLOS_ROOT_REPOSITORIES: repositories,
    CARLOS_ROOT_WORLD: join(root, "world"),
    CARLOS_ROOT_SHADOW: shadow,
    CARLOS_ROOT_USER_FILE: userFile,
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
    FAKE_CRYPT_LOG: join(root, "crypt.log"),
    FAKE_CHPASSWD_LOG: join(root, "chpasswd.log"),
    FAKE_PASSWD_LOG: join(root, "passwd.log"),
    FAKE_QMICLI_LOG: join(root, "qmicli.log"),
    FAKE_MMCLI_LOG: join(root, "mmcli.log"),
  };
  return {
    root,
    run,
    requests,
    previous,
    cache,
    repositories,
    shadow,
    userFile,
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
    pinState(): Record<string, unknown> | null {
      try {
        return JSON.parse(readFileSync(pin, "utf8")) as Record<string, unknown>;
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
      const log = readFileSync(tree.env.FAKE_APK_LOG ?? "", "utf8");
      assert.match(log, new RegExp("add " + kept.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
      const state = tree.state();
      assert.equal(state?.["state"], "installed");
      assert.equal(state?.["available"], "0.1.0-r1");
      assert.equal(state?.["previous"], "");
      assert.equal(existsSync(kept), false, "the package is used up");
    });
  });

  it("changes the PIN when the current one matches shadow, and says only that", () => {
    withTree((tree) => {
      writeFileSync(tree.shadow, "user:$6$abc$2468:0:0:::::\n");
      writeFileSync(join(tree.requests, "set-pin"), "2468\n1357\n");
      run(tree, "set-pin");
      assert.equal(existsSync(join(tree.requests, "set-pin")), false, "the request is gone");
      const chpasswd = readFileSync(tree.env.FAKE_CHPASSWD_LOG ?? "", "utf8");
      assert.match(chpasswd, /args -e\n/);
      assert.match(chpasswd, /stdin user:\$6\$[A-Za-z0-9.\/]{16}\$1357\n/);
      assert.equal(tree.pinState()?.["state"], "done");
      assert.equal(tree.pinState()?.["message"], "PIN changed.");
      assert.match(tree.log(), /pin changed/);
      assert.doesNotMatch(tree.log(), /2468|1357/);
      assert.doesNotMatch(JSON.stringify(tree.pinState()), /2468|1357/);
    });
  });

  it("changes the PIN of the account that wrote the request when the image names none", () => {
    withTree((tree) => {
      const owner = userInfo().username;
      writeFileSync(tree.env.CARLOS_ROOT_USER_FILE ?? "", "");
      writeFileSync(tree.shadow, owner + "::0:0:::::\n");
      writeFileSync(join(tree.requests, "set-pin"), "\n1357\n");
      run(tree, "set-pin");
      assert.equal(tree.pinState()?.["state"], "done");
      assert.match(readFileSync(tree.env.FAKE_CHPASSWD_LOG ?? "", "utf8"), new RegExp("stdin " + owner + ":"));
    });
  });

  it("removes the PIN when the new one is empty", () => {
    withTree((tree) => {
      writeFileSync(tree.shadow, "user:$6$abc$2468:0:0:::::\n");
      writeFileSync(join(tree.requests, "set-pin"), "2468\n\n");
      run(tree, "set-pin");
      assert.equal(readFileSync(tree.env.FAKE_PASSWD_LOG ?? "", "utf8").trim(), "-d user");
      assert.equal(tree.pinState()?.["state"], "done");
      assert.equal(tree.pinState()?.["message"], "PIN removed.");
      assert.match(tree.log(), /pin changed/);
      assert.doesNotMatch(tree.log(), /2468/);
    });
  });

  it("refuses a wrong current PIN without changing anything", () => {
    withTree((tree) => {
      writeFileSync(tree.shadow, "user:$6$abc$2468:0:0:::::\n");
      writeFileSync(join(tree.requests, "set-pin"), "0000\n1357\n");
      run(tree, "set-pin");
      assert.equal(tree.pinState()?.["state"], "error");
      assert.equal(tree.pinState()?.["message"], "The current PIN is wrong.");
      assert.equal(existsSync(tree.env.FAKE_CHPASSWD_LOG ?? ""), false);
      assert.match(tree.log(), /pin refused/);
      assert.doesNotMatch(tree.log(), /0000|1357|2468/);
    });
  });

  it("refuses a malformed request, and it is gone all the same", () => {
    withTree((tree) => {
      writeFileSync(tree.shadow, "user:$6$abc$2468:0:0:::::\n");
      writeFileSync(join(tree.requests, "set-pin"), "12\n1357\n");
      run(tree, "set-pin");
      assert.equal(tree.pinState()?.["state"], "error");
      assert.equal(tree.pinState()?.["message"], "A PIN is 4 to 12 digits.");
      assert.equal(existsSync(join(tree.requests, "set-pin")), false);
      assert.match(tree.log(), /pin refused/);
      assert.doesNotMatch(tree.log(), /12|1357/);
    });
  });

  it("refuses a yescrypt password the busybox cannot hash", () => {
    withTree((tree) => {
      writeFileSync(tree.shadow, "user:$y$j9T$saltsalt$hash:0:0:::::\n");
      writeFileSync(join(tree.requests, "set-pin"), "2468\n1357\n");
      run(tree, "set-pin");
      assert.equal(tree.pinState()?.["state"], "error");
      assert.match(String(tree.pinState()?.["message"]), /cannot check/);
      assert.match(tree.log(), /pin refused/);
      assert.doesNotMatch(tree.log(), /2468|1357/);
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
      writeFileSync(tree.shadow, "user:$6$abc$2468:0:0:::::\n");
      writeFileSync(join(tree.requests, "set-pin"), "2468\n1357");
      run(tree, "set-pin");
      assert.equal(tree.pinState()?.["message"], "PIN changed.", "the new PIN is set, not taken for none");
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
