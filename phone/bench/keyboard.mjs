// phone/bench/keyboard.mjs HOST: the keyboard's frame measured on the phone (docs/components.md,
// "The cost of a frame"; shell/test/keyboard-package.e2e.test.ts does the same on the laptop). It
// installs the probe keyboard (shell/test/fixtures/keyboard-probe) among the phone's system
// packages, opens Chromium's debugging port on the phone's loopback for one session, and from here,
// through ssh and nc (the phone's sshd forwards nothing), types 40 keys into the search field with
// carlOS's own keyboard and 40 with the probe in its frame, timing each from the touch's end to the
// field's input event on the phone's own clock (the Wi-Fi's round trip taken off), and reads
// Chromium's memory with each. Then it takes all of it away again
// and restarts the session. HOST is an ssh destination (user@address); the phone must be awake.
import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import net from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const host = process.argv[2];
if (!host) {
  console.error("usage: node phone/bench/keyboard.mjs user@phone");
  process.exit(2);
}
const here = dirname(fileURLToPath(import.meta.url));
const probe = join(here, "..", "..", "shell", "test", "fixtures", "keyboard-probe");
const SSH = ["-o", "BatchMode=yes", "-o", "ConnectTimeout=8", ...(process.env.CARLOS_PHONE_SSH ?? "").split(" ").filter(Boolean)];
const SAMPLES = 40;
const APPS = "/usr/lib/carlos/share/carlos-shell/apps";
const FLAGS = "~/.local/share/carlos/chromium-flags";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** @param {string} command @param {string} [input] */
const onPhone = (command, input) => execFileSync("ssh", [...SSH, host, command], { input, encoding: "utf8" });

const record = readFileSync(join(probe, "app.json"), "utf8");
const page = readFileSync(join(probe, "bundle", "index.html"), "utf8");
const files = readFileSync(join(probe, "bundle", "files.json"), "utf8");

const install = () => {
  const script = [
    "set -e",
    "sudo sh -c 'nohup setsid elogind-inhibit --what=sleep --who=dev --why=keyboard-bench --mode=block sleep 1800 > /dev/null 2>&1 < /dev/null &'",
    `sudo mkdir -p ${APPS}/keyboard-probe/1.0.0`,
    `echo ${Buffer.from(record).toString("base64")} | base64 -d | sudo tee ${APPS}/keyboard-probe/app.json > /dev/null`,
    `echo ${Buffer.from(page).toString("base64")} | base64 -d | sudo tee ${APPS}/keyboard-probe/1.0.0/index.html > /dev/null`,
    `echo ${Buffer.from(files).toString("base64")} | base64 -d | sudo tee ${APPS}/keyboard-probe/1.0.0/files.json > /dev/null`,
    `echo 1.0.0 | sudo tee ${APPS}/keyboard-probe/current > /dev/null`,
    `echo --remote-debugging-port=9222 > ${FLAGS}`,
    "sudo rc-service greetd restart > /dev/null 2>&1",
  ].join("\n");
  onPhone("sh -s", script);
};

const uninstall = () => {
  onPhone(`sudo rm -rf ${APPS}/keyboard-probe; rm -f ${FLAGS}; sudo rc-service greetd restart > /dev/null 2>&1; sudo pkill -f 'why=[k]eyboard-bench'; true`);
};

/** Chromium's memory on the phone: the summed PSS of every one of its processes, in MiB. */
const chromiumPss = () => Number(onPhone("for p in $(pgrep -f /usr/lib/chromium/chromium); do awk '/^Pss:/ {print $2}' /proc/$p/smaps_rollup 2>/dev/null; done | awk '{s+=$1} END {print s/1024}'").trim());

/** A relay from 127.0.0.1:9333 here to the phone's debugging port. */
const relay = () => net.createServer((socket) => {
  const ssh = spawn("ssh", [...SSH, host, "nc 127.0.0.1 9222"]);
  socket.pipe(ssh.stdin);
  ssh.stdout.pipe(socket);
  const end = () => {
    socket.destroy();
    ssh.kill();
  };
  socket.on("close", end);
  ssh.on("exit", end);
  socket.on("error", end);
}).listen(9333, "127.0.0.1");

const connect = async () => {
  for (let i = 0; i < 90; i += 1) {
    try {
      const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
      const app = list.find((target) => target.type === "app");
      if (app !== undefined) {
        const ws = new WebSocket("ws://127.0.0.1:9333/devtools/page/" + app.id);
        await new Promise((resolve, reject) => {
          ws.addEventListener("open", resolve, { once: true });
          ws.addEventListener("error", reject, { once: true });
        });
        let id = 0;
        const waiting = new Map();
        ws.addEventListener("message", (message) => {
          const data = JSON.parse(message.data);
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
        const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
        return { ws, send, evaluate };
      }
    } catch {}
    await sleep(1000);
  }
  throw new Error("carlOS's page never opened its debugging port");
};

/** @param {number[]} values */
const summary = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  return { median: at(0.5), p90: at(0.9), max: sorted.at(-1) };
};

const until = async (check, ms, what) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await sleep(100);
  }
  throw new Error("timed out: " + what);
};

