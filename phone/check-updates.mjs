#!/usr/bin/env node
/**
 * @file The update end-to-end check on a real phone: `node phone/check-updates.mjs [host]` (default
 * `pmos-wifi`; `CARLOS_MAC` names the Mac as `phone/try-packages` uses it). It builds a carlos one
 * pkgrel newer on the Mac into a scratch repository, serves it over the Mac's LAN address, points
 * the phone's /etc/apk/repositories at it, and drives Settings › Updates through the shell page:
 * Check, Install, Restart now, Go back. A finally puts the phone's repositories and carlos version
 * back, stops the server and removes the Mac's scratch folders. It never publishes anything.
 *
 * The pure helpers (the apk version, version compare, the repositories edit) are exported and
 * tested by `node --test phone/check-updates.test.mjs`.
 */
import { execFileSync, spawn } from "node:child_process";
import net from "node:net";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const DEFAULT_HOST = "pmos-wifi";
const SSH = ["-o", "BatchMode=yes", "-o", "ConnectTimeout=8", ...(process.env.CARLOS_PHONE_SSH ?? "").split(" ").filter(Boolean)];

/**
 * One ssh login held open for the whole run: carlOS's auto-suspend stays awake while someone is
 * logged in over ssh (phone/session.sh), and the run's own short ssh commands leave gaps between
 * them in which a phone with its screen off went to sleep and dropped off the network.
 * @param {string} host
 * @returns {() => void} what lets it sleep again
 */
const keepAwake = (host) => {
  const held = spawn("ssh", [...SSH, host, "sleep 7200"], { stdio: "ignore" });
  held.on("error", () => undefined);
  // Not a reason for the run to stay: it ends when the run does.
  held.unref();
  return () => {
    try {
      held.kill();
    } catch {}
  };
};
const MAC_SSH = ["-o", "BatchMode=yes", "-o", "ConnectTimeout=8"];
const FLAGS = "$HOME/.local/share/carlos/chromium-flags";
const MAX_BUFFER = 16 * 1024 * 1024;
const BUILD_TIMEOUT_MS = 2 * 60 * 60 * 1000;
const UPDATE_TIMEOUT_MS = 10 * 60 * 1000;
const REBOOT_TIMEOUT_MS = 4 * 60 * 1000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

/** The installed carlos version from `apk info -v`, or null. */
export const parseApkVersion = (text) => {
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*carlos-([0-9]\S*)(?:\s|$)/.exec(line);
    if (match !== null) return match[1] ?? null;
  }
  return null;
};

/** Split `0.3.0-r2` into the version and its pkgrel, `-r0` when none is written. */
export const versionParts = (version) => {
  const match = /^(.*?)(?:-r(\d+))?$/.exec(version.trim());
  return { version: match?.[1] ?? version, pkgrel: match?.[2] === undefined ? 0 : Number(match[2]) };
};

const tokens = (text) => (text.match(/\d+|[A-Za-z]+/g) ?? []).map((part) => (/^\d/.test(part) ? Number(part) : part));

const compareTokens = (a, b) => {
  if (typeof a === "number" && typeof b === "number") return a < b ? -1 : a > b ? 1 : 0;
  const left = String(a);
  const right = String(b);
  return left < right ? -1 : left > right ? 1 : 0;
};

/** Compare two Alpine versions (`pkgver-pkgrel`): -1, 0 or 1. */
export const compareVersions = (a, b) => {
  const left = versionParts(a);
  const right = versionParts(b);
  const leftTokens = tokens(left.version);
  const rightTokens = tokens(right.version);
  const length = Math.max(leftTokens.length, rightTokens.length);
  for (let index = 0; index < length; index += 1) {
    const compared = compareTokens(leftTokens[index] ?? 0, rightTokens[index] ?? 0);
    if (compared !== 0) return compared;
  }
  return left.pkgrel < right.pkgrel ? -1 : left.pkgrel > right.pkgrel ? 1 : 0;
};

/** Whether `a` is a newer build than `b`. */
export const isNewer = (a, b) => compareVersions(a, b) > 0;

