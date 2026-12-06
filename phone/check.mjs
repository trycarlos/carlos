import { execFileSync, spawn } from "node:child_process";
import net from "node:net";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const DEFAULT_HOST = "pmos-wifi";
const DEFAULT_MAX_PSS_MIB = 900;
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
const FLAGS = "$HOME/.local/share/carlos/chromium-flags";
const JOURNAL = "$HOME/.local/state/carlos/journal.log";
const MAX_BUFFER = 16 * 1024 * 1024;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

class Skip extends Error {}

export const parseApkVersion = (text) => {
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*carlos-([0-9]\S*)(?:\s|$)/.exec(line);
    if (match !== null) return match[1] ?? null;
  }
  return null;
};

export const crashedServices = (text) => {
  const names = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*(\S+)\s+\[\s*crashed\s*\]/.exec(line);
    if (match !== null && typeof match[1] === "string") names.push(match[1]);
  }
  return names;
};

export const journalErrors = (text, limit = 200) => {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  return lines.slice(-limit).filter((line) => {
    const level = line.trim().split(/\s+/)[1] ?? "";
    return level.toLowerCase() === "error";
  });
};

export const pssMiB = (text) => {
  let kib = 0;
  for (const line of text.split(/\r?\n/)) {
    const match = /^Pss:\s+(\d+)\s+kB/.exec(line);
    if (match !== null) kib += Number(match[1]);
  }
  return kib / 1024;
};

export const summarize = (results) => {
  const count = (status) => results.filter((result) => result.status === status).length;
  const failed = count("fail");
  return {
    passed: count("ok"),
    failed,
    skipped: count("skip"),
    total: results.length,
    exitCode: failed > 0 ? 1 : 0,
  };
};

const until = async (check, ms, what) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if (await check()) return;
    } catch {}
    await sleep(100);
  }
  throw new Error("timed out: " + what);
};

