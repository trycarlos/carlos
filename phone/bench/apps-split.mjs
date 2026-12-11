// phone/bench/apps-split.mjs: what an app costs in the shell's page against a frame of its own,
// for ARCHITECTURE.md, "Apps". On the phone (ssh host pmos-wifi), with "--remote-debugging-port=9222"
// in ~/.local/share/carlos/chromium-flags and the session restarted (the crash guard's starts
// emptied first); the flag removed and the session restarted after. Writes /tmp/appsplit/report.json.
//
//   node phone/bench/apps-split.mjs
import { spawn, execFileSync } from "node:child_process";
import net from "node:net";
const SSH = ["-o", "BatchMode=yes", "-o", "ConnectTimeout=8"];
const host = "pmos-wifi";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = net.createServer((socket) => {
  const ssh = spawn("ssh", [...SSH, host, "nc 127.0.0.1 9222"]);
  socket.pipe(ssh.stdin); ssh.stdout.pipe(socket);
  const end = () => { socket.destroy(); ssh.kill(); };
  socket.on("close", end); socket.on("error", end); ssh.on("exit", end);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
let page = null;
for (let i = 0; i < 120 && page === null; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const t = list.find((e) => e.type === "app") ?? list.find((e) => e.type === "page" && e.url.startsWith("isolated-app:"));
    if (t) {
      const ws = new WebSocket(`ws://127.0.0.1:${port}/devtools/page/${t.id}`);
      await new Promise((res, rej) => { ws.addEventListener("open", res, { once: true }); ws.addEventListener("error", rej, { once: true }); });
      let id = 0; const waiting = new Map();
      ws.addEventListener("message", (e) => { const d = JSON.parse(e.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } });
      const send = (method, params = {}) => new Promise((res) => { id += 1; waiting.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
      const evaluate = async (expression) => { const a = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (a.result?.exceptionDetails) throw new Error(a.result.exceptionDetails.exception?.description ?? "threw"); return a.result?.result?.value; };
      page = { ws, send, evaluate };
    }
  } catch {}
  if (page === null) await sleep(1000);
}
if (page === null) { console.log("no page"); process.exit(1); }
const until = async (expr, ms, what) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await page.evaluate(expr)) return; } catch {} await sleep(150); } throw new Error("timed out: " + what); };
// PSS of each Chromium process on the phone, by type: { browser, gpu, utility, renderers: [..] } in MiB
const pss = () => {
  const out = execFileSync("ssh", [...SSH, host, `for p in $(pgrep -f /usr/lib/chromium/chromium); do t=$(tr "\\0" " " < /proc/$p/cmdline | grep -o "\\-\\-type=[a-z-]*" | head -1); s=$(grep "^Pss:" /proc/$p/smaps_rollup 2>/dev/null | grep -o "[0-9]*"); echo "$p \${t:-browser} \${s:-0}"; done; grep MemAvailable /proc/meminfo`], { encoding: "utf8" });
  const r = { browser: 0, other: 0, renderers: [], available: 0 };
  for (const line of out.trim().split("\n")) {
    if (line.startsWith("MemAvailable")) { r.available = Math.round(Number(line.match(/\d+/)[0]) / 1024); continue; }
    const [, type, kb] = line.split(" "); const mib = Number(kb) / 1024;
    if (type === "--type=renderer") r.renderers.push(Math.round(mib)); else if (type === "browser") r.browser += mib; else r.other += mib;
  }
  r.renderers.sort((a, b) => b - a); r.browser = Math.round(r.browser); r.other = Math.round(r.other);
  r.total = r.browser + r.other + r.renderers.reduce((a, b) => a + b, 0);
  return r;
};
const heap = async () => { const m = await page.send("Performance.getMetrics"); const v = Object.fromEntries(m.result.metrics.map((x) => [x.name, x.value])); return { heapMB: +(v.JSHeapUsedSize / 1e6).toFixed(1), nodes: v.Nodes }; };
const report = {};
try {
  await page.send("Performance.enable");
  await until("typeof window.__shell === 'object'", 90000, "shell");
  await sleep(8000);
  await page.evaluate("window.__shell.unlock()"); await sleep(1500);
  await page.evaluate("window.__shell.home()"); await sleep(3000);
  await page.send("HeapProfiler.collectGarbage");
  report.start = { pss: pss(), ...(await heap()) };
  console.log("start", JSON.stringify(report.start));
  // In-page apps: from open() to the app's view drawn (two animation frames after it has a size).
  const openApp = (id) => page.evaluate(`new Promise((done) => { const t0 = performance.now(); window.__shell.open(${JSON.stringify(id)}); const tag = "carlos-app-${id}"; const look = () => { const el = document.querySelector(tag); if (el && el.getBoundingClientRect().height > 0 && el.childElementCount + (el.shadowRoot ? 1 : 0) > 0) requestAnimationFrame(() => requestAnimationFrame(() => done(Math.round(performance.now() - t0)))); else requestAnimationFrame(look); }; look(); })`);
  report.inPage = {};
  for (const id of ["music", "tasks", "files", "photos", "messages", "phone", "settings"]) {
    const first = await openApp(id); await sleep(1200);
    await page.evaluate("window.__shell.home()"); await sleep(1200);
    const again = await openApp(id); await sleep(1200);
    await page.evaluate("window.__shell.home()"); await sleep(1200);
    report.inPage[id] = { first, again };
    console.log("in page", id, first, again);
  }
  await page.send("HeapProfiler.collectGarbage"); await sleep(1000);
  report.afterInPage = { pss: pss(), ...(await heap()) };
  console.log("after in-page apps", JSON.stringify(report.afterInPage));
  // Framed bundles: each a controlled frame in a partition of its own (in memory), loading the home bundle.
  const src = "http://home-mustache.apps.localhost:8471/";
  const addFrame = (n) => page.evaluate(`new Promise((done) => { const f = document.createElement("controlledframe"); f.className = "measure-frame"; f.setAttribute("partition", "measure-${n}"); f.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:999;background:#000"; const t0 = performance.now(); let shown = null; f.addEventListener("contentload", () => { shown = Math.round(performance.now() - t0); }); f.addEventListener("loadstop", () => done({ contentload: shown, loadstop: Math.round(performance.now() - t0) })); document.body.append(f); f.src = ${JSON.stringify(src)}; setTimeout(() => done({ timeout: true }), 20000); })`);
  report.frames = [];
  for (let n = 1; n <= 5; n++) {
    const t = await addFrame(n); await sleep(4000);
    const p = pss();
    report.frames.push({ n, ...t, pss: p });
    console.log("frame", n, JSON.stringify(t), "renderers", JSON.stringify(p.renderers), "total", p.total, "available", p.available);
  }
  // Hide all but the last (display:none) and see what hiding gives back.
  await page.evaluate(`[...document.querySelectorAll(".measure-frame")].slice(0, -1).forEach((f) => { f.style.display = "none"; })`);
  await sleep(5000);
  report.hidden = pss(); console.log("hidden", JSON.stringify(report.hidden.renderers), report.hidden.total);
  // Remove them all and follow the memory as it comes back.
  await page.evaluate(`document.querySelectorAll(".measure-frame").forEach((f) => f.remove())`);
  const t0 = Date.now(); report.removed = [];
  for (let i = 0; i < 8; i++) { await sleep(750); const p = pss(); report.removed.push({ ms: Date.now() - t0, renderers: p.renderers.length, total: p.total, available: p.available }); }
  console.log("removed", JSON.stringify(report.removed));
} catch (e) { console.log("ERROR", e.message); }
await import("node:fs").then((fs) => { fs.mkdirSync("/tmp/appsplit", { recursive: true }); return fs; }).then((fs) => fs.writeFileSync("/tmp/appsplit/report.json", JSON.stringify(report, null, 2)));
page.ws.close(); server.close(); process.exit(0);
