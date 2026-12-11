/**
 * @file The phone's camera, run by the backend. GStreamer's libcamera source encodes JPEG frames
 * and multiplexes them (one multipart part per frame) on its standard output: the viewfinder is a
 * run at a screen's size that the Camera app's page shows as it comes, and a still is a short run
 * at the sensor's full size whose last frame, once the exposure has settled, is the photo.
 * Chromium's own camera path does not reach a page in a controlled frame, so the shell never asks
 * Chromium for the camera. The viewfinder runs only while a page watches it.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { asyncMethod, defineService, method, type Service } from "../host/service.ts";
import type { ScanFrame } from "../contract.ts";
import type { Photos } from "./photos.ts";

/** The multipart boundary between frames, on GStreamer's side and in the HTTP stream. */
export const BOUNDARY = "carlosframe";

/** A camera the phone has: libcamera's id for it (its device-tree path) and what the app calls it. */
export class CameraSpec {
  id: string;
  label: string;
  /** The viewfinder's size and the still's, as the sensor gives them (before turning upright). */
  view: string;
  still: string;

  constructor(id: string, label: string, view: string, still: string) {
    this.id = id;
    this.label = label;
    this.view = view;
    this.still = still;
  }
}

/** The sensors carlOS knows, by their I2C device name: what they are called and their sizes. */
class KnownSensor {
  name: string;
  label: string;
  view: string;
  still: string;

  constructor(name: string, label: string, view: string, still: string) {
    this.name = name;
    this.label = label;
    this.view = view;
    this.still = still;
  }
}

// Excalibur's back cameras, the ultrawide first: it is the one for everyday photos (the macro
// focuses only up close).
const KNOWN = [
  new KnownSensor("gc8034", "Ultrawide · 8 MP", "width=1632,height=1224", "width=3264,height=2448"),
  new KnownSensor("s5k5e9", "Macro · 5 MP", "width=1280,height=960", "width=2584,height=1944"),
];

/**
 * The cameras that are there now: the known sensors whose driver bound, under `sysfs`
 * (`/sys` on the phone), each by the device-tree path libcamera names it with.
 * @param sysfs
 */
export const findCameras = (sysfs = "/sys"): CameraSpec[] => {
  const devices = join(sysfs, "bus", "i2c", "devices");
  const found: CameraSpec[] = [];
  let entries: string[] = [];
  try {
    entries = readdirSync(devices);
  } catch {
    return found;
  }
  for (const known of KNOWN) {
    for (const entry of entries) {
      const dir = join(devices, entry);
      let name = "";
      try {
        name = readFileSync(join(dir, "name"), "utf8").trim();
      } catch {
        continue;
      }
      if (name !== known.name || !existsSync(join(dir, "driver"))) continue;
      let node = "";
      try {
        node = realpathSync(join(dir, "of_node"));
      } catch {
        continue;
      }
      const at = node.indexOf("/devicetree/base/");
      if (at < 0) continue;
      found.push(new CameraSpec(node.slice(at + "/devicetree".length), known.label, known.view, known.still));
    }
  }
  return found;
};

// The sensors are mounted a quarter turn from the phone's portrait (libcamera's rotation, 270):
// frames are turned a quarter turn clockwise here (checked on the phone: counterclockwise left
// them upside down), so every page and photo is already upright in portrait.
const pipeline = (camera: CameraSpec, size: string, quality: number): string[] => [
  "gst-launch-1.0", "-q", "libcamerasrc", "camera-name=" + camera.id, "!",
  "video/x-raw," + size, "!", "videoconvert", "!", "videoflip", "method=clockwise", "!",
  "jpegenc", "quality=" + String(quality), "!", "multipartmux", "boundary=" + BOUNDARY, "!", "fdsink", "fd=1",
];

/** The viewfinder: a screen's size, a light JPEG per frame. */
export const viewfinderCommand = (camera: CameraSpec): string[] => pipeline(camera, camera.view, 70);
/** A still: the sensor's whole picture. */
export const stillCommand = (camera: CameraSpec): string[] => pipeline(camera, camera.still, 92);
/** Frames a still reads before keeping one: the automatic exposure settles in about seven. */
export const STILL_FRAMES = 9;

const ascii = (bytes: Uint8Array, start: number, end: number): string => {
  let out = "";
  for (let i = start; i < end; i++) out += String.fromCharCode(bytes[i] ?? 0);
  return out;
};