const main = async () => {
  const args = process.argv.slice(2);
  const positional = [];
  let maxPss = DEFAULT_MAX_PSS_MIB;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === undefined) continue;
    if (arg === "--max-pss-mib") {
      maxPss = Number(args[index + 1]);
      index += 1;
    } else if (arg.startsWith("--max-pss-mib=")) {
      maxPss = Number(arg.slice("--max-pss-mib=".length));
    } else if (!arg.startsWith("--")) {
      positional.push(arg);
    }
  }
  const host = positional[0] ?? DEFAULT_HOST;
  const letSleep = keepAwake(host);
  process.on("exit", letSleep);
  if (!Number.isFinite(maxPss) || maxPss <= 0) {
    console.error("usage: node phone/check.mjs [host] [--max-pss-mib 900]");
    process.exit(2);
  }

  const onPhone = (command, input) => execFileSync("ssh", [...SSH, host, command], { input, encoding: "utf8", maxBuffer: MAX_BUFFER });

  const results = [];
  const run = async (name, fn) => {
    try {
      const detail = await fn();
      results.push({ name, status: "ok", detail: detail ?? "" });
      console.log("ok   " + name + (detail ? "  " + detail : ""));
    } catch (error) {
      if (error instanceof Skip) {
        results.push({ name, status: "skip", detail: error.message });
        console.log("ok   " + name + "  skipped (" + error.message + ")");
      } else {
        const detail = messageOf(error);
        results.push({ name, status: "fail", detail });
        console.log("FAIL " + name + "  " + detail);
      }
    }
  };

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

  // A new session without root (phone images have no sudo): the person's sway ends, and greetd's
  // autologin starts the next session. Each counts as a start for the crash guard, which takes
  // three within two minutes for a crash loop: the check restarts twice, so run it once at a time.
  const restartSession = () => onPhone("pkill -x -u \"$(id -u)\" sway >/dev/null 2>&1 || true");

  const restoreFlags = (saved) => {
    if (saved.present) writeFlags(saved.content);
    else onPhone("rm -f " + FLAGS);
    restartSession();
  };

  const pinRequired = () => {
    const output = onPhone([
      "helper=''",
      "for h in /usr/sbin/unix_chkpwd /sbin/unix_chkpwd; do",
      "  if [ -x \"$h\" ]; then helper=\"$h\"; break; fi",
      "done",
      "if [ -z \"$helper\" ]; then echo no; exit 0; fi",
      "printf '\\000' | \"$helper\" \"$(id -un)\" nullok >/dev/null 2>&1",
      "if [ $? -eq 0 ]; then echo no; else echo yes; fi",
    ].join("\n"));
    return output.trim() === "yes";
  };

  let page = null;
  let relay = null;
  let savedFlags = null;
  let flagsChanged = false;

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

  await run("Reach", async () => {
    const version = parseApkVersion(onPhone("apk list --installed carlos 2>/dev/null || true"));
    if (version === null) throw new Error("apk list --installed carlos names no installed version");
    const crashed = crashedServices(onPhone("rc-status -a 2>/dev/null || rc-status 2>/dev/null || true"));
    if (crashed.length > 0) throw new Error("crashed services: " + crashed.join(", "));
    return "carlos " + version + "; no crashed services";
  });

  await run("Session up", async () => {
    const backend = onPhone("pgrep -f '[c]arlos-shell' || true").trim();
    if (backend.length === 0) throw new Error("the backend is not running");
    const chromium = onPhone("pgrep -f '/usr/lib/[c]hromium/chromium' || true").trim();
    if (chromium.length === 0) throw new Error("Chromium is not running");
    const journal = onPhone("if [ -f " + JOURNAL + " ]; then tail -n 200 " + JOURNAL + "; else echo '@MISSING@'; fi");
    if (journal.includes("@MISSING@")) throw new Error("the journal is missing at " + JOURNAL.replace("$HOME", "~"));
    const errors = journalErrors(journal);
    if (errors.length > 0) throw new Error("the last 200 journal lines have an error: " + errors[0]);
    return "backend and Chromium running; the last 200 journal lines have no error";
  });

  try {
    await run("Debugging port", async () => {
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
      return "the shell page at " + String(target.url ?? "its target");
    });

    await run("Lock", async () => {
      if (page === null) throw new Error("there is no shell page to drive");
      const locked = () => page.evaluate("document.body.classList.contains('locked')");
      const pin = pinRequired();
      if (pin) {
        throw new Skip("a PIN is set; the lock was not driven and no PIN was typed" + (await locked() ? " (it was already up)" : ""));
      }
      if (!(await locked())) {
        await page.evaluate("window.__shell.lock()");
        await until(locked, 5000, "the lock to come up");
      }
      await page.evaluate("window.__shell.unlock()");
      await until(async () => (await locked()) === false, 5000, "the lock to open");
      return "locks and unlocks";
    });

    await run("Home", async () => {
      if (page === null) throw new Error("there is no shell page to drive");
      await page.evaluate("window.__shell.home()");
      await until(async () => (await page.evaluate(`(() => {
        if (document.body.classList.contains('locked')) return false;
        const frame = document.querySelector('carlos-start carlos-component-frame');
        if (frame !== null && frame.shown === true) return true;
        return document.querySelectorAll('carlos-start .home-grid > *').length > 0;
      })()`)) === true, 15000, "the home to be drawn");
      return "the home is drawn";
    });

    await run("Type", async () => {
      if (page === null) throw new Error("there is no shell page to drive");
      await page.evaluate("window.__shell.search()");
      await until(async () => (await page.evaluate(`(() => {
        const input = document.querySelector('.search-field input');
        const keyboard = document.querySelector('carlos-keyboard');
        return input !== null && document.activeElement === input && keyboard !== null && keyboard.hidden === false;
      })()`)) === true, 15000, "the search field and the keyboard");
      const fieldLength = () => page.evaluate("(() => { const input = document.querySelector('.search-field input'); return input === null ? -1 : input.value.length; })()");
      for (const base of "carlos") {
        const before = await fieldLength();
        const point = await page.evaluate(`(() => {
          const key = document.querySelector('button.key[data-base="${base}"]');
          if (key === null) return null;
          const rect = key.getBoundingClientRect();
          return [rect.left + rect.width / 2, rect.top + rect.height / 2];
        })()`);
        if (!Array.isArray(point)) throw new Error("the keyboard has no key for '" + base + "'");
        await page.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: point[0], y: point[1], id: 1 }] });
        await sleep(40);
        await page.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await until(async () => (await fieldLength()) > before, 5000, "the key '" + base + "' to reach the field");
      }
      const value = await page.evaluate("document.querySelector('.search-field input').value");
      if (value !== "carlos") throw new Error("the field says " + JSON.stringify(value) + ", not \"carlos\"");
      await page.evaluate(`(() => {
        const input = document.querySelector('.search-field input');
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
      await page.evaluate("window.__shell.home()");
      await until(async () => (await page.evaluate("document.querySelector('carlos-search').hidden")) === true, 5000, "the search to close");
      return "typed carlos with the keyboard and cleared it";
    });

    await run("Open and close an app", async () => {
      if (page === null) throw new Error("there is no shell page to drive");
      const opened = await page.evaluate("window.__shell.open('settings')");
      if (opened !== true) throw new Error("Settings did not open");
      await until(async () => (await page.evaluate(`(() => {
        return window.__shell.windows().some((entry) => entry.id === 'settings' && entry.focused);
      })()`)) === true, 10000, "Settings in front");
      await page.evaluate("window.__shell.home()");
      await until(async () => (await page.evaluate("document.body.classList.contains('home')")) === true, 10000, "the home again");
      return "Settings opened and the home came back";
    });

    await run("Sleep and wake", async () => {
      if (page === null) throw new Error("there is no shell page to drive");
      const screen = onPhone("sh -s", [
        "uid=$(id -u)",
        "export XDG_RUNTIME_DIR=\"${XDG_RUNTIME_DIR:-/run/user/$uid}\"",
        // The running sway's socket (sway-ipc.<uid>.<pid>.sock): a restarted session leaves the old ones.
        "sock=''",
        "for s in \"$XDG_RUNTIME_DIR\"/sway-ipc.*.sock; do p=${s%.sock}; p=${p##*.}; kill -0 \"$p\" 2>/dev/null && sock=$s; done",
        "[ -n \"$sock\" ] && export SWAYSOCK=\"$sock\"",
        "[ -n \"$SWAYSOCK\" ] || { echo no-sway; exit 0; }",
        "swaymsg output '*' power off >/dev/null 2>&1",
        "sleep 1",
        "on=0",
        "for i in 1 2 3 4 5 6; do",
        "  swaymsg output '*' power on >/dev/null 2>&1",
        "  swaymsg output '*' power on >/dev/null 2>&1",
        "  if swaymsg -r -t get_outputs 2>/dev/null | grep -q '\"power\": true'; then on=1; break; fi",
        "  sleep 0.2",
        "done",
        "[ \"$on\" -eq 1 ] && echo on || echo off",
      ].join("\n")).trim();
      if (screen !== "on") throw new Error("the screen did not come back on (" + screen + ")");
      await until(async () => (await page.evaluate("1 + 1")) === 2, 15000, "the shell after wake");
      const locked = await page.evaluate("document.body.classList.contains('locked')");
      if (locked && !pinRequired()) {
        await page.evaluate("window.__shell.unlock()");
        await until(async () => (await page.evaluate("document.body.classList.contains('locked')")) === false, 5000, "the shell to open after waking");
      }
      return "the screen went off and on; the shell still answers";
    });

    await run("Permissions", async () => {
      if (page === null) throw new Error("there is no shell page to drive");
      const promptOpen = await page.evaluate("document.querySelector('carlos-permission-prompt .perm-actions') !== null");
      if (promptOpen) throw new Error("the permission prompt is open");
      const hasSettings = await page.evaluate("typeof window.__settings === 'object'");
      if (hasSettings !== true) throw new Skip("no __settings hook to open Settings › Privacy › Permissions");
      await page.evaluate("window.__settings.show('permissions')");
      await until(async () => (await page.evaluate("window.__settings.page()")) === "permissions", 10000, "Settings › Permissions");
      await until(async () => (await page.evaluate(`(() => {
        const view = document.querySelector('carlos-settings-permissions');
        if (view === null) return false;
        const text = view.textContent ?? '';
        return text.includes('Camera') && text.includes('Microphone');
      })()`)) === true, 10000, "Settings › Permissions to render");
      return "no prompt is open; Settings › Permissions renders";
    });

    await run("Memory", async () => {
      const smaps = onPhone("for p in $(pgrep -f '/usr/lib/[c]hromium/chromium'); do cat /proc/$p/smaps_rollup 2>/dev/null; done");
      const pss = pssMiB(smaps);
      if (pss <= 0) throw new Error("could not read Chromium's PSS");
      const detail = pss.toFixed(0) + " MiB (limit " + String(maxPss) + " MiB)";
      if (pss > maxPss) throw new Error(detail);
      return detail;
    });
  } finally {
    try {
      page?.ws.close();
    } catch {}
    try {
      relay?.server.close();
    } catch {}
    if (flagsChanged) {
      await run("Restore session", async () => {
        restoreFlags(savedFlags);
        return "the normal session is back";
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