/** The repositories file with `url` added once, at the end. */
export const addRepository = (text, url) => {
  const line = url.trim();
  if (text.split(/\r?\n/).some((entry) => entry.trim() === line)) return text;
  const base = text.length === 0 || text.endsWith("\n") ? text : text + "\n";
  return base + line + "\n";
};

/** The repositories file with every exact `url` line removed, every other line kept. */
export const removeRepository = (text, url) => {
  const line = url.trim();
  return text.split(/\r?\n/).filter((entry) => entry.trim() !== line).join("\n");
};

/** Read `pkgver` and `pkgrel` from an APKBUILD. */
export const parseApkbuild = (text) => {
  const version = /^pkgver=(.*)$/m.exec(text)?.[1]?.trim() ?? "";
  const pkgrel = /^pkgrel=(.*)$/m.exec(text)?.[1]?.trim() ?? "";
  return { version, pkgrel: pkgrel === "" ? 0 : Number(pkgrel) };
};

const summarize = (results) => {
  const count = (status) => results.filter((result) => result.status === status).length;
  const failed = count("fail");
  return { passed: count("ok"), failed, skipped: count("skip"), total: results.length, exitCode: failed > 0 ? 1 : 0 };
};

const until = async (check, ms, what) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if (await check()) return;
    } catch {}
    await sleep(200);
  }
  throw new Error("timed out: " + what);
};