const indexOf = (haystack: Uint8Array, needle: Uint8Array, from: number): number => {
  const last = haystack.length - needle.length;
  for (let i = from; i <= last; i++) {
    let j = 0;
    while (j < needle.length && haystack[i + j] === needle[j]) j++;
    if (j === needle.length) return i;
  }
  return -1;
};

const HEAD_END = new Uint8Array([13, 10, 13, 10]);

/**
 * Splits a multipart byte stream into its parts' bodies, as the chunks come: each part opens with
 * `--<boundary>`, its headers name its `Content-Length`, and a blank line starts its body.
 */
export class MultipartReader {
  marker: Uint8Array;
  buffer: Uint8Array;

  constructor(boundary: string) {
    this.marker = new TextEncoder().encode("--" + boundary);
    this.buffer = new Uint8Array(0);
  }

  /**
   * Add a chunk; answers the bodies it completed.
   * @param chunk
   */
  push(chunk: Uint8Array): Uint8Array[] {
    const joined = new Uint8Array(this.buffer.length + chunk.length);
    joined.set(this.buffer, 0);
    joined.set(chunk, this.buffer.length);
    const parts: Uint8Array[] = [];
    let at = 0;
    for (;;) {
      const start = indexOf(joined, this.marker, at);
      if (start < 0) break;
      const headEnd = indexOf(joined, HEAD_END, start + this.marker.length);
      if (headEnd < 0) {
        at = start;
        break;
      }
      const match = /content-length:\s*(\d+)/i.exec(ascii(joined, start + this.marker.length, headEnd));
      const bodyStart = headEnd + HEAD_END.length;
      if (match === null) {
        // A part without its length is skipped: the next boundary starts the next one.
        at = bodyStart;
        continue;
      }
      const length = Number(match[1]);
      if (joined.length < bodyStart + length) {
        at = start;
        break;
      }
      parts.push(joined.slice(bodyStart, bodyStart + length));
      at = bodyStart + length;
    }
    // Keep from the last unfinished part (or the tail a boundary may still start in).
    const keepFrom = indexOf(joined, this.marker, at) >= 0 ? indexOf(joined, this.marker, at) : Math.max(at, joined.length - this.marker.length);
    this.buffer = joined.slice(keepFrom);
    return parts;
  }
}

/** A frame of the viewfinder: its JPEG and its place in the run. */
export class Frame {
  seq: number;
  jpeg: Uint8Array;

  constructor(seq: number, jpeg: Uint8Array) {
    this.seq = seq;
    this.jpeg = jpeg;
  }
}

/** Someone waiting for the next frame. */
class Waiter {
  after: number;
  settle: (frame: Frame | null) => void;

  constructor(after: number, settle: (frame: Frame | null) => void) {
    this.after = after;
    this.settle = settle;
  }
}

export interface CameraOptions {
  /** Commands that replace GStreamer's, for every camera (tests, the screenshot tool). */
  viewfinder?: string[];
  still?: string[];
  stillFrames?: number;
  /** How long the viewfinder runs on once its last watcher has gone. */
  idleMs?: number;
  /** Where the cameras are found (`/sys`). */
  sysfs?: string;
}

export class Camera {
  /** Asked of every viewfinder request: a page that does not know it gets nothing. */
  token: string;
  viewfinder: string[] | null;
  stillCommand: string[] | null;
  sysfs: string;
  /** The camera chosen in the app, by id; empty: the first there is. */
  selected: string;
  stillFrames: number;
  idleMs: number;
  child: ChildProcess | null;
  frame: Frame | null;
  seq: number;
  watchers: number;
  waiters: Waiter[];
  idle: ReturnType<typeof setTimeout> | null;
  /** A still is being taken: the viewfinder stays off until it is done. */
  shooting: boolean;

  constructor(options: CameraOptions = {}) {
    this.token = randomBytes(16).toString("hex");
    this.viewfinder = options.viewfinder ?? null;
    this.stillCommand = options.still ?? null;
    this.sysfs = options.sysfs ?? "/sys";
    this.selected = "";
    this.stillFrames = options.stillFrames ?? STILL_FRAMES;
    this.idleMs = options.idleMs ?? 1500;
    this.child = null;
    this.frame = null;
    this.seq = 0;
    this.watchers = 0;
    this.waiters = [];
    this.idle = null;
    this.shooting = false;
  }

  /** The cameras there are now. */
  list(): CameraSpec[] {
    return findCameras(this.sysfs);
  }

