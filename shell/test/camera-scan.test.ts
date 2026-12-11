import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Frame, Scan, type ScanCamera } from "../src/camera.ts";

/** A camera that counts the viewfinder being attached and hands out the frames pushed into it. */
class FakeCamera implements ScanCamera {
  attaches = 0;
  detaches = 0;
  seq = 0;
  last: Frame | null = null;
  waiters: { resolve: (frame: Frame | null) => void }[] = [];

  attach(): void {
    this.attaches++;
  }

  detach(): void {
    this.detaches++;
  }

  push(jpeg: Uint8Array): void {
    this.seq++;
    const frame = new Frame(this.seq, jpeg);
    this.last = frame;
    const waiting = this.waiters;
    this.waiters = [];
    for (const waiter of waiting) waiter.resolve(frame);
  }

  next(after: number, timeoutMs = 4000): Promise<Frame | null> {
    if (this.last !== null && this.last.seq > after) return Promise.resolve(this.last);
    return new Promise((resolve) => {
      const settle = (frame: Frame | null): void => {
        clearTimeout(timer);
        resolve(frame);
      };
      const timer = setTimeout(() => {
        this.waiters = this.waiters.filter((waiter) => waiter.resolve !== settle);
        resolve(null);
      }, timeoutMs);
      this.waiters.push({ resolve: settle });
    });
  }
}

const base64 = (jpeg: Uint8Array): string => Buffer.from(jpeg).toString("base64");

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe("camera scan", () => {
  it("start attaches once, however often it is called", () => {
    const camera = new FakeCamera();
    const scan = new Scan(camera);
    scan.start();
    scan.start();
    assert.equal(camera.attaches, 1);
    assert.equal(scan.attached, true);
    scan.stop();
  });

  it("hands out the viewfinder's frames in order as base64 JPEGs", async () => {
    const camera = new FakeCamera();
    const scan = new Scan(camera);
    scan.start();
    const firstJpeg = new Uint8Array([0xff, 0xd8, 1, 0xff, 0xd9]);
    const secondJpeg = new Uint8Array([0xff, 0xd8, 2, 0xff, 0xd9]);
    camera.push(firstJpeg);
    const first = await scan.frame(0);
    assert.deepEqual(first, { seq: 1, jpeg: base64(firstJpeg) });
    camera.push(secondJpeg);
    const second = await scan.frame(first?.seq ?? 0);
    assert.deepEqual(second, { seq: 2, jpeg: base64(secondJpeg) });
    scan.stop();
  });

  it("stop detaches once", () => {
    const camera = new FakeCamera();
    const scan = new Scan(camera);
    scan.start();
    scan.stop();
    scan.stop();
    assert.equal(camera.detaches, 1);
    assert.equal(scan.attached, false);
  });

  it("detaches itself when nobody asks for a frame for its idle time", async () => {
    const camera = new FakeCamera();
    const scan = new Scan(camera, { idleMs: 30 });
    scan.start();
    await wait(70);
    assert.equal(scan.attached, false);
    assert.equal(camera.detaches, 1);
  });

  it("keeps watching while frames are asked of it", async () => {
    const camera = new FakeCamera();
    const scan = new Scan(camera, { idleMs: 40 });
    scan.start();
    await wait(20);
    camera.push(new Uint8Array([0xff, 0xd8, 1, 0xff, 0xd9]));
    await scan.frame(0);
    await wait(25);
    assert.equal(scan.attached, true);
    scan.stop();
  });

  it("answers null when no frame comes within its wait", async () => {
    const camera = new FakeCamera();
    const scan = new Scan(camera, { waitMs: 30 });
    scan.start();
    const started = Date.now();
    const frame = await scan.frame(0);
    assert.equal(frame, null);
    assert.ok(Date.now() - started >= 25);
    scan.stop();
  });
});
