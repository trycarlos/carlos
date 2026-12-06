/**
 * @file The root helper's handler, run as a shell script against a temporary tree with fake apk and
 * logger commands first on PATH: an unknown verb ignored, a check's state, the lock, an install that
 * keeps the previous carlos package, a rollback that adds it, and the channel switch.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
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
  bin: string;
  env: NodeJS.ProcessEnv;
  log(): string;
  state(): Record<string, unknown> | null;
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

const makeTree = (): Tree => {
  const root = mkdtempSync(join(tmpdir(), "carlos-root-"));
  const run = join(root, "run");
  const requests = join(run, "requests");
  const previous = join(root, "previous");
  const cache = join(root, "cache");
  const repositories = join(root, "repositories");
  const bin = join(root, "bin");
  for (const dir of [run, requests, previous, cache, bin]) mkdirSync(dir, { recursive: true });
  writeFileSync(join(bin, "apk"), FAKE_APK, { mode: 0o755 });
  writeFileSync(join(bin, "logger"), FAKE_LOGGER, { mode: 0o755 });
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: bin + ":" + (process.env.PATH ?? ""),
    CARLOS_ROOT_DIR: run,
    CARLOS_ROOT_PREVIOUS: previous,
    CARLOS_ROOT_CACHE: cache,
    CARLOS_ROOT_REPOSITORIES: repositories,
    FAKE_APK_LOG: join(root, "apk.log"),
    FAKE_LOGGER_LOG: join(root, "logger.log"),
    FAKE_APK_VERSION: join(root, "version.txt"),
    FAKE_APK_INFO: join(root, "info.txt"),
    FAKE_APK_MARK: join(root, "upgraded"),
  };
  return {
    root,
    run,
    requests,
    previous,
    cache,
    repositories,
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
  };
};

const run = (tree: Tree, verb: string): void => {
  const result = spawnSync("sh", [handler, "n", tree.requests, verb], { env: tree.env, encoding: "utf8" });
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
});