  /** The camera in use: the one chosen if it is still there, else the first. */
  current(): CameraSpec | null {
    const cameras = this.list();
    return cameras.find((camera) => camera.id === this.selected) ?? cameras[0] ?? null;
  }

  /**
   * Use another camera: the viewfinder, if running, comes back on it.
   * @param id
   */
  select(id: string): Promise<void> {
    if (!this.list().some((camera) => camera.id === id)) return Promise.reject(new Error("no such camera"));
    this.selected = id;
    if (this.child === null || this.shooting) return Promise.resolve();
    return this.stop().then(() => this.start());
  }

  /** @param still */
  command(still: boolean): string[] {
    const fixed = still ? this.stillCommand : this.viewfinder;
    if (fixed !== null) return fixed;
    const camera = this.current();
    if (camera === null) return [];
    return still ? stillCommand(camera) : viewfinderCommand(camera);
  }

  /** A page started watching the viewfinder. */
  attach(): void {
    this.watchers++;
    if (this.idle !== null) {
      clearTimeout(this.idle);
      this.idle = null;
    }
    this.start();
  }

  /** A page stopped watching; the camera turns off shortly after the last one. */
  detach(): void {
    this.watchers = Math.max(0, this.watchers - 1);
    if (this.watchers > 0 || this.idle !== null) return;
    this.idle = setTimeout(() => {
      this.idle = null;
      if (this.watchers === 0) void this.stop();
    }, this.idleMs);
  }

  start(): void {
    if (this.child !== null || this.shooting || this.watchers === 0) return;
    const [command, ...args] = this.command(false);
    if (command === undefined) {
      // No camera yet (one may bind a little after boot): look again while someone watches.
      setTimeout(() => this.start(), 2000);
      return;
    }
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "ignore"] });
    this.child = child;
    const reader = new MultipartReader(BOUNDARY);
    const stdout = child.stdout;
    if (stdout !== null) {
      stdout.on("data", (chunk: Uint8Array) => {
        for (const jpeg of reader.push(chunk)) this.publish(jpeg);
      });
    }
    child.on("error", (error: Error) => {
      process.stderr.write("carlos-shell: the camera did not start: " + error.message + "\n");
    });
    child.on("exit", () => {
      if (this.child !== child) return;
      this.child = null;
      // Gone while watched (the camera still busy after a still, or a hiccup): try again shortly.
      if (this.watchers > 0 && !this.shooting) setTimeout(() => this.start(), 1000);
    });
  }

  /** Turn the viewfinder off; answers once its process has let go of the camera. */
  stop(): Promise<void> {
    const child = this.child;
    this.child = null;
    if (child === null || child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
    return new Promise((resolve) => {
      child.on("close", () => resolve());
      child.kill("SIGTERM");
    });
  }

  /** @param jpeg */
  publish(jpeg: Uint8Array): void {
    this.seq++;
    const frame = new Frame(this.seq, jpeg);
    this.frame = frame;
    const waiting = this.waiters;
    this.waiters = [];
    for (const waiter of waiting) waiter.settle(frame);
  }

  /**
   * The first frame after `after`; null when none comes within `timeoutMs` (the viewfinder paused
   * for a still, or the camera is gone).
   * @param after
   * @param timeoutMs
   */
  next(after: number, timeoutMs = 4000): Promise<Frame | null> {
    const frame = this.frame;
    if (frame !== null && frame.seq > after && this.child !== null) return Promise.resolve(frame);
    return new Promise((resolve) => {
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        this.waiters = this.waiters.filter((waiter) => waiter.settle !== settle);
        resolve(null);
      }, timeoutMs);
      const settle = (next: Frame | null): void => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(next);
      };
      this.waiters.push(new Waiter(after, settle));
    });
  }

  /**
   * A photo at the sensor's full size: the viewfinder pauses, a short run reads `stillFrames`
   * frames and the last one is kept, and the viewfinder comes back for whoever watches it.
   */
  still(): Promise<Uint8Array> {
    if (this.shooting) return Promise.reject(new Error("a photo is already being taken"));
    this.shooting = true;
    return this.stop().then(() => new Promise<Uint8Array>((resolve, reject) => {
      const [command, ...args] = this.command(true);
      if (command === undefined) {
        reject(new Error("no camera"));
        return;
      }
      const child = spawn(command, args, { stdio: ["ignore", "pipe", "ignore"] });
      const reader = new MultipartReader(BOUNDARY);
      let count = 0;
      let kept: Uint8Array | null = null;
      let failure: Error | null = null;
      // The run is asked to end once it has its frames (or took too long); the photo is answered
      // when the process has exited, so the camera is free again for the viewfinder.
      const end = (): void => {
        clearTimeout(timer);
        child.kill("SIGTERM");
      };
      const timer = setTimeout(() => {
        failure = new Error("the camera took too long");
        end();
      }, 10000);
      const stdout = child.stdout;
      if (stdout !== null) {
        stdout.on("data", (chunk: Uint8Array) => {
          for (const jpeg of reader.push(chunk)) {
            kept = jpeg;
            count++;
            if (count === this.stillFrames) end();
          }
        });
      }
      child.on("error", (error: Error) => {
        failure = error;
      });
      child.on("close", () => {
        clearTimeout(timer);
        if (kept !== null) resolve(kept);
        else reject(failure ?? new Error("the camera gave no picture"));
      });
    })).finally(() => {
      this.shooting = false;
      this.start();
    });
  }
}

