import assert from "node:assert/strict";
import { request } from "node:http";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { BOUNDARY, Camera, MultipartReader, cameraService, findCameras, stillCommand, viewfinderCommand } from "../src/camera.ts";
import { createLoopbackServer, type LoopbackServer } from "../src/loopback.ts";
import { Photos } from "../src/photos.ts";
import { Args } from "../host/service.ts";

const encoder = new TextEncoder();

/** A part as GStreamer's multipartmux writes it. */
const part = (body: Uint8Array): Uint8Array => {
  const head = encoder.encode("--" + BOUNDARY + "\r\nContent-Type: image/jpeg\r\nContent-Length: " + String(body.length) + "\r\n\r\n");
  const out = new Uint8Array(head.length + body.length + 2);
  out.set(head, 0);
  out.set(body, head.length);
  out.set([13, 10], head.length + body.length);
  return out;
};

const jpeg = (n: number): Uint8Array => new Uint8Array([0xff, 0xd8, n, 13, 10, 13, 10, 0x2d, 0x2d, 0xff, 0xd9]);

/**
 * A stand-in for gst-launch: node writing a frame every 20 ms (each body FF D8 <n> ... FF D9, with a
 * blank line and dashes inside to try the reader), forever, as a camera does until it is stopped.
 */
const fakeGst = (): string[] => [
  process.execPath,
  "-e",
  `let n = 0;
   const head = (len) => "--${BOUNDARY}\\r\\nContent-Type: image/jpeg\\r\\nContent-Length: " + len + "\\r\\n\\r\\n";
   setInterval(() => {
     n = (n + 1) % 250;
     const body = Buffer.from([0xff, 0xd8, n, 13, 10, 13, 10, 0x2d, 0x2d, 0xff, 0xd9]);
     process.stdout.write(Buffer.concat([Buffer.from(head(body.length)), body, Buffer.from("\\r\\n")]));
   }, 20);`,
];

/** A /sys with I2C devices: each a name, a device-tree node and, when bound, a driver. */
const fakeSysfs = (devices: { dir: string; name: string; node: string; bound: boolean }[]): string => {
  const root = mkdtempSync(join(tmpdir(), "os-camera-sys-"));
  for (const device of devices) {
    const dir = join(root, "bus", "i2c", "devices", device.dir);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "name"), device.name + "\n");
    const node = join(root, "firmware", "devicetree", "base", device.node);
    mkdirSync(node, { recursive: true });
    symlinkSync(node, join(dir, "of_node"));
    if (device.bound) mkdirSync(join(dir, "driver"));
  }
  return root;
};