const main = async () => {
  const args = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  const host = args[0] ?? DEFAULT_HOST;
  const letSleep = keepAwake(host);
  process.on("exit", letSleep);
  const mac = process.env.CARLOS_MAC ?? "";
  if (mac.length === 0) {
    console.error("usage: CARLOS_MAC=user@host node phone/check-updates.mjs [host]");
    process.exitCode = 2;
    return;
  }

  const onPhone = (command, input) => execFileSync("ssh", [...SSH, host, command], { input, encoding: "utf8", maxBuffer: MAX_BUFFER });
  const onMac = (command, input) => execFileSync("ssh", [...MAC_SSH, mac, command], { input, encoding: "utf8", maxBuffer: MAX_BUFFER });

  const results = [];
  const run = async (name, fn) => {
    try {
      const detail = await fn();
      results.push({ name, status: "ok", detail: detail ?? "" });
      console.log("ok   " + name + (detail ? "  " + detail : ""));
      return true;
    } catch (error) {
      const detail = messageOf(error);
      results.push({ name, status: "fail", detail });
      console.log("FAIL " + name + "  " + detail);
      return false;
    }
  };
  const restore = (name, fn) => run("Restore: " + name, fn);

  let originalRepositories = null;
  let repositoriesChanged = false;
  let oldVersion = null;
  let newVersion = null;
  let macAddress = "";
  let serverPort = 0;
  let serverStarted = false;
  let macTouched = false;

  let page = null;
  let relay = null;
  let savedFlags = null;
  let flagsChanged = false;

  const readFlags = () => {
    const output = onPhone("if [ -f " + FLAGS + " ]; then printf '@PRESENT@\\n'; cat " + FLAGS + "; else printf '@ABSENT@\\n'; fi");
    if (output.startsWith("@ABSENT@")) return { present: false, content: "" };
    const newline = output.indexOf("\n");
    return { present: true, content: newline < 0 ? "" : output.slice(newline + 1) };
  };

  const writeFlags = (content) => {
    const encoded = Buffer.from(content, "utf8").toString("base64");
    onPhone("mkdir -p \"$HOME/.local/share/carlos\"; printf '%s' '" + encoded + "' | base64 -d > " + FLAGS);
  };

  const restartSession = () => onPhone("pkill -x -u \"$(id -u)\" sway >/dev/null 2>&1 || true");

  const startRelay = (targetPort) => new Promise((resolve, reject) => {
    const server = net.createServer((socket) => {
      const ssh = spawn("ssh", [...SSH, host, "nc 127.0.0.1 " + String(targetPort)]);
      socket.pipe(ssh.stdin);
      ssh.stdout.pipe(socket);
      const end = () => {
        socket.destroy();
        ssh.kill();
      };
      socket.on("close", end);
      socket.on("error", end);
      ssh.on("exit", end);
      ssh.on("error", end);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });

  const connectTarget = async (localPort, timeoutMs) => {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      try {
        const list = await (await fetch("http://127.0.0.1:" + String(localPort) + "/json/list")).json();
        const target = list.find((entry) => entry.type === "app")
          ?? list.find((entry) => entry.type === "page" && typeof entry.url === "string" && !entry.url.startsWith("devtools://"));
        if (target !== undefined) {
          const ws = new WebSocket("ws://127.0.0.1:" + String(localPort) + "/devtools/page/" + target.id);
          await new Promise((resolve, reject) => {
            ws.addEventListener("open", resolve, { once: true });
            ws.addEventListener("error", reject, { once: true });
          });
          let id = 0;
          const waiting = new Map();
          ws.addEventListener("message", (event) => {
            const data = JSON.parse(event.data);
            if (data.id && waiting.has(data.id)) {
              waiting.get(data.id)(data);
              waiting.delete(data.id);
            }
          });
          ws.addEventListener("close", () => {
            for (const pending of waiting.values()) pending({ error: { message: "the page closed" } });
            waiting.clear();
          });
          const send = (method, params = {}) => new Promise((resolve) => {
            id += 1;
            waiting.set(id, resolve);
            ws.send(JSON.stringify({ id, method, params }));
          });
          const evaluate = async (expression) => {
            const answer = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
            if (answer.error !== undefined) throw new Error(answer.error.message ?? "the page refused the evaluation");
            if (answer.result?.exceptionDetails !== undefined) {
              const details = answer.result.exceptionDetails;
              throw new Error(details.exception?.description ?? details.text ?? "the page threw");
            }
            return answer.result?.result?.value;
          };
          return { page: { ws, send, evaluate }, url: target.url };
        }
      } catch {}
      await sleep(1000);
    }
    return null;
  };

  const reconnect = async (timeoutMs) => {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      const target = await connectTarget(relay.port, 15000);
      if (target !== null) {
        try {
          await until(async () => (await target.page.evaluate("typeof window.__shell === 'object'")) === true, 60000, "the automation hooks");
          return target.page;
        } catch {
          try {
            target.page.ws.close();
          } catch {}
        }
      }
      await sleep(2000);
    }
    return null;
  };

  const unlockIfLocked = async () => {
    const locked = await page.evaluate("document.body.classList.contains('locked')");
    if (!locked) return;
    await page.evaluate("window.__shell.unlock()");
    await until(async () => (await page.evaluate("document.body.classList.contains('locked')")) === false, 5000, "the lock to open without a PIN");
  };

  const openUpdates = async () => {
    await page.evaluate("window.__settings.show('updates')");
    await until(async () => (await page.evaluate("window.__settings.page()")) === "updates", 10000, "Settings › Updates");
    await until(async () => (await page.evaluate("document.querySelector('carlos-settings-updates') !== null")) === true, 10000, "the Updates page to render");
  };

  const stateText = () => page.evaluate("(() => { const el = document.querySelector('carlos-settings-updates .settings-state'); return el === null ? '' : el.textContent; })()");

  const hasButton = (needles) => page.evaluate(`(() => {
    const view = document.querySelector('carlos-settings-updates');
    if (view === null) return false;
    const wanted = ${JSON.stringify(needles)}.map((entry) => entry.toLowerCase());
    return [...view.querySelectorAll('lc-button.settings-btn')].some((button) => {
      const text = (button.textContent ?? '').toLowerCase();
      return button.disabled !== true && wanted.some((needle) => text.includes(needle));
    });
  })()`);

  const clickButton = (needles) => page.evaluate(`(() => {
    const view = document.querySelector('carlos-settings-updates');
    if (view === null) return false;
    const wanted = ${JSON.stringify(needles)}.map((entry) => entry.toLowerCase());
    const button = [...view.querySelectorAll('lc-button.settings-btn')].find((entry) => {
      const text = (entry.textContent ?? '').toLowerCase();
      return entry.disabled !== true && wanted.some((needle) => text.includes(needle));
    });
    if (button === undefined) return false;
    button.click();
    return true;
  })()`);

  const quickVisible = () => page.evaluate("(() => { const quick = document.getElementById('quicksettings'); return quick !== null && !quick.hidden; })()");

  const openQuick = async () => {
    if (await quickVisible()) return;
    await page.evaluate("window.__shell.quick()");
    await until(quickVisible, 5000, "quick settings");
  };

  const closeQuick = async () => {
    if (!(await quickVisible())) return;
    await page.evaluate("window.__shell.quick()");
    await until(async () => (await quickVisible()) === false, 5000, "quick settings to close");
  };

  const noticeTitles = async () => {
    await openQuick();
    return page.evaluate("(() => [...document.querySelectorAll('carlos-quick-notices carlos-notice .qs-message-title')].map((el) => el.textContent.trim()))()");
  };

  const sequence = async () => {
    const before = await run("Before", async () => {
      oldVersion = parseApkVersion(onPhone("apk list --installed carlos 2>/dev/null || true"));
      if (oldVersion === null) throw new Error("apk list --installed carlos names no installed version");
      originalRepositories = onPhone("cat /etc/apk/repositories");
      const service = onPhone("rc-service carlos-root status >/dev/null 2>&1 && echo started || echo stopped").trim();
      if (service !== "started") throw new Error("carlos-root is " + service + ", not started (rc-service carlos-root status)");
      const requests = onPhone("[ -d /run/carlos-root/requests ] && echo yes || echo no").trim();
      if (requests !== "yes") throw new Error("/run/carlos-root/requests does not exist");
      const groups = onPhone("id -nG").trim().split(/\s+/);
      if (!groups.includes("carlos-root")) throw new Error("the session user (" + onPhone("id -un").trim() + ") is not in the carlos-root group");
      try {
        onPhone("sudo -n true >/dev/null 2>&1");
      } catch {
        throw new Error("no passwordless sudo: this phone cannot run the update test (it stops at step 1)");
      }
      return "carlos " + oldVersion + "; carlos-root started; requests writable; sudo without a password";
    });
    if (!before) return;

    const built = await run("Build a newer carlos on the Mac", async () => {
      const parts = versionParts(oldVersion);
      newVersion = parts.version + "-r" + String(parts.pkgrel + 1);
      if (!isNewer(newVersion, oldVersion)) throw new Error("the computed version " + newVersion + " is not newer than " + oldVersion);
      if (!/^[0-9A-Za-z._-]+$/.test(parts.version)) throw new Error("the installed version " + oldVersion + " has characters the build cannot use");

      const others = onMac("pgrep -fl '[s]h /tmp/.*[.]sh' 2>/dev/null || true").trim();
      if (others.length > 0) throw new Error("another job is running on the Mac (one job in the Alpine VM at a time): " + others.split("\n")[0]);

      macTouched = true;
      const job = `export PATH=$HOME/.local/bin:/run/current-system/sw/bin:/opt/homebrew/bin:$PATH
set -eu
for t in /tmp/phone-exp.tgz /tmp/phone-exp-x86_64.tgz; do
  [ -f "$t" ] || { echo "missing $t: run phone/build.sh aarch64 and phone/build.sh x86_64" >&2; exit 1; }
done
src=/tmp/carlos-update-src
out=$HOME/carlos-packages/update-test
real=$HOME/carlos-packages/alpine/v3.24/carlos
rm -rf "$src" "$out"
mkdir -p "$src"
# Reuse the kernel (an hour to build) and the other packages the real repository already has;
# build-packages looks for it under OUT and writes the new repository there.
if [ -d "$real" ]; then
  mkdir -p "$out"
  cp -R "$real" "$out/carlos"
fi
cd "$HOME/Projects/carlos"
tar -cf - scripts packaging phone/session.sh skills/carlos/scripts | tar -xf - -C "$src"
f="$src/packaging/apk/carlos/APKBUILD"
sed "s/^pkgver=.*/pkgver=${parts.version}/" "$f" > "$f.new"
mv "$f.new" "$f"
sed "s/^pkgrel=.*/pkgrel=${parts.pkgrel + 1}/" "$f" > "$f.new"
mv "$f.new" "$f"
cd "$src"
sh scripts/build-packages "$out"
test -f "$out/carlos/aarch64/APKINDEX.tar.gz"
test -f "$out/carlos/aarch64/carlos-${newVersion}.apk"
echo DONE
`;
      onMac("cat > /tmp/carlos-update-build.sh && chmod +x /tmp/carlos-update-build.sh", job);
      onMac("nohup caffeinate -i sh /tmp/carlos-update-build.sh > /tmp/carlos-update-build.log 2>&1 < /dev/null & echo started");
      await sleep(2000);

      const end = Date.now() + BUILD_TIMEOUT_MS;
      while (Date.now() < end) {
        const running = onMac("pgrep -f '[s]h /tmp/carlos-update-build.sh' >/dev/null && echo yes || echo no").trim() === "yes";
        if (!running) break;
        await sleep(10000);
      }
      if (onMac("pgrep -f '[s]h /tmp/carlos-update-build.sh' >/dev/null && echo yes || echo no").trim() === "yes") {
        throw new Error("the Mac build is still running after " + String(Math.round(BUILD_TIMEOUT_MS / 60000)) + " min: ssh " + mac + " tail /tmp/carlos-update-build.log");
      }
      const log = onMac("tail -n 20 /tmp/carlos-update-build.log");
      if (!/^DONE$/m.test(log)) throw new Error("the Mac build did not finish: " + (log.trim().split("\n").slice(-1)[0] ?? "see /tmp/carlos-update-build.log"));
      return "built carlos " + newVersion + " into ~/carlos-packages/update-test";
    });
    if (!built) return;

    const served = await run("Serve the newer build from the Mac", async () => {
      macTouched = true;
      macAddress = onMac("ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true").trim();
      if (macAddress.length === 0) throw new Error("could not find the Mac's LAN address (ipconfig getifaddr en0/en1)");
      serverPort = Number(onMac("python3 -c 'import socket; s = socket.socket(); s.bind((\"0.0.0.0\", 0)); print(s.getsockname()[1]); s.close()'").trim());
      if (!Number.isInteger(serverPort) || serverPort <= 0) throw new Error("could not choose a free port on the Mac");
      onMac(`nohup python3 -m http.server ${String(serverPort)} --bind ${macAddress} --directory $HOME/carlos-packages/update-test > /tmp/carlos-update-http.log 2>&1 < /dev/null & echo $! > /tmp/carlos-update-http.pid; echo started`);
      serverStarted = true;
      await until(() => onMac("curl -fsS -o /dev/null http://" + macAddress + ":" + String(serverPort) + "/carlos/aarch64/APKINDEX.tar.gz && echo yes || echo no").trim() === "yes", 15000, "the Mac's http server");
      return "http://" + macAddress + ":" + String(serverPort) + "/carlos";
    });
    if (!served) return;

    const pointed = await run("Point the phone at the test repository", async () => {
      const url = "http://" + macAddress + ":" + String(serverPort) + "/carlos";
      const updated = addRepository(originalRepositories, url);
      if (updated !== originalRepositories) {
        onPhone("sudo tee /etc/apk/repositories >/dev/null", updated);
        repositoriesChanged = true;
      }
      const now = onPhone("grep -c " + "'" + url + "' /etc/apk/repositories || true").trim();
      if (now !== "1") throw new Error("the test repository line is not in /etc/apk/repositories once");
      return url;
    });
    if (!pointed) return;

    try {
      const debugged = await run("Open the shell's debugging port", async () => {
        savedFlags = readFlags();
        const match = /--remote-debugging-port=(\d+)/.exec(savedFlags.content);
        const targetPort = match !== null ? Number(match[1]) : 9222;
        relay = await startRelay(targetPort);
        let target = await connectTarget(relay.port, 6000);
        if (target === null) {
          const wanted = match !== null
            ? savedFlags.content
            : (savedFlags.content.trim().length === 0
              ? "--remote-debugging-port=9222\n"
              : savedFlags.content.trimEnd() + "\n--remote-debugging-port=9222\n");
          if (wanted !== savedFlags.content) {
            writeFlags(wanted);
            flagsChanged = true;
          }
          restartSession();
          target = await connectTarget(relay.port, 90000);
        }
        if (target === null) throw new Error("the shell page never opened its debugging port on " + String(targetPort));
        page = target.page;
        await until(async () => (await page.evaluate("typeof window.__shell === 'object'")) === true, 60000, "the automation hooks");
        await unlockIfLocked();
        return "the shell page at " + String(target.url ?? "its target");
      });
      if (!debugged) return;

      const checked = await run("Check through the page", async () => {
        await unlockIfLocked();
        await openUpdates();
        await until(async () => (await hasButton(["Check for updates", "Verificar atualizações", "Install", "Instalar"])) === true, 15000, "the Check button");
        if (await hasButton(["Check for updates", "Verificar atualizações"])) await clickButton(["Check for updates", "Verificar atualizações"]);
        await until(async () => {
          const text = await stateText();
          return text.includes(newVersion) && /available|disponível/i.test(text);
        }, UPDATE_TIMEOUT_MS, "the newer version to be offered");
        // A version is announced once (controllers/updates.js keeps the last one announced): a run
        // after an earlier one that reached this step finds it announced already, not a new notice.
        const before = await page.evaluate("localStorage.getItem('carlos.updates.announced') || ''");
        let fresh = true;
        await until(async () => {
          const titles = await noticeTitles();
          if (titles.some((title) => title.includes(newVersion) && /available|disponível/i.test(title))) return true;
          const announced = await page.evaluate("localStorage.getItem('carlos.updates.announced') || ''");
          if (announced === newVersion && before === newVersion) {
            fresh = false;
            return true;
          }
          return false;
        }, 30000, "the 'is available' notification");
        await closeQuick();
        return newVersion + (fresh ? " is offered and announced" : " is offered (announced already, by an earlier run)");
      });
      if (!checked) return;

      const installed = await run("Install through the page", async () => {
        await openUpdates();
        if (!(await clickButton(["Install", "Instalar"]))) throw new Error("the page has no Install button");
        await until(async () => {
          const text = await stateText();
          return text.includes(newVersion) && /installed|instalada/i.test(text);
        }, UPDATE_TIMEOUT_MS, "the install to finish and say it is installed");
        const version = parseApkVersion(onPhone("apk list --installed carlos 2>/dev/null || true"));
        if (version !== newVersion) throw new Error("the installed carlos is " + String(version) + ", not " + newVersion);
        const kept = onPhone("sudo ls -1 /var/lib/carlos-root/previous/ 2>/dev/null || true");
        if (!kept.split(/\r?\n/).includes("carlos-" + oldVersion + ".apk")) throw new Error("/var/lib/carlos-root/previous/ does not hold carlos-" + oldVersion + ".apk: " + kept.trim());
        if (!(await hasButton(["Restart now", "Reiniciar agora"]))) throw new Error("the page does not offer Restart now");
        return "carlos is " + newVersion + "; the previous " + oldVersion + " is kept; Restart now is offered";
      });
      if (!installed) return;

      const restarted = await run("Restart through the page", async () => {
        await openUpdates();
        if (!(await clickButton(["Restart now", "Reiniciar agora"]))) throw new Error("the page has no Restart now button");
        await until(async () => (await page.evaluate("document.querySelector('carlos-settings-updates .settings-confirm') !== null")) === true, 5000, "the restart confirmation");
        if (!(await clickButton(["Restart", "Reiniciar"]))) throw new Error("the confirmation has no Restart button");
        await until(async () => {
          try {
            await page.evaluate("1 + 1");
            return false;
          } catch {
            return true;
          }
        }, 120000, "the page to end for the restart");
        try {
          page.ws.close();
        } catch {}
        await sleep(2000);
        const next = await reconnect(REBOOT_TIMEOUT_MS);
        if (next === null) throw new Error("the session did not come back after the restart");
        page = next;
        await unlockIfLocked();
        await openUpdates();
        await until(async () => (await page.evaluate("(() => { const view = document.querySelector('carlos-settings-updates'); return view !== null && view.textContent.includes(" + JSON.stringify(newVersion) + "); })()")) === true, 60000, "the page to name the new version");
        await until(async () => {
          const titles = await noticeTitles();
          return titles.some((title) => title.includes(newVersion) && /updated|atualizado/i.test(title));
        }, 60000, "the 'Updated to carlOS' notification");
        await closeQuick();
        return "the session came back at " + newVersion + " and said 'Updated to carlOS " + newVersion + "'";
      });
      if (!restarted) return;

      const wentBack = await run("Go back through the page", async () => {
        await openUpdates();
        if (!(await hasButton(["Go back to", "Voltar para"]))) {
          const state = JSON.stringify({ state: "idle", available: "", message: "", checked: Date.now(), previous: oldVersion, changes: [] }) + "\n";
          onPhone("sudo tee /run/carlos-root/state.json >/dev/null", state);
          await page.send("Page.reload", { ignoreCache: true });
          await until(async () => (await page.evaluate("typeof window.__shell === 'object'")) === true, 60000, "the shell after the reload");
          await sleep(1000);
          await unlockIfLocked();
          await openUpdates();
          await until(async () => (await hasButton(["Go back to", "Voltar para"])) === true, 15000, "the Go back button");
        }
        if (!(await clickButton(["Go back to", "Voltar para"]))) throw new Error("the page has no Go back button");
        await until(async () => {
          const text = await stateText();
          return text.includes(oldVersion) && /installed|instalada/i.test(text);
        }, UPDATE_TIMEOUT_MS, "the rollback to finish and say it is installed");
        const version = parseApkVersion(onPhone("apk list --installed carlos 2>/dev/null || true"));
        if (version !== oldVersion) throw new Error("the installed carlos is " + String(version) + ", not " + oldVersion);
        return "carlos is " + oldVersion + " again";
      });
      if (!wentBack) return;
    } finally {
      try {
        page?.ws.close();
      } catch {}
      try {
        relay?.server.close();
      } catch {}
    }
  };

  try {
    await sequence();
  } finally {
    if (serverStarted) {
      await restore("the Mac's http server", () => {
        onMac("if [ -f /tmp/carlos-update-http.pid ]; then kill \"$(cat /tmp/carlos-update-http.pid)\" 2>/dev/null || true; fi");
        serverStarted = false;
        return "stopped";
      });
    }

    if (originalRepositories !== null && repositoriesChanged) {
      await restore("the phone's repositories", () => {
        onPhone("sudo tee /etc/apk/repositories >/dev/null", originalRepositories);
        repositoriesChanged = false;
        return "the original /etc/apk/repositories is back";
      });
    }

    if (oldVersion !== null) {
      await restore("the carlos version", () => {
        const current = parseApkVersion(onPhone("apk list --installed carlos 2>/dev/null || true"));
        if (current === oldVersion) return "carlos is still " + oldVersion;
        const kept = "/var/lib/carlos-root/previous/carlos-" + oldVersion + ".apk";
        if (onPhone("[ -f " + kept + " ] && echo yes || echo no").trim() === "yes") {
          onPhone("sudo apk add " + kept + " >/dev/null 2>&1");
        } else {
          onPhone("sudo apk add carlos=" + oldVersion + " >/dev/null 2>&1");
        }
        const after = parseApkVersion(onPhone("apk list --installed carlos 2>/dev/null || true"));
        if (after !== oldVersion) throw new Error("could not put carlos " + oldVersion + " back: apk says " + String(after));
        return "carlos is " + oldVersion + " again";
      });
    }

    if (macTouched) {
      await restore("the Mac's scratch folders", () => {
        onMac("pkill -f '[s]h /tmp/carlos-update-build.sh' 2>/dev/null || true");
        onMac("pkill -f 'carlos[-]update-src' 2>/dev/null || true");
        onMac("rm -rf /tmp/carlos-update-src /tmp/carlos-update-build.sh /tmp/carlos-update-build.log /tmp/carlos-update-http.log /tmp/carlos-update-http.pid $HOME/carlos-packages/update-test");
        return "removed";
      });
    }

    if (flagsChanged) {
      await restore("the normal session", () => {
        if (savedFlags === null) return "nothing saved";
        if (savedFlags.present) writeFlags(savedFlags.content);
        else onPhone("rm -f " + FLAGS);
        restartSession();
        return "the debugging flag is gone and the normal session is starting";
      });
    }
  }

  const summary = summarize(results);
  console.log("");
  console.log(String(summary.total) + " steps: " + String(summary.passed) + " passed, " + String(summary.failed) + " failed, " + String(summary.skipped) + " skipped");
  process.exitCode = summary.exitCode;
};

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  main().catch((error) => {
    console.error(messageOf(error));
    process.exitCode = 1;
  });
}