/** What a scan needs of a camera: the viewfinder and its next frame. */
export interface ScanCamera {
  attach(): void;
  detach(): void;
  next(after: number, timeoutMs?: number): Promise<Frame | null>;
}

export interface ScanOptions {
  /** How long a scan waits for its next frame. */
  waitMs?: number;
  /** How long a scan nobody asks a frame of keeps the camera on. */
  idleMs?: number;
}

/**
 * A QR scan's hold on the viewfinder: attaching for it, detaching when it stops or when nobody has
 * asked it for a frame for `idleMs` (a page that went away must not leave the camera on).
 */
export class Scan {
  camera: ScanCamera;
  waitMs: number;
  idleMs: number;
  attached: boolean;
  idle: ReturnType<typeof setTimeout> | null;

  constructor(camera: ScanCamera, options: ScanOptions = {}) {
    this.camera = camera;
    this.waitMs = options.waitMs ?? 2000;
    this.idleMs = options.idleMs ?? 10000;
    this.attached = false;
    this.idle = null;
  }

  /** Start the viewfinder for the scan; a second start while it runs does not attach twice. */
  start(): void {
    if (this.attached) return;
    this.attached = true;
    this.camera.attach();
    this.watch();
  }

  /** A frame after `after`, or null when none came; asking keeps the scan watching. */
  frame(after: number): Promise<ScanFrame | null> {
    if (!this.attached) return Promise.resolve(null);
    this.watch();
    return this.camera.next(after, this.waitMs).then((frame) =>
      frame !== null ? { seq: frame.seq, jpeg: Buffer.from(frame.jpeg).toString("base64") } : null,
    );
  }

  /** Stop the scan's viewfinder; a scan already stopped does nothing. */
  stop(): void {
    if (this.idle !== null) {
      clearTimeout(this.idle);
      this.idle = null;
    }
    if (!this.attached) return;
    this.attached = false;
    this.camera.detach();
  }

  private watch(): void {
    if (this.idle !== null) clearTimeout(this.idle);
    this.idle = setTimeout(() => {
      this.idle = null;
      this.stop();
    }, this.idleMs);
  }
}

const cameraList = (camera: Camera): { current: string; cameras: { id: string; label: string }[] } => {
  const current = camera.current();
  return { current: current !== null ? current.id : "", cameras: camera.list().map((spec) => ({ id: spec.id, label: spec.label })) };
};

export const cameraService = (camera: Camera, photos: Photos): Service => {
  const scan = new Scan(camera);
  return defineService({
    name: "camera",
    methods: [
      method("cameras", [], () => cameraList(camera)),
      asyncMethod("selectCamera", ["string"], (args) => camera.select(args.str(0)).then(() => cameraList(camera))),
      asyncMethod("takePhoto", [], () => {
        const preview = camera.frame;
        return camera.still().then((jpeg) => ({
          path: photos.save(jpeg, camera.current()?.label ?? ""),
          preview: preview !== null ? "data:image/jpeg;base64," + Buffer.from(preview.jpeg).toString("base64") : "",
        }));
      }),
      method("scanStart", [], () => scan.start()),
      asyncMethod("scanFrame", ["number"], (args) => scan.frame(args.num(0))),
      method("scanStop", [], () => scan.stop()),
    ],
    events: [],
  });
};