describe("camera", () => {
  it("finds the bound cameras it knows, the ultrawide first", () => {
    const sys = fakeSysfs([
      { dir: "13-002d", name: "s5k5e9", node: "soc@0/cci@ac4a000/i2c-bus@1/s5k5e9@2d", bound: true },
      { dir: "13-0037", name: "gc8034", node: "soc@0/cci@ac4a000/i2c-bus@1/gc8034@37", bound: true },
      { dir: "13-000c", name: "dw9714", node: "soc@0/cci@ac4a000/i2c-bus@1/dw9714@c", bound: true },
      { dir: "14-0010", name: "s5k5e9", node: "soc@0/cci@ac4b000/i2c-bus@0/s5k5e9@10", bound: false },
    ]);
    try {
      const cameras = findCameras(sys);
      assert.deepEqual(
        cameras.map((camera) => [camera.id, camera.label]),
        [
          ["/base/soc@0/cci@ac4a000/i2c-bus@1/gc8034@37", "Ultrawide · 8 MP"],
          ["/base/soc@0/cci@ac4a000/i2c-bus@1/s5k5e9@2d", "Macro · 5 MP"],
        ],
      );
      const [ultrawide] = cameras;
      assert.ok(ultrawide !== undefined);
      assert.ok(viewfinderCommand(ultrawide).includes("camera-name=/base/soc@0/cci@ac4a000/i2c-bus@1/gc8034@37"));
      assert.ok(stillCommand(ultrawide).includes("video/x-raw,width=3264,height=2448"));
      assert.deepEqual(findCameras(join(sys, "nothing")), []);
    } finally {
      rmSync(sys, { recursive: true, force: true });
    }
  });

  it("uses the first camera until another is chosen", async () => {
    const sys = fakeSysfs([
      { dir: "13-002d", name: "s5k5e9", node: "soc@0/cci@ac4a000/i2c-bus@1/s5k5e9@2d", bound: true },
      { dir: "13-0037", name: "gc8034", node: "soc@0/cci@ac4a000/i2c-bus@1/gc8034@37", bound: true },
    ]);
    try {
      const camera = new Camera({ sysfs: sys });
      assert.equal(camera.current()?.label, "Ultrawide · 8 MP");
      await camera.select("/base/soc@0/cci@ac4a000/i2c-bus@1/s5k5e9@2d");
      assert.equal(camera.current()?.label, "Macro · 5 MP");
      assert.ok(camera.command(false).includes("camera-name=/base/soc@0/cci@ac4a000/i2c-bus@1/s5k5e9@2d"));
      await assert.rejects(camera.select("/base/nowhere"), /no such camera/);
      assert.equal(camera.current()?.label, "Macro · 5 MP");
    } finally {
      rmSync(sys, { recursive: true, force: true });
    }
  });

  it("reads multipart frames however the chunks split them", () => {
    const stream = new Uint8Array([...part(jpeg(1)), ...part(jpeg(2)), ...part(jpeg(3))]);
    for (const size of [1, 2, 5, 17, stream.length]) {
      const reader = new MultipartReader(BOUNDARY);
      const bodies: number[] = [];
      for (let at = 0; at < stream.length; at += size) {
        for (const body of reader.push(stream.slice(at, at + size))) {
          assert.equal(body.length, 11);
          bodies.push(body[2] ?? -1);
        }
      }
      assert.deepEqual(bodies, [1, 2, 3], "chunks of " + String(size));
    }
  });

  it("runs the viewfinder while watched and stops after the last watcher", async () => {
    const camera = new Camera({ viewfinder: fakeGst(), idleMs: 50 });
    camera.attach();
    const first = await camera.next(0, 3000);
    assert.notEqual(first, null);
    const second = await camera.next(first?.seq ?? 0, 3000);
    assert.ok((second?.seq ?? 0) > (first?.seq ?? 0));
    camera.detach();
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal(camera.child, null);
  });

  it("keeps a still's last frame and brings the viewfinder back", async () => {
    const camera = new Camera({ viewfinder: fakeGst(), still: fakeGst(), stillFrames: 5, idleMs: 50 });
    camera.attach();
    assert.notEqual(await camera.next(0, 3000), null);
    const photo = await camera.still();
    assert.equal(photo[0], 0xff);
    assert.equal(photo[1], 0xd8);
    // The fifth frame of the still's own run (numbered from 1).
    assert.equal(photo[2], 5);
    assert.equal(camera.shooting, false);
    const after = await camera.next(camera.seq, 3000);
    assert.notEqual(after, null);
    camera.detach();
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.equal(camera.child, null);
  });

  it("refuses a second still while one is taken", async () => {
    const camera = new Camera({ still: fakeGst(), stillFrames: 3 });
    const first = camera.still();
    await assert.rejects(camera.still(), /already/);
    await first;
  });

  it("serves the viewfinder only with the camera's key", async () => {
    const web = mkdtempSync(join(tmpdir(), "os-camera-web-"));
    const camera = new Camera({ viewfinder: fakeGst(), idleMs: 50 });
    const server = await new Promise<LoopbackServer>((resolve) => {
      createLoopbackServer(web, web, 0, resolve, camera);
    });
    const get = (path: string, headers: Record<string, string>): Promise<{ status: number; type: string; body: Uint8Array }> =>
      new Promise((resolve, reject) => {
        const req = request({ host: "127.0.0.1", port: server.port, path, headers }, (res) => {
          const chunks: Uint8Array[] = [];
          res.on("data", (chunk: Uint8Array) => {
            chunks.push(chunk);
            // Two frames are enough: hang up, as a page does when it stops watching.
            if (Buffer.concat(chunks).toString("latin1").split("--" + BOUNDARY).length > 3) req.destroy();
          });
          const done = (): void => resolve({ status: res.statusCode ?? 0, type: String(res.headers["content-type"] ?? ""), body: Buffer.concat(chunks) });
          res.on("end", done);
          res.on("close", done);
        });
        req.on("error", (error: Error) => (error.message.includes("socket hang up") ? undefined : reject(error)));
        req.end();
      });
    try {
      const host = "127.0.0.1:" + String(server.port);
      assert.equal((await get("/camera/stream", { host })).status, 404);
      assert.equal((await get("/camera/stream?k=wrong", { host })).status, 404);
      assert.equal((await get("/camera/stream?k=" + camera.token, { host, "sec-fetch-site": "cross-site" })).status, 404);
      const ok = await get("/camera/stream?k=" + camera.token, { host, "sec-fetch-site": "same-origin" });
      assert.equal(ok.status, 200);
      assert.match(ok.type, /^multipart\/x-mixed-replace; boundary=carlosframe/);
      const frames = new MultipartReader(BOUNDARY).push(ok.body);
      assert.ok(frames.length >= 1);
      assert.equal(frames[0]?.[0], 0xff);
      await new Promise((resolve) => setTimeout(resolve, 300));
      assert.equal(camera.watchers, 0);
    } finally {
      server.close();
      await camera.stop();
      rmSync(web, { recursive: true, force: true });
    }
  });

  it("exposes the camera service", async () => {
    const home = mkdtempSync(join(tmpdir(), "os-camera-service-"));
    const sys = fakeSysfs([]);
    try {
      const service = cameraService(new Camera({ sysfs: sys }), new Photos(home));
      assert.equal(service.name, "camera");
      assert.deepEqual(
        service.methods.map((entry) => entry.name),
        ["cameras", "selectCamera", "takePhoto", "scanStart", "scanFrame", "scanStop"],
      );
      const list = await service.methods[0]?.invoke(new Args([]));
      assert.deepEqual(list, { current: "", cameras: [] });
    } finally {
      rmSync(home, { recursive: true, force: true });
      rmSync(sys, { recursive: true, force: true });
    }
  });
});
