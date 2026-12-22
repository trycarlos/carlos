import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { createLoopbackServer, setMediaLibrary, type LoopbackServer, type LightApps } from "../src/loopback.ts";
import { Library, hashFile } from "../src/library.ts";

interface Answer {
  status: number;
  headers: IncomingHttpHeaders;
  body: Buffer;
}

const answer = (port: number, host: string, path: string, extra: Record<string, string> = {}): Promise<Answer> =>
  new Promise((resolve, reject) => {
    const req = httpRequest({ host: "127.0.0.1", port, path, method: "GET", headers: { host, ...extra } }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
    req.end();
  });

const start = (web: string, apps: LightApps): Promise<LoopbackServer> =>
  new Promise((resolve) => {
    createLoopbackServer(web, web, 0, resolve, undefined, undefined, apps);
  });

describe("the loopback server's media library route", () => {
  let root: string;
  let home: string;
  let state: string;
  let server: LoopbackServer;
  let library: Library;
  let clip: string;
  let long: string;
  let gone: string;
  let reader: string;

  before(async () => {
    root = mkdtempSync(join(tmpdir(), "carlos-media-route-"));
    home = join(root, "home");
    state = join(root, "state");
    mkdirSync(join(home, "Pictures"), { recursive: true });
    const clipFile = join(home, "Pictures", "clip.mp4");
    const goneFile = join(home, "Pictures", "gone.jpg");
    const readerFile = join(home, "Pictures", "reader.png");
    writeFileSync(clipFile, Buffer.from("0123456789abcdef"));
    writeFileSync(goneFile, Buffer.from("a missing photo"));
    writeFileSync(readerFile, Buffer.from([0, 1, 2, 255]));
    clip = hashFile(clipFile);
    const longFile = join(home, "Pictures", "long.mp4");
    writeFileSync(longFile, Buffer.alloc(20 * 1024 * 1024, 7));
    long = hashFile(longFile);
    gone = hashFile(goneFile);
    reader = hashFile(readerFile);

    library = new Library({ home, dir: state });
    await library.scan();
    library.setGrants("demo", [clip, gone, long]);
    library.setGrants("reader", ["*"]);
    setMediaLibrary(library);

    server = await start(home, {
      dir: join(state, "apps"),
      installed: (id) => id === "demo" || id === "reader",
    });
  });

  after(async () => {
    setMediaLibrary(null);
    server.close();
    if (server.node !== null) await server.node.close();
    rmSync(root, { recursive: true, force: true });
  });

  it("serves a granted hash with Range support on the app's own origin", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const full = await answer(server.port, host, "/.carlos/media/" + clip);
    assert.equal(full.status, 200);
    assert.equal(full.body.toString("utf8"), "0123456789abcdef");
    assert.equal(full.headers["accept-ranges"], "bytes");
    assert.equal(full.headers["content-type"], "video/mp4");

    const part = await answer(server.port, host, "/.carlos/media/" + clip, { range: "bytes=2-5" });
    assert.equal(part.status, 206);
    assert.equal(part.body.toString("utf8"), "2345");
    assert.equal(part.headers["content-range"], "bytes 2-5/16");
    assert.equal(part.headers["content-length"], "4");

    const suffix = await answer(server.port, host, "/.carlos/media/" + clip, { range: "bytes=-4" });
    assert.equal(suffix.status, 206);
    assert.equal(suffix.body.toString("utf8"), "cdef");
    assert.equal((await answer(server.port, host, "/.carlos/media/" + clip, { range: "bytes=99-" })).status, 416);
  });

  it("answers a long video in spans of at most 4 MiB, never whole", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const size = 20 * 1024 * 1024;
    const open = await answer(server.port, host, "/.carlos/media/" + long, { range: "bytes=0-" });
    assert.equal(open.status, 206);
    assert.equal(open.headers["content-range"], "bytes 0-4194303/" + String(size));
    assert.equal(open.body.length, 4 * 1024 * 1024);
    const bare = await answer(server.port, host, "/.carlos/media/" + long);
    assert.equal(bare.status, 206);
    assert.equal(bare.body.length, 4 * 1024 * 1024);
  });

  it("answers 404 for a hash the app does not hold, and for a hash whose file is gone", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    assert.equal((await answer(server.port, host, "/.carlos/media/" + reader)).status, 404);
    unlinkSync(join(home, "Pictures", "gone.jpg"));
    assert.equal((await answer(server.port, host, "/.carlos/media/" + gone)).status, 404);
    assert.equal((await answer(server.port, host, "/.carlos/media/not-a-hash")).status, 404);
  });

  it("serves any hash to an app that may read the whole library", async () => {
    const host = "reader.apps.localhost:" + String(server.port);
    const got = await answer(server.port, host, "/.carlos/media/" + reader);
    assert.equal(got.status, 200);
    assert.deepEqual(got.body, Buffer.from([0, 1, 2, 255]));
    assert.equal(got.headers["content-type"], "image/png");
    assert.equal((await answer(server.port, host, "/.carlos/media/" + clip)).status, 200);
  });
});
