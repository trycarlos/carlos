import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { createLoopbackServer, type LoopbackServer, type LightApps } from "../src/loopback.ts";

interface Answer {
  status: number;
  headers: IncomingHttpHeaders;
  body: Buffer;
}

const answer = (port: number, host: string, path: string, method = "GET", extra: Record<string, string> = {}): Promise<Answer> =>
  new Promise((resolve, reject) => {
    const req = httpRequest({ host: "127.0.0.1", port, path, method, headers: { host, ...extra } }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
    req.end();
  });

const start = (web: string, light: string, apps: LightApps): Promise<LoopbackServer> =>
  new Promise((resolve) => {
    createLoopbackServer(web, light, 0, resolve, undefined, undefined, apps);
  });

describe("the loopback server's Light app origins", () => {
  let root: string;
  let web: string;
  let light: string;
  let state: string;
  let system: string;
  let server: LoopbackServer;

  before(async () => {
    root = mkdtempSync(join(tmpdir(), "carlos-iwa-"));
    web = join(root, "web");
    light = join(root, "light");
    state = join(root, "state");
    system = join(root, "system");
    mkdirSync(web, { recursive: true });
    mkdirSync(light, { recursive: true });
    writeFileSync(join(web, "index.html"), "<h1>the shell</h1>");
    mkdirSync(join(web, "assets", "fonts"), { recursive: true });
    mkdirSync(join(web, "assets", "wallpapers"), { recursive: true });
    mkdirSync(join(web, "assets", "runtime", "onnxruntime", "1.2.3"), { recursive: true });
    mkdirSync(join(web, "icons"), { recursive: true });
    writeFileSync(join(web, "assets", "fonts", "x.ttf"), Buffer.from([0, 1, 2, 3]));
    writeFileSync(join(web, "assets", "wallpapers", "x.jpg"), Buffer.from([4, 5, 6]));
    writeFileSync(join(web, "assets", "runtime", "onnxruntime", "1.2.3", "ort-wasm-simd-threaded.wasm"), Buffer.from([0, 97, 115, 109]));
    writeFileSync(join(web, "assets", "runtime", "onnxruntime", "1.2.3", "ort-wasm-simd-threaded.mjs"), "export default 1;");
    writeFileSync(join(web, "icons", "os-lock.svg"), "<svg></svg>");

    const app = join(state, "apps", "demo");
    mkdirSync(join(app, "1.0.0", "assets"), { recursive: true });
    writeFileSync(join(app, "current"), "1.0.0");
    writeFileSync(join(app, "1.0.0", "index.html"), "<h1>demo</h1>");
    writeFileSync(join(app, "1.0.0", "assets", "app.js"), "console.log('demo');");
    writeFileSync(join(app, "1.0.0", "assets", "logo.png"), Buffer.from([0, 1, 2, 255]));

    const systemApp = join(system, "lock-mustache");
    mkdirSync(join(systemApp, "1.0.0"), { recursive: true });
    writeFileSync(join(systemApp, "current"), "1.0.0");
    writeFileSync(join(systemApp, "1.0.0", "index.html"), "<h1>a system lock</h1>");

    const stale = join(state, "apps", "lock-mustache");
    mkdirSync(join(stale, "0.9.0"), { recursive: true });
    writeFileSync(join(stale, "current"), "0.9.0");
    writeFileSync(join(stale, "0.9.0", "index.html"), "<h1>a copy from before it was built in</h1>");

    const gone = join(state, "apps", "gone");
    mkdirSync(gone, { recursive: true });

    server = await start(web, light, {
      dir: state,
      systemDir: system,
      installed: (id) => id === "demo" || id === "lock-mustache",
    });
  });

  after(async () => {
    server.close();
    if (server.node !== null) await server.node.close();
    rmSync(root, { recursive: true, force: true });
  });

  it("serves a system app from the system folder, past a copy the person's folder kept from before", async () => {
    const got = await answer(server.port, "lock-mustache.apps.localhost:" + String(server.port), "/");
    assert.equal(got.status, 200);
    assert.equal(got.body.toString("utf8"), "<h1>a system lock</h1>");
  });

  it("serves index.html at / from the app's origin", async () => {
    const got = await answer(server.port, "demo.apps.localhost:" + String(server.port), "/");
    assert.equal(got.status, 200);
    assert.equal(got.body.toString("utf8"), "<h1>demo</h1>");
    assert.equal(got.headers["content-type"], "text/html; charset=utf-8");
    assert.equal(got.headers["cache-control"], "no-cache");
    assert.equal(got.headers["x-content-type-options"], "nosniff");
  });

  it("serves a nested file with its type", async () => {
    const script = await answer(server.port, "demo.apps.localhost:" + String(server.port), "/assets/app.js");
    assert.equal(script.status, 200);
    assert.equal(script.body.toString("utf8"), "console.log('demo');");
    assert.equal(script.headers["content-type"], "text/javascript; charset=utf-8");

    const logo = await answer(server.port, "demo.apps.localhost:" + String(server.port), "/assets/logo.png");
    assert.equal(logo.status, 200);
    assert.deepEqual(logo.body, Buffer.from([0, 1, 2, 255]));
    assert.equal(logo.headers["content-type"], "image/png");
  });

  it("answers index.html for a route with no file and no extension", async () => {
    const got = await answer(server.port, "demo.apps.localhost:" + String(server.port), "/notes/3");
    assert.equal(got.status, 200);
    assert.equal(got.body.toString("utf8"), "<h1>demo</h1>");
  });

  it("answers HEAD with the headers and no body", async () => {
    const got = await answer(server.port, "demo.apps.localhost:" + String(server.port), "/", "HEAD");
    assert.equal(got.status, 200);
    assert.equal(got.headers["content-type"], "text/html; charset=utf-8");
    assert.equal(got.body.length, 0);
  });

  it("answers 404 for a missing file with an extension", async () => {
    const got = await answer(server.port, "demo.apps.localhost:" + String(server.port), "/missing.png");
    assert.equal(got.status, 404);
  });

  it("answers index.html for a route the frame navigates to, an extension in it or not", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const page = await answer(server.port, host, "/photo/IMG_20261208_101500.jpg", "GET", { "sec-fetch-mode": "navigate" });
    assert.equal(page.status, 200);
    assert.equal(page.body.toString("utf8"), "<h1>demo</h1>");
    const script = await answer(server.port, host, "/photo/module-0.js", "GET", { "sec-fetch-mode": "no-cors" });
    assert.equal(script.status, 404);
  });

  it("refuses a parent path and its encoded form", async () => {
    const plain = await answer(server.port, "demo.apps.localhost:" + String(server.port), "/../../etc/passwd");
    assert.equal(plain.status, 404);
    const encoded = await answer(
      server.port,
      "demo.apps.localhost:" + String(server.port),
      "/%2e%2e/%2e%2e/etc/passwd",
    );
    assert.equal(encoded.status, 404);
  });

  it("refuses a symlink that leaves the app's folder", async () => {
    const link = join(state, "apps", "demo", "1.0.0", "escape.txt");
    symlinkSync("/etc/passwd", link);
    const got = await answer(server.port, "demo.apps.localhost:" + String(server.port), "/escape.txt");
    assert.equal(got.status, 404);
  });

  it("refuses an uninstalled id's host and a random host", async () => {
    const gone = await answer(server.port, "gone.apps.localhost:" + String(server.port), "/");
    assert.equal(gone.status, 404);
    const random = await answer(server.port, "random.example:" + String(server.port), "/");
    assert.equal(random.status, 404);
  });

  it("keeps the shell's own / on Host 127.0.0.1", async () => {
    const got = await answer(server.port, "127.0.0.1:" + String(server.port), "/");
    assert.equal(got.status, 200);
    assert.equal(got.body.toString("utf8"), "<h1>the shell</h1>");
  });

  it("keeps the shell's own routes off an app's host", async () => {
    const got = await answer(
      server.port,
      "demo.apps.localhost:" + String(server.port),
      "/.well-known/manifest.webmanifest",
    );
    assert.equal(got.status, 404);
  });

  it("serves a system package on its origin", async () => {
    const got = await answer(
      server.port,
      "lock-mustache.apps.localhost:" + String(server.port),
      "/",
    );
    assert.equal(got.status, 200);
    assert.equal(got.body.toString("utf8"), "<h1>a system lock</h1>");
    assert.equal(got.headers["content-type"], "text/html; charset=utf-8");
  });

  it("serves the shell's fonts, wallpapers and icons on an app origin", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const font = await answer(server.port, host, "/.carlos/fonts/x.ttf");
    assert.equal(font.status, 200);
    assert.deepEqual(font.body, Buffer.from([0, 1, 2, 3]));
    assert.equal(font.headers["content-type"], "font/ttf");
    assert.equal(font.headers["cache-control"], "max-age=86400");
    assert.equal(font.headers["x-content-type-options"], "nosniff");

    const wallpaper = await answer(server.port, host, "/.carlos/wallpapers/x.jpg");
    assert.equal(wallpaper.status, 200);
    assert.deepEqual(wallpaper.body, Buffer.from([4, 5, 6]));
    assert.equal(wallpaper.headers["content-type"], "image/jpeg");

    const icon = await answer(server.port, host, "/.carlos/icons/os-lock.svg");
    assert.equal(icon.status, 200);
    assert.equal(icon.body.toString("utf8"), "<svg></svg>");
    assert.equal(icon.headers["content-type"], "image/svg+xml");
    assert.equal(icon.headers["cache-control"], "max-age=86400");

    const head = await answer(server.port, host, "/.carlos/fonts/x.ttf", "HEAD");
    assert.equal(head.status, 200);
    assert.equal(head.headers["content-type"], "font/ttf");
    assert.equal(head.body.length, 0);
  });

  it("serves the shipped runtime's WASM and modules with long-lived caching", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const wasm = await answer(server.port, host, "/.carlos/runtime/onnxruntime/1.2.3/ort-wasm-simd-threaded.wasm");
    assert.equal(wasm.status, 200);
    assert.deepEqual(wasm.body, Buffer.from([0, 97, 115, 109]));
    assert.equal(wasm.headers["content-type"], "application/wasm");
    assert.equal(wasm.headers["cache-control"], "public, max-age=31536000, immutable");
    assert.equal(wasm.headers["x-content-type-options"], "nosniff");

    const module = await answer(server.port, host, "/.carlos/runtime/onnxruntime/1.2.3/ort-wasm-simd-threaded.mjs");
    assert.equal(module.status, 200);
    assert.equal(module.headers["content-type"], "text/javascript; charset=utf-8");
    assert.equal(module.headers["cache-control"], "public, max-age=31536000, immutable");

    const head = await answer(server.port, host, "/.carlos/runtime/onnxruntime/1.2.3/ort-wasm-simd-threaded.wasm", "HEAD");
    assert.equal(head.status, 200);
    assert.equal(head.headers["content-type"], "application/wasm");
    assert.equal(head.body.length, 0);
  });

  it("refuses a runtime path outside the shipped folder", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const missing = await answer(server.port, host, "/.carlos/runtime/onnxruntime/1.2.3/other.wasm");
    assert.equal(missing.status, 404);
    const parent = await answer(server.port, host, "/.carlos/runtime/../fonts/x.ttf");
    assert.equal(parent.status, 404);
    const encoded = await answer(server.port, host, "/.carlos/runtime/%2e%2e/fonts/x.ttf");
    assert.equal(encoded.status, 404);
  });

  it("refuses a parent path and its encoded form under the shared assets", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const plain = await answer(server.port, host, "/.carlos/../../etc/passwd");
    assert.equal(plain.status, 404);
    const encoded = await answer(server.port, host, "/.carlos/%2e%2e/%2e%2e/etc/passwd");
    assert.equal(encoded.status, 404);
    const slash = await answer(server.port, host, "/.carlos/fonts/%2e%2e/%2e%2e/passwd");
    assert.equal(slash.status, 404);
  });

  it("keeps the shared assets off the shell's own host", async () => {
    const got = await answer(
      server.port,
      "127.0.0.1:" + String(server.port),
      "/.carlos/fonts/x.ttf",
    );
    assert.equal(got.status, 404);
  });

});
