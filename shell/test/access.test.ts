import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runInNewContext } from "node:vm";
import {
  ACCESS_ANSWER_EVENT,
  ACCESS_EVENT,
  accessShim,
  parseAccessDetail,
  parseFramePermission,
} from "../src/access.ts";

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => boolean, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (check()) return true;
    await delay(5);
  }
  return false;
};

interface Ask {
  id: string;
  want: string[];
}

interface Report {
  id: string;
  stopped: string;
}

class FakeTrack {
  kind: string;
  label = "fake";
  readyState = "live";
  handlers: Map<string, Array<() => void>>;

  constructor(kind: string) {
    this.kind = kind;
    this.handlers = new Map();
  }

  addEventListener(type: string, handler: () => void): void {
    const list = this.handlers.get(type) ?? [];
    list.push(handler);
    this.handlers.set(type, list);
  }

  removeEventListener(): void {}

  stop(): void {
    this.readyState = "ended";
    for (const handler of this.handlers.get("ended") ?? []) handler();
  }
}

class FakeStream {
  tracks: FakeTrack[];

  constructor(tracks: FakeTrack[]) {
    this.tracks = tracks;
  }

  getTracks(): FakeTrack[] {
    return this.tracks;
  }
}

interface World {
  context: Record<string, unknown>;
  asks: Ask[];
  reports: Report[];
  mediaCalls: unknown[];
  geoCalls: string[];
  cleared: number[];
  clipboardCalls: string[];
  streams: FakeStream[];
}

interface WorldOptions {
  respond?: (ask: Ask, answer: (allowed: boolean) => void) => void;
  timeoutMs?: number;
}

const makeWorld = (options: WorldOptions): World => {
  const asks: Ask[] = [];
  const reports: Report[] = [];
  const mediaCalls: unknown[] = [];
  const geoCalls: string[] = [];
  const cleared: number[] = [];
  const clipboardCalls: string[] = [];
  const streams: FakeStream[] = [];
  const listeners = new Map<string, Array<(event: { type: string; detail?: string }) => void>>();
  let serial = 0;
  let watchSerial = 0;
  const respond = options.respond ?? ((_ask, answer) => answer(false));

  const mediaDevices = {
    getUserMedia: (constraints: { audio?: boolean; video?: boolean }) => {
      mediaCalls.push(constraints);
      const tracks: FakeTrack[] = [];
      if (constraints && constraints.audio) tracks.push(new FakeTrack("audio"));
      if (constraints && constraints.video) tracks.push(new FakeTrack("video"));
      const stream = new FakeStream(tracks);
      streams.push(stream);
      return Promise.resolve(stream);
    },
  };
  const geolocation = {
    getCurrentPosition: (success: (position: unknown) => void) => {
      geoCalls.push("get");
      setTimeout(() => success({ coords: { latitude: 1.25, longitude: 2.5, accuracy: 5 } }), 0);
    },
    watchPosition: (success: (position: unknown) => void) => {
      const id = ++watchSerial;
      geoCalls.push("watch:" + String(id));
      setTimeout(() => success({ coords: { latitude: 1.25, longitude: 2.5, accuracy: 5 } }), 0);
      return id;
    },
    clearWatch: (id: number) => {
      cleared.push(id);
    },
  };
  const clipboard = {
    readText: () => {
      clipboardCalls.push("readText");
      return Promise.resolve("clipboard text");
    },
    read: () => {
      clipboardCalls.push("read");
      return Promise.resolve([{ types: ["text/plain"] }]);
    },
    writeText: () => {
      clipboardCalls.push("writeText");
      return Promise.resolve();
    },
  };

  const context: Record<string, unknown> = {};
  context["window"] = context;
  context["crypto"] = { randomUUID: () => "id-" + String(++serial) };
  context["console"] = console;
  context["setTimeout"] = setTimeout;
  context["clearTimeout"] = clearTimeout;
  context["DOMException"] = class extends Error {
    constructor(message: string, name: string) {
      super(message);
      this.name = name;
    }
  };
  context["CustomEvent"] = class {
    type: string;
    detail: string | undefined;
    constructor(type: string, init?: { detail?: string }) {
      this.type = type;
      this.detail = init?.detail;
    }
  };
  context["addEventListener"] = (type: string, handler: (event: { type: string; detail?: string }) => void): void => {
    const list = listeners.get(type) ?? [];
    list.push(handler);
    listeners.set(type, list);
  };
  context["removeEventListener"] = (type: string, handler: (event: { type: string; detail?: string }) => void): void => {
    listeners.set(type, (listeners.get(type) ?? []).filter((entry) => entry !== handler));
  };
  context["dispatchEvent"] = (event: { type: string; detail?: string }): boolean => {
    if (event.type === ACCESS_EVENT && typeof event.detail === "string") {
      let detail: Record<string, unknown> | null = null;
      try {
        detail = JSON.parse(event.detail) as Record<string, unknown>;
      } catch {
        detail = null;
      }
      if (detail !== null && Array.isArray(detail["want"])) {
        const ask: Ask = { id: String(detail["id"]), want: (detail["want"] as unknown[]).map(String) };
        asks.push(ask);
        respond(ask, (allowed) => {
          (context["dispatchEvent"] as (event: unknown) => boolean)(new (context["CustomEvent"] as new (type: string, init: { detail: string }) => { type: string; detail: string })(ACCESS_ANSWER_EVENT, {
            detail: JSON.stringify({ id: ask.id, allowed }),
          }));
        });
      } else if (detail !== null && typeof detail["stopped"] === "string") {
        reports.push({ id: String(detail["id"]), stopped: detail["stopped"] });
      }
    }
    for (const handler of (listeners.get(event.type) ?? []).slice()) {
      try {
        handler(event);
      } catch {
        // A failing listener does not stop the event, as in the browser.
      }
    }
    return true;
  };
  context["navigator"] = {
    mediaDevices,
    geolocation,
    clipboard,
    getUserMedia: () => {
      throw new Error("the shim should route the legacy call through getUserMedia");
    },
  };
  runInNewContext(accessShim(options.timeoutMs ?? 120000), context);
  return { context, asks, reports, mediaCalls, geoCalls, cleared, clipboardCalls, streams };
};

