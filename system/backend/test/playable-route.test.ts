import assert from "node:assert/strict";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { createIwaServer, setMediaLibrary, setPlayable, type IwaServer, type LightApps } from "../src/iwa.ts";
import { Library, hashFile } from "../src/library.ts";
import { setNativePlayback } from "../src/native-player.ts";
import { Playable } from "../src/playable.ts";
import { RunResult } from "../host/run.ts";

/** A JPEG header with its SOF0: enough for the size, which is read without decoding. */
const makeJpeg = (width: number, height: number): Buffer => {
  const bytes = [0xff, 0xd8];
  bytes.push(
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0xff, 0xc0, 0x00, 0x11, 0x08,
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    0xff, 0xd9,
  );
  return Buffer.from(bytes);
};

interface Answer {
  status: number;
  headers: IncomingHttpHeaders;
  body: Buffer;
}

const answer = (port: number, host: string, path: string, extra: Record<string, string> = {}, method = "GET"): Promise<Answer> =>
  new Promise((resolve, reject) => {
    const req = httpRequest({ host: "127.0.0.1", port, path, method, headers: { host, ...extra } }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
    req.end();
  });

describe("the loopback server's playable video copies", () => {
  let root: string;
  let home: string;
  let state: string;
  let server: IwaServer;
  let library: Library;
  let playable: Playable;
  let hevc: string;
  let h264: string;
  let broken: string;
  let statusVideo: string;
  let streamVideo: string;
  let heic: string;

  before(async () => {
    root = mkdtempSync(join(tmpdir(), "carlos-playable-route-"));
    home = join(root, "home");
    state = join(root, "state");
    mkdirSync(join(home, "Videos"), { recursive: true });
    mkdirSync(join(home, "Pictures"), { recursive: true });
    const hevcFile = join(home, "Videos", "hevc.mp4");
    const h264File = join(home, "Videos", "h264.mp4");
    writeFileSync(hevcFile, "the original hevc bytes");
    writeFileSync(h264File, "the original h264 bytes");
    const brokenFile = join(home, "Videos", "broken.mp4");
    writeFileSync(brokenFile, "the original broken bytes");
    const statusFile = join(home, "Videos", "status.mp4");
    writeFileSync(statusFile, "the original status bytes");
    const streamFile = join(home, "Videos", "stream.mp4");
    writeFileSync(streamFile, "the original stream bytes");
    const heicFile = join(home, "Pictures", "IMG_0001.HEIC");
    writeFileSync(heicFile, "the original heic bytes");
    broken = hashFile(brokenFile);
    statusVideo = hashFile(statusFile);
    streamVideo = hashFile(streamFile);
    heic = hashFile(heicFile);
    hevc = hashFile(hevcFile);
    h264 = hashFile(h264File);
    library = new Library({
      home,
      dir: state,
      run: async (command, args) => {
        if (command === "heif-dec") {
          writeFileSync(args[args.length - 1] ?? "", makeJpeg(40, 30));
          return new RunResult(0, "", "", false);
        }
        if (command !== "gst-discoverer-1.0") return new RunResult(1, "", "", false);
        const codec = (args[1] ?? "").endsWith("h264.mp4") ? "H.264 (High Profile)" : "H.265 / HEVC";
        return new RunResult(
          0,
          "  Duration: 0:00:02.000000000\n  Width: 1920\n  Height: 1080\n  video codec: " + codec,
          "",
          false,
        );
      },
    });
    await library.scan();
    await library.probe();
    library.setGrants("demo", [hevc, h264, broken, statusVideo, streamVideo, heic]);
    playable = new Playable({
      dir: state,
      library,
      run: async (command, args) => {
        if (command === "gst-inspect-1.0") return new RunResult(1, "", "", false);
        if (command !== "ffmpeg") return new RunResult(1, "", "", false);
        const source = args[args.indexOf("-i") + 1] ?? "";
        if (source.endsWith("broken.mp4")) return new RunResult(1, "", "Invalid data found when processing input", false);
        writeFileSync(args[args.length - 1] ?? "", "the playable copy");
        return new RunResult(0, "", "", false);
      },
      log: () => undefined,
    });
    setMediaLibrary(library);
    setPlayable(playable);
    server = await new Promise((resolve) => {
      const apps: LightApps = { dir: join(state, "apps"), installed: (id) => id === "demo" || id === "player" };
      createIwaServer(home, home, 0, resolve, undefined, undefined, apps);
    });
  });

  after(async () => {
    setPlayable(null);
    setMediaLibrary(null);
    server.close();
    if (server.node !== null) await server.node.close();
    rmSync(root, { recursive: true, force: true });
  });

  it("only lets Player request a granted original from its own origin", async () => {
    const host = "player.apps.localhost:" + String(server.port);
    const url = "/.carlos/media/" + hevc;
    const headers = { origin: "http://" + host, "x-carlos-player": "open" };
    const post = (path: string, fields = headers) => answer(server.port, host, path, fields, "POST");
    assert.equal((await post(url)).status, 404);
    library.setGrants("player", [hevc, heic]);
    try {
      assert.equal((await post(url, { ...headers, origin: "https://example.com" })).status, 403);
      assert.equal((await post(url, { ...headers, "x-carlos-player": "" })).status, 403);
      const other = "demo.apps.localhost:" + String(server.port);
      assert.equal((await answer(server.port, other, url, { ...headers, origin: "http://" + other }, "POST")).status, 403);
      assert.equal((await post("/.carlos/media/" + heic)).status, 404);
      assert.equal((await post(url)).body.toString(), '{"mode":"browser"}');
      setNativePlayback(true);
      assert.equal((await post("/.carlos/media/" + h264)).status, 404);
      assert.equal(playable.status(hevc).state, "idle");
    } finally {
      setNativePlayback(false);
      library.setGrants("player", []);
    }
  });

  it("answers 503 with retry-after for an unplayable video with no copy, then serves the copy", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const waiting = await answer(server.port, host, "/.carlos/media/" + hevc);
    assert.equal(waiting.status, 503);
    assert.equal(waiting.headers["retry-after"], "1");
    assert.match(String(waiting.headers["content-type"]), /^application\/json/);
    assert.equal(waiting.headers["cache-control"], "no-store");
    const waitingBody = JSON.parse(waiting.body.toString("utf8")) as Record<string, unknown>;
    assert.equal(waitingBody.state, "converting");
    assert.equal(waitingBody.streamable, false);
    await playable.whenIdle();

    const ready = await answer(server.port, host, "/.carlos/media/" + hevc);
    assert.equal(ready.status, 200);
    assert.equal(ready.headers["content-type"], "video/mp4");
    assert.equal(ready.body.toString("utf8"), "the playable copy");

    const part = await answer(server.port, host, "/.carlos/media/" + hevc, { range: "bytes=4-11" });
    assert.equal(part.status, 206);
    assert.equal(part.body.toString("utf8"), "playable");
    assert.equal(part.headers["content-range"], "bytes 4-11/17");
  });

  it("serves a playable video as its original, without a 503", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const got = await answer(server.port, host, "/.carlos/media/" + h264);
    assert.equal(got.status, 200);
    assert.equal(got.body.toString("utf8"), "the original h264 bytes");
    assert.equal(got.headers["content-type"], "video/mp4");
  });

  it("answers 415 once ffmpeg could not make the copy, so the page says so instead of waiting", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    assert.equal((await answer(server.port, host, "/.carlos/media/" + broken)).status, 503);
    await playable.whenIdle();
    const failed = await answer(server.port, host, "/.carlos/media/" + broken);
    assert.equal(failed.status, 415);
    assert.match(String(failed.headers["content-type"]), /^application\/json/);
    const body = JSON.parse(failed.body.toString("utf8")) as Record<string, unknown>;
    assert.equal(body.state, "failed");
    assert.equal(body.streamable, false);
  });

  it("answers ?status as JSON for a native video and asks for an unplayable one's copy", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const native = await answer(server.port, host, "/.carlos/media/" + h264 + "?status");
    assert.equal(native.status, 200);
    assert.match(String(native.headers["content-type"]), /^application\/json/);
    assert.equal(native.headers["cache-control"], "no-store");
    const nativeBody = JSON.parse(native.body.toString("utf8")) as Record<string, unknown>;
    assert.equal(nativeBody.state, "native");
    assert.equal(nativeBody.streamable, true);
    assert.equal(nativeBody.onOpen, true);
    assert.equal(nativeBody.ahead, true);

    const asked = await answer(server.port, host, "/.carlos/media/" + statusVideo + "?status");
    assert.equal(asked.status, 200);
    const askedBody = JSON.parse(asked.body.toString("utf8")) as Record<string, unknown>;
    assert.ok(askedBody.state === "converting" || askedBody.state === "waiting");
    assert.equal(askedBody.codec, "H.265 / HEVC");
    await playable.whenIdle();
    const ready = await answer(server.port, host, "/.carlos/media/" + statusVideo + "?status");
    assert.equal(ready.status, 200);
    const readyBody = JSON.parse(ready.body.toString("utf8")) as Record<string, unknown>;
    assert.equal(readyBody.state, "ready");
    assert.equal(readyBody.progress, 1);
  });

  it("answers idle for an unplayable video with convert on open off, and converts with ?convert", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const file = join(home, "Videos", "off.mp4");
    writeFileSync(file, "the original off bytes");
    await library.noteChanged([file]);
    await library.probe();
    await library.probe();
    const offHash = hashFile(file);
    library.setGrants("demo", [hevc, h264, broken, statusVideo, streamVideo, heic, offHash]);
    const folder = join(state, "library", "playable");
    rmSync(join(folder, offHash + ".mp4"), { force: true });
    const calls: string[][] = [];
    const controlled = new Playable({
      dir: state,
      library,
      onOpen: () => false,
      ahead: () => false,
      charging: () => false,
      run: async (command, args) => {
        if (command === "gst-inspect-1.0") return new RunResult(1, "", "", false);
        if (command !== "ffmpeg") return new RunResult(1, "", "", false);
        calls.push(args);
        writeFileSync(args[args.length - 1] ?? "", "the off copy");
        return new RunResult(0, "", "", false);
      },
      log: () => undefined,
    });
    setPlayable(controlled);
    try {
      const idle = await answer(server.port, host, "/.carlos/media/" + offHash);
      assert.equal(idle.status, 503);
      assert.equal(idle.headers["retry-after"], "1");
      const idleBody = JSON.parse(idle.body.toString("utf8")) as Record<string, unknown>;
      assert.equal(idleBody.state, "idle");
      assert.equal(idleBody.streamable, false);
      assert.equal(idleBody.onOpen, false);
      assert.equal(idleBody.ahead, false);

      const status = await answer(server.port, host, "/.carlos/media/" + offHash + "?status");
      assert.equal(status.status, 200);
      const statusBody = JSON.parse(status.body.toString("utf8")) as Record<string, unknown>;
      assert.equal(statusBody.state, "idle");
      assert.equal(statusBody.onOpen, false);
      assert.equal(statusBody.ahead, false);
      assert.equal(calls.length, 0, "neither the request nor ?status started a conversion");

      const started = await answer(server.port, host, "/.carlos/media/" + offHash + "?convert");
      assert.equal(started.status, 200);
      const startedBody = JSON.parse(started.body.toString("utf8")) as Record<string, unknown>;
      assert.ok(startedBody.state === "converting" || startedBody.state === "waiting");
      await controlled.whenIdle();
      assert.equal(calls.length, 1);
      assert.equal(controlled.ready(offHash), join(folder, offHash + ".mp4"));
      const got = await answer(server.port, host, "/.carlos/media/" + offHash);
      assert.equal(got.status, 200);
      assert.equal(got.body.toString("utf8"), "the off copy");
    } finally {
      setPlayable(playable);
    }
  });

  it("waits for a HEIC picture's conversion and serves the JPEG, with ?status as for videos", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const folder = join(state, "library", "playable");
    const copy = join(folder, heic + ".jpg");
    rmSync(copy, { force: true });
    let release: () => void = () => undefined;
    const gate = new Promise<void>((settle) => {
      release = settle;
    });
    let started: () => void = () => undefined;
    const jobStarted = new Promise<void>((settle) => {
      started = settle;
    });
    const calls: string[][] = [];
    const controlled = new Playable({
      dir: state,
      library,
      run: async (command, args) => {
        calls.push([command, ...args]);
        assert.equal(command, "heif-dec");
        started();
        await gate;
        writeFileSync(args[args.length - 1] ?? "", makeJpeg(40, 30));
        return new RunResult(0, "", "", false);
      },
      log: () => undefined,
    });
    setPlayable(controlled);
    try {
      const pending = answer(server.port, host, "/.carlos/media/" + heic);
      let settled = false;
      void pending.then(() => {
        settled = true;
      });
      await jobStarted;
      assert.equal(settled, false, "the picture reply waits for the conversion");
      const asked = await answer(server.port, host, "/.carlos/media/" + heic + "?status");
      assert.equal(asked.status, 200);
      const body = JSON.parse(asked.body.toString("utf8")) as Record<string, unknown>;
      assert.ok(body.state === "converting" || body.state === "waiting");
      assert.equal(body.streamable, false);
      release();
      const got = await pending;
      assert.equal(got.status, 200);
      assert.equal(got.headers["content-type"], "image/jpeg");
      assert.equal(got.headers["cache-control"], "no-store");
      assert.deepEqual(got.body, makeJpeg(40, 30));
      assert.equal(calls.length, 1);
      assert.deepEqual(calls[0]?.slice(1, 3), ["-q", "90"]);
    } finally {
      setPlayable(playable);
    }
  });

  it("streams a copy from the temp file as bytes are appended, and ends when the job does", async () => {
    const host = "demo.apps.localhost:" + String(server.port);
    const folder = join(state, "library", "playable");
    let release: () => void = () => undefined;
    const gate = new Promise<void>((settle) => {
      release = settle;
    });
    let progressFile = "";
    let started: () => void = () => undefined;
    const jobStarted = new Promise<void>((settle) => {
      started = settle;
    });
    const controlled = new Playable({
      dir: state,
      library,
      run: async (command, args) => {
        if (command === "gst-inspect-1.0") return new RunResult(1, "", "", false);
        if (command !== "ffmpeg") return new RunResult(1, "", "", false);
        const target = args[args.length - 1] ?? "";
        progressFile = args[args.indexOf("-progress") + 1] ?? "";
        mkdirSync(folder, { recursive: true });
        writeFileSync(target, "first-part");
        writeFileSync(progressFile, "out_time_us=5000000\nspeed=2.00x\nprogress=continue\n");
        started();
        await gate;
        appendFileSync(target, "-second-part");
        writeFileSync(progressFile, "out_time_us=10000000\nspeed=1.50x\nprogress=end\n");
        return new RunResult(0, "", "", false);
      },
      log: () => undefined,
    });
    setPlayable(controlled);
    try {
      controlled.request(streamVideo);
      await jobStarted;
      const received: Buffer[] = [];
      let statusCode = 0;
      let headers: IncomingHttpHeaders = {};
      let firstData: () => void = () => undefined;
      const gotFirst = new Promise<void>((settle) => {
        firstData = settle;
      });
      let ended: () => void = () => undefined;
      const finished = new Promise<void>((settle) => {
        ended = settle;
      });
      const req = httpRequest(
        {
          host: "127.0.0.1",
          port: server.port,
          path: "/.carlos/media/" + streamVideo,
          method: "GET",
          headers: { host },
        },
        (res) => {
          statusCode = res.statusCode ?? 0;
          headers = res.headers;
          res.on("data", (chunk: Buffer) => {
            received.push(chunk);
            firstData();
          });
          res.on("end", () => ended());
        },
      );
      req.on("error", () => ended());
      req.end();
      await gotFirst;
      assert.equal(statusCode, 200);
      assert.equal(headers["content-type"], "video/mp4");
      assert.equal(headers["cache-control"], "no-store");
      assert.equal(headers["content-length"], undefined);
      assert.equal(headers["accept-ranges"], undefined);
      assert.equal(Buffer.concat(received).toString("utf8"), "first-part");

      const part = await answer(server.port, host, "/.carlos/media/" + streamVideo, { range: "bytes=6-9" });
      assert.equal(part.status, 206);
      assert.equal(part.body.toString("utf8"), "part");

      const tooFar = await answer(server.port, host, "/.carlos/media/" + streamVideo, { range: "bytes=100-" });
      assert.equal(tooFar.status, 503);
      assert.equal(tooFar.headers["retry-after"], "1");

      release();
      await finished;
      assert.equal(Buffer.concat(received).toString("utf8"), "first-part-second-part");
      assert.equal(existsSync(progressFile), false);
    } finally {
      setPlayable(playable);
    }
  });
});