const main = async () => {
  console.log("installing the probe and restarting the session");
  install();
  const server = relay();
  try {
    await sleep(8000);
    const page = await connect();
    await until(async () => (await page.evaluate("typeof window.__shell === 'object'")) === true, 60000, "the automation hooks");
    await page.evaluate("window.__shell.useKeyboard('')");
    await page.evaluate("window.__shell.unlock()");
    await sleep(1500);
    await page.evaluate("window.__shell.search()");
    await until(async () => (await page.evaluate("(() => { const k = document.querySelector('carlos-keyboard'); return !!k && !k.hidden && document.activeElement instanceof HTMLInputElement; })()")) === true, 15000, "the search field and the keyboard");
    await sleep(1500);
    await page.evaluate("(() => { window.__typed = 0; window.__typedAt = 0; window.__liftMade = 0; window.__field = document.activeElement; window.__field.addEventListener('input', () => { window.__typed += 1; window.__typedAt = Date.now(); }); document.querySelector('carlos-keyboard').addEventListener('pointerup', (event) => { window.__liftMade = Math.round(performance.timeOrigin + event.timeStamp); }, true); })()");
    const keyTime = async (x, y) => {
      const before = await page.evaluate("window.__typed");
      await page.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
      await sleep(40);
      // The phone's clock read just before the touch's end goes, and that read's round trip: the
      // touch arrives about a round trip after the read, which is taken off again.
      const asked = Date.now();
      const there = await page.evaluate("Date.now()");
      const trip = Date.now() - asked;
      await page.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await until(async () => (await page.evaluate("window.__typed")) > before, 5000, "a key reaching the field");
      const at = await page.evaluate("window.__typedAt");
      const lift = await liftTime();
      if (lift !== null && lift.reached > there) {
        parts.push({ inward: lift.reached - there - trip, outward: at - lift.reached, made: at - lift.made, handled: lift.reached - lift.made });
      } else {
        const made = await page.evaluate("window.__liftMade");
        if (made > 0) own.push(at - made);
      }
      await sleep(150);
      return Math.max(0, at - there - trip);
    };
    /** @type {{ inward: number, outward: number, made: number, handled: number }[]} */
    const parts = [];
    /** From each lift's own time to the field, with carlOS's keyboard. @type {number[]} */
    const own = [];
    /** The probe's title: when the last lift was made and reached its frame, on the phone's clock (null outside the probe). */
    const liftTime = async () => {
      try {
        const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
        const frame = list.find((target) => typeof target.url === "string" && target.url.includes("keyboard-probe"));
        const match = frame !== undefined ? /^lift (\d+) (\d+)$/.exec(frame.title) : null;
        return match ? { made: Number(match[1]), reached: Number(match[2]) } : null;
      } catch {
        return null;
      }
    };
    const key = await page.evaluate("(() => { const r = document.querySelector('carlos-keyboard button[data-base=\"k\"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()");
    const inPage = [];
    for (let i = 0; i < SAMPLES; i += 1) inPage.push(await keyTime(key[0], key[1]));
    const pssOwn = chromiumPss();

    const chosen = Date.now();
    await page.evaluate("window.__shell.useKeyboard('keyboard-probe')");
    await until(async () => (await page.evaluate("(() => { const f = document.querySelector('carlos-keyboard controlledframe'); return !!f && f.getBoundingClientRect().height > 100; })()")) === true, 20000, "the probe's frame");
    await until(async () => (await page.evaluate("document.querySelector(\"carlos-keyboard button[data-base='k']\") === null")) === true, 20000, "the probe in place of the keys");
    const placed = Date.now() - chosen;
    await sleep(3500);
    const stayed = await page.evaluate("document.querySelector('carlos-keyboard controlledframe') !== null");
    if (!stayed) throw new Error("the probe gave way to the built-in keys: it never said it was shown");
    const centre = await page.evaluate("(() => { const r = document.querySelector('carlos-keyboard controlledframe').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()");
    const inFrame = [];
    for (let i = 0; i < SAMPLES; i += 1) inFrame.push(await keyTime(centre[0], centre[1]));
    const pssFrame = chromiumPss();
    const value = await page.evaluate("window.__field.value");
    await page.evaluate("window.__shell.useKeyboard('')");

    const a = summary(inPage);
    const b = summary(inFrame);
    console.log("keys typed: " + String(value.length) + " of " + String(SAMPLES * 2));
    console.log("in the page: median " + String(a.median) + " ms, p90 " + String(a.p90) + " ms, max " + String(a.max) + " ms");
    console.log("in a frame:  median " + String(b.median) + " ms, p90 " + String(b.p90) + " ms, max " + String(b.max) + " ms");
    if (own.length > 0) {
      const made = summary(own);
      console.log("from each lift's own time to the field, in the page: median " + String(made.median) + " ms, p90 " + String(made.p90) + " ms");
    }
    if (parts.length > 0) {
      const made = summary(parts.map((one) => one.made));
      const handled = summary(parts.map((one) => one.handled));
      console.log("from each lift's own time to the field, in a frame: median " + String(made.median) + " ms, p90 " + String(made.p90) + " ms (to the frame's handler: median " + String(handled.median) + " ms)");
      const inward = summary(parts.map((one) => one.inward));
      const outward = summary(parts.map((one) => one.outward));
      console.log("  of which the touch to the frame: median " + String(inward.median) + " ms; the frame's key to the field: median " + String(outward.median) + " ms, p90 " + String(outward.p90) + " ms");
    }
    console.log("the probe's frame in place: " + String(placed) + " ms after it was chosen");
    console.log("Chromium's PSS: " + pssOwn.toFixed(0) + " MiB with the page's keyboard, " + pssFrame.toFixed(0) + " MiB with the probe's frame");
    page.ws.close();
  } finally {
    server.close();
    console.log("taking the probe away and restarting the session");
    uninstall();
  }
};

main().catch((error) => {
  console.error(String(error));
  process.exit(1);
});