const mediaOf = (world: World): { getUserMedia: (constraints: { audio?: boolean; video?: boolean }) => Promise<FakeStream> } =>
  (world.context["navigator"] as { mediaDevices: { getUserMedia: (constraints: { audio?: boolean; video?: boolean }) => Promise<FakeStream> } }).mediaDevices;

const geoOf = (world: World): {
  getCurrentPosition: (success: (position: unknown) => void, failure?: (error: Record<string, unknown>) => void, options?: unknown) => void;
  watchPosition: (success: (position: unknown) => void, failure?: (error: unknown) => void) => number;
  clearWatch: (id: number) => void;
} =>
  (world.context["navigator"] as {
    geolocation: {
      getCurrentPosition: (success: (position: unknown) => void, failure?: (error: Record<string, unknown>) => void, options?: unknown) => void;
      watchPosition: (success: (position: unknown) => void, failure?: (error: unknown) => void) => number;
      clearWatch: (id: number) => void;
    };
  }).geolocation;

const clipboardOf = (world: World): { readText: () => Promise<string>; read: () => Promise<unknown[]>; writeText: () => Promise<void> } =>
  (world.context["navigator"] as { clipboard: { readText: () => Promise<string>; read: () => Promise<unknown[]>; writeText: () => Promise<void> } }).clipboard;

