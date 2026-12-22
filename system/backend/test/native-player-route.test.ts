import assert from "node:assert/strict";
import type { ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { createLoopbackServer, setMediaLibrary, type LoopbackServer, type LightApps } from "../src/loopback.ts";
import { Library, hashFile } from "../src/library.ts";
import { NATIVE_PLAYER_HELPER, NativePlayer, setNativePlayer } from "../src/native-player.ts";

interface Answer {
  status: number;
  headers: IncomingHttpHeaders;
  body: Buffer;
}

const answer = (
  port: number,
  host: string,
  path: string,
  extra: Record<string, string> = {},
  method = "GET",
): Promise<Answer> =>
  new Promise((resolve, reject) => {
    const req = httpRequest({ host: "127.0.0.1", port, path, method, headers: { host, ...extra } }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
    req.end();
  });

class FakeChild extends EventEmitter {
  pid = 4321;
  stdin = { write: (): boolean => true };
  stdout = new EventEmitter();
  stderr = new EventEmitter();
  kill(): boolean {
    return true;
  }
}

describe("the loopback server's native player route", () => {
  let root: string;
  let home: string;
  let state: string;
  let server: LoopbackServer;
  let library: Library;
  let clip: string;
  let picture: string;
  let sound: string;
  let helper = true;
  const opened: string[][] = [];
  const events: Record<string, unknown>[] = [];
  let installed = true;

  before(async () => {
    root = mkdtempSync(join(tmpdir(), "carlos-native-route-"));
    home = join(root, "home");
    state = join(root, "state");
    mkdirSync(join(home, "Videos"), { recursive: true });
    mkdirSync(join(home, "Pictures"), { recursive: true });
    mkdirSync(join(home, "Music"), { recursive: true });
    const clipFile = join(home, "Videos", "clip.mp4");
    const pictureFile = join(home, "Pictures", "pic.png");
    const soundFile = join(home, "Music", "sound.mp3");
    writeFileSync(clipFile, "the original video bytes");
    writeFileSync(pictureFile, Buffer.from([0, 1, 2, 255]));
    writeFileSync(soundFile, "the original sound bytes");
    clip = hashFile(clipFile);
    picture = hashFile(pictureFile);
    sound = hashFile(soundFile);
    library = new Library({ home, dir: state });
    await library.scan();
    library.setGrants("gallery", [clip, picture, sound]);
    setMediaLibrary(library);
    const player = new NativePlayer({
      exists: (path) => helper && path === NATIVE_PLAYER_HELPER,
      spawn: (command, args) => {
        opened.push([command, ...args]);
        return new FakeChild() as unknown as ChildProcess;
      },
      emit: (_event, value) => events.push(value as Record<string, unknown>),
      log: () => undefined,
    });
    setNativePlayer(player);
    server = await new Promise((resolve) => {
      const apps: LightApps = { dir: join(state, "apps"), installed: (id) => (id === "gallery" && installed) || id === "demo" };
      createLoopbackServer(home, home, 0, resolve, undefined, undefined, apps);
    });
  });

  after(async () => {
    setNativePlayer(null);
    setMediaLibrary(null);
    server.close();
    if (server.node !== null) await server.node.close();
    rmSync(root, { recursive: true, force: true });
  });

  it("only lets an installed Gallery request a granted video from its own origin", async () => {
    const host = "gallery.apps.localhost:" + String(server.port);
    const url = "/.carlos/media/" + clip;
    const headers = { origin: "http://" + host, "x-carlos-player": "open" };
    const post = (path: string, fields = headers) => answer(server.port, host, path, fields, "POST");
    assert.equal((await post(url, { ...headers, origin: "https://example.com" })).status, 403);
    assert.equal((await post(url, { ...headers, "x-carlos-player": "" })).status, 403);
    const other = "demo.apps.localhost:" + String(server.port);
    assert.equal((await answer(server.port, other, url, { ...headers, origin: "http://" + other }, "POST")).status, 403);
    const old = "player.apps.localhost:" + String(server.port);
    assert.equal((await answer(server.port, old, url, { origin: "http://" + old, "x-carlos-player": "open" }, "POST")).status, 403);
    installed = false;
    assert.equal((await post(url)).status, 403);
    installed = true;
    assert.equal((await post("/.carlos/media/" + picture)).status, 404, "a picture is not a video");
    assert.equal((await post("/.carlos/media/" + sound)).status, 404, "a sound is not a video");
    assert.equal((await post("/.carlos/media/not-a-hash")).status, 404);
    library.setGrants("gallery", [picture]);
    assert.equal((await post(url)).status, 404, "a video without a grant is not served");
    library.setGrants("gallery", [clip, picture, sound]);
  });

  it("opens the original in the native player and answers starting or missing", async () => {
    const host = "gallery.apps.localhost:" + String(server.port);
    const url = "/.carlos/media/" + clip;
    const headers = { origin: "http://" + host, "x-carlos-player": "open" };
    const started = await answer(server.port, host, url, headers, "POST");
    assert.equal(started.status, 200);
    assert.equal(started.headers["cache-control"], "no-store");
    assert.equal(started.body.toString(), '{"mode":"starting"}');
    assert.deepEqual(opened.at(-1), [NATIVE_PLAYER_HELPER, join(home, "Videos", "clip.mp4")]);
    assert.equal(events.at(-1)?.["title"], "clip.mp4");
    assert.equal(events.at(-1)?.["state"], "opening");

    helper = false;
    try {
      const missing = await answer(server.port, host, url, headers, "POST");
      assert.equal(missing.status, 200);
      assert.equal(missing.body.toString(), '{"mode":"missing"}');
    } finally {
      helper = true;
    }
  });
});