describe("frame permissions", () => {
  it("accepts only a bare http(s) origin, a known permission and granted or denied", () => {
    assert.deepEqual(parseFramePermission("https://web.whatsapp.com", "location", "granted"), {
      origin: "https://web.whatsapp.com",
      name: "geolocation",
      setting: "granted",
    });
    assert.deepEqual(parseFramePermission("http://127.0.0.1:8080", "clipboard-read", "denied"), {
      origin: "http://127.0.0.1:8080",
      name: "clipboard-read",
      setting: "denied",
    });
    assert.deepEqual(parseFramePermission("https://x.com", "notifications", "granted"), {
      origin: "https://x.com",
      name: "notifications",
      setting: "granted",
    });
    assert.equal(parseFramePermission("https://x.com/", "location", "granted"), null);
    assert.equal(parseFramePermission("https://x.com/path", "location", "granted"), null);
    assert.equal(parseFramePermission("https://x.com ", "location", "granted"), null);
    assert.equal(parseFramePermission("ftp://x.com", "location", "granted"), null);
    assert.equal(parseFramePermission("https://x.com", "camera", "granted"), null);
    assert.equal(parseFramePermission("https://x.com", "location", "prompt"), null);
    assert.equal(parseFramePermission(1, "location", "granted"), null);
  });

  it("parses an ask or a stop report, and nothing else", () => {
    assert.deepEqual(parseAccessDetail('{"id":"a","want":["camera","microphone"]}'), { id: "a", want: ["camera", "microphone"] });
    assert.deepEqual(parseAccessDetail('{"id":"b","stopped":"location"}'), { id: "b", stopped: "location" });
    assert.equal(parseAccessDetail("not json"), null);
    assert.equal(parseAccessDetail("null"), null);
    assert.equal(parseAccessDetail('{"id":"","want":["camera"]}'), null);
    assert.equal(parseAccessDetail('{"id":"' + "x".repeat(65) + '","want":["camera"]}'), null);
    assert.equal(parseAccessDetail('{"id":"a","want":[]}'), null);
    assert.equal(parseAccessDetail('{"id":"a","want":["camera","camera"]}'), null);
    assert.equal(parseAccessDetail('{"id":"a","want":["notifications"]}'), null);
    assert.equal(parseAccessDetail('{"id":"a","want":["camera"],"stopped":"camera"}'), null);
    assert.equal(parseAccessDetail('{"id":"a","stopped":"clipboard-read"}'), null);
    assert.equal(parseAccessDetail('{"id":"a"}'), null);
  });

  it("refuses media when the shell refuses, before calling the real getUserMedia", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(false), 0) });
    await assert.rejects(mediaOf(world).getUserMedia({ audio: true }), (error: { name: string }) => error.name === "NotAllowedError");
    assert.deepEqual(world.asks.map((ask) => ask.want), [["microphone"]]);
    assert.equal(world.mediaCalls.length, 0);
  });

  it("calls the real getUserMedia when allowed, and reports each kind once all its tracks ended", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(true), 0) });
    const stream = await mediaOf(world).getUserMedia({ audio: true, video: true });
    assert.deepEqual(world.asks.map((ask) => ask.want), [["camera", "microphone"]]);
    assert.equal(world.mediaCalls.length, 1);
    assert.deepEqual(stream.getTracks().map((track) => track.kind), ["audio", "video"]);
    for (const track of stream.getTracks()) track.stop();
    assert.deepEqual(world.reports.map((report) => report.stopped).sort(), ["camera", "microphone"]);
  });

  it("calls the original directly when no camera or microphone was asked for", async () => {
    const world = makeWorld({ respond: (_ask, answer) => answer(true) });
    const stream = await mediaOf(world).getUserMedia({});
    assert.equal(world.asks.length, 0);
    assert.equal(world.mediaCalls.length, 1);
    assert.equal(stream.getTracks().length, 0);
  });

  it("covers the legacy getUserMedia through the same ask", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(true), 0) });
    const legacy = (world.context["navigator"] as { getUserMedia?: (constraints: { audio: boolean }, success: (stream: FakeStream) => void, failure: (error: unknown) => void) => void }).getUserMedia;
    assert.equal(typeof legacy, "function");
    const got: { stream: FakeStream | null } = { stream: null };
    await new Promise<void>((resolve, reject) => {
      legacy?.({ audio: true }, (stream) => {
        got.stream = stream;
        resolve();
      }, reject);
    });
    assert.equal(world.asks.length, 1);
    assert.deepEqual(world.asks[0]?.want, ["microphone"]);
    assert.equal(got.stream?.getTracks()[0]?.kind, "audio");
  });

  it("answers a refused geolocation with Chromium's error shape and never calls the original", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(false), 0) });
    const answer = await new Promise<Record<string, unknown>>((resolve) => {
      geoOf(world).getCurrentPosition(
        () => resolve({ ok: true }),
        (error) => resolve({ ok: false, code: error["code"], message: error["message"], permission: error["PERMISSION_DENIED"] }),
      );
    });
    assert.deepEqual(answer, { ok: false, code: 1, message: "User denied Geolocation", permission: 1 });
    assert.equal(world.geoCalls.length, 0);
    assert.equal(world.reports.length, 0);
  });

  it("reports a location use ended after a single position", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(true), 0) });
    const position = await new Promise<Record<string, unknown>>((resolve) => {
      geoOf(world).getCurrentPosition((value) => resolve(value as Record<string, unknown>));
    });
    assert.deepEqual((position["coords"] as Record<string, unknown>)["latitude"], 1.25);
    assert.equal(world.geoCalls[0], "get");
    assert.deepEqual(world.reports.map((report) => report.stopped), ["location"]);
  });

  it("returns a watch id at once, maps it to the real one and reports when the last watch is cleared", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(true), 0) });
    const geo = geoOf(world);
    const id = geo.watchPosition(() => undefined);
    assert.equal(typeof id, "number");
    assert.equal(await waitFor(() => world.geoCalls.includes("watch:1"), 100), true);
    assert.equal(world.reports.length, 0, "a live watch is not reported");
    geo.clearWatch(id);
    assert.deepEqual(world.cleared, [1]);
    assert.deepEqual(world.reports.map((report) => report.stopped), ["location"]);
  });

  it("refuses clipboard reads, but not writes", async () => {
    const refused = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(false), 0) });
    await assert.rejects(clipboardOf(refused).readText(), (error: { name: string }) => error.name === "NotAllowedError");
    assert.equal(refused.clipboardCalls.length, 0);
    assert.deepEqual(refused.asks.map((ask) => ask.want), [["clipboard-read"]]);

    const allowed = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(true), 0) });
    assert.equal(await clipboardOf(allowed).readText(), "clipboard text");
    assert.deepEqual(await clipboardOf(allowed).read(), [{ types: ["text/plain"] }]);
    await clipboardOf(allowed).writeText();
    assert.deepEqual(allowed.asks.map((ask) => ask.want), [["clipboard-read"], ["clipboard-read"]]);
    assert.deepEqual(allowed.clipboardCalls, ["readText", "read", "writeText"]);
  });

  it("treats no answer within its timeout as a refusal", async () => {
    const world = makeWorld({ timeoutMs: 20, respond: () => undefined });
    const start = Date.now();
    await assert.rejects(mediaOf(world).getUserMedia({ audio: true }), (error: { name: string }) => error.name === "NotAllowedError");
    assert.ok(Date.now() - start >= 15);
    assert.equal(world.mediaCalls.length, 0);
  });
});
