import assert from "node:assert/strict";
import { defineApp } from "@lightstart/app";
import { openServedStore } from "@lightstart/app/serve";
import { models } from "@carlos/models/index.ts";
import { stores } from "@carlos/models/stores.ts";
import albumModel from "@carlos/models/album.ts";
import trackModel from "@carlos/models/track.ts";
import { createHash } from "node:crypto";
import { request } from "node:http";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Music, musicService, parseDiscoverer, parseEmbeddedArt } from "../src/music.ts";
import { createLoopbackServer, type LoopbackServer } from "../src/loopback.ts";
import { RunResult, type Runner } from "../host/run.ts";
import { Args } from "../host/service.ts";

/** A JPEG header, enough for the cover pipeline's fake output. */
const jpeg = (): Buffer => {
  const bytes = [0xff, 0xd8];
  bytes.push(
    0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x08, 0x00, 0x08, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    0xff, 0xd9,
  );
  return Buffer.from(bytes);
};

interface Tags {
  title?: string;
  artist?: string;
  albumArtist?: string;
  album?: string;
  year?: string;
  track?: string;
  image?: boolean;
}

/** What gst-discoverer-1.0 -v prints for a file, in the shape the parser reads. */
const discoverer = (tags: Tags, duration = "0:00:03.500000000"): string => {
  const lines = ["Analyzing file", "", "Properties:", "  Duration: " + duration, "  Seekable: yes", "  Tags: "];
  if (tags.image === true) lines.push("      image: buffer of 190 bytes, type: image/png");
  if (tags.title !== undefined) lines.push("      title: " + tags.title);
  if (tags.artist !== undefined) lines.push("      artist: " + tags.artist);
  if (tags.albumArtist !== undefined) lines.push("      album artist: " + tags.albumArtist);
  if (tags.album !== undefined) lines.push("      album: " + tags.album);
  if (tags.year !== undefined) lines.push("      datetime: " + tags.year);
  if (tags.track !== undefined) lines.push("      track number: " + tags.track);
  lines.push("      audio codec: Free Lossless Audio Codec (FLAC)", "");
  return lines.join("\n");
};

/** A home, and carlOS's models in memory, for one case. */
const withHome = async (run: (home: string) => void | Promise<void>): Promise<void> => {
  const home = mkdtempSync(join(tmpdir(), "os-music-"));
  const store = await openServedStore({ app: defineApp({ name: "music-test", host: "web", stores }), models, memoryOnly: true });
  try {
    await run(home);
  } finally {
    await store.close();
    rmSync(home, { recursive: true, force: true });
  }
};

const file = (home: string, path: string, bytes: Uint8Array | string = "audio"): string => {
  const full = join(home, "Music", path);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, bytes);
  return full;
};

const systemFile = (system: string, path: string, bytes: Uint8Array | string = "audio"): string => {
  const full = join(system, path);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, bytes);
  return full;
};

/** A track id as the module writes it: the hash of its path relative to the root. */
const idOf = (relative: string): string => createHash("sha1").update(relative).digest("hex").slice(0, 20);

const runFor = (table: Map<string, string>): Runner => {
  const calls: Array<{ command: string; args: string[] }> = [];
  const run: Runner = async (command: string, args: string[]): Promise<RunResult> => {
    calls.push({ command, args });
    if (command === "gst-discoverer-1.0") {
      const path = args[args.length - 1] ?? "";
      return new RunResult(0, table.get(path) ?? discoverer({}), "", false);
    }
    return new RunResult(0, "", "", false);
  };
  (run as Runner & { calls: Array<{ command: string; args: string[] }> }).calls = calls;
  return run;
};

/** A fake gst-launch that writes a JPEG wherever the pipeline's filesink points. */
const coverRun = (table: Map<string, string>, play?: string): Runner => {
  const calls: Array<{ command: string; args: string[] }> = [];
  const run: Runner = async (command: string, args: string[]): Promise<RunResult> => {
    calls.push({ command, args });
    if (command === "gst-discoverer-1.0") {
      const path = args[args.length - 1] ?? "";
      return new RunResult(0, table.get(path) ?? discoverer({}), "", false);
    }
    if (args.includes("-m")) return new RunResult(0, play ?? "", "", false);
    const sink = [...args].reverse().find((arg) => arg.startsWith('location="') && arg.includes(".jpg\""));
    if (sink !== undefined) writeFileSync(sink.slice('location="'.length, -1), jpeg());
    return new RunResult(0, "", "", false);
  };
  (run as Runner & { calls: Array<{ command: string; args: string[] }> }).calls = calls;
  return run;
};

const count = (run: Runner): number => ((run as Runner & { calls?: unknown[] }).calls ?? []).length;

const launchCount = (run: Runner): number =>
  ((run as Runner & { calls?: Array<{ command: string }> }).calls ?? []).filter((call) => call.command === "gst-launch-1.0").length;

describe("music", () => {
  it("parses gst-discoverer's tags and duration", () => {
    const parsed = parseDiscoverer(discoverer({ title: "A Song", album: "An Album", track: "2", year: "2021" }, "0:03:07.250000000"));
    assert.equal(parsed.duration, 187.25);
    assert.equal(parsed.tags["title"], "A Song");
    assert.equal(parsed.tags["album"], "An Album");
    assert.equal(parsed.tags["track number"], "2");
  });

  it("reads the hex image out of a gst-launch tag message", () => {
    const stdout = 'Got message (tag): GstMessageTag, taglist=(taglist)"taglist\\,\\ image\\=\\(sample\\)89504e47:aW1hZ2UvcG5nAA__:x"';
    const art = parseEmbeddedArt(stdout);
    assert.ok(art !== null);
    assert.deepEqual([...art], [0x89, 0x50, 0x4e, 0x47]);
  });

  it("groups files into albums by album, album artist and year, in track order", async () => {
    await withHome(async (home) => {
      const one = file(home, "Fields/02-second.flac");
      const two = file(home, "Fields/01-first.flac");
      const three = file(home, "Other/only.ogg");
      const loose = file(home, "loose.wav");
      const table = new Map<string, string>([
        [one, discoverer({ title: "Second", artist: "A Band", albumArtist: "A Band", album: "Fields", year: "2021", track: "2" }, "0:00:01.000000000")],
        [two, discoverer({ title: "First", artist: "A Band", albumArtist: "A Band", album: "Fields", year: "2021", track: "1" }, "0:00:02.000000000")],
        [three, discoverer({ title: "Only", artist: "Another", albumArtist: "Another", album: "Other", year: "2019", track: "1" }, "0:00:04.000000000")],
        [loose, discoverer({ title: "Loose", artist: "Somebody" }, "0:00:05.000000000")],
      ]);
      const music = new Music(home, { run: runFor(table) });
      const albums = await music.library();
      assert.deepEqual(albums.map((album) => album.name), ["Fields", "Music", "Other"]);
      const fields = albums[0];
      assert.ok(fields !== undefined);
      assert.equal(fields.artist, "A Band");
      assert.equal(fields.year, 2021);
      assert.deepEqual(fields.tracks.map((track) => track.title), ["First", "Second"]);
      assert.equal(fields.tracks[0]?.duration, 2);
      assert.equal(fields.tracks[1]?.duration, 1);
      assert.equal(albums[1]?.artist, "Somebody");
      assert.equal(albums[1]?.year, 0);
      assert.ok(albums.every((album) => album.tracks.every((track) => !track.id.includes("/") && !track.id.includes("."))));
      assert.equal(JSON.stringify(albums).includes(".flac"), false);
    });
  });

  it("finds a cover beside the files first and caches the small JPEG", async () => {
    await withHome(async (home) => {
      const track = file(home, "Fields/01-first.flac");
      file(home, "Fields/cover.jpg", jpeg());
      const table = new Map([[track, discoverer({ title: "First", album: "Fields" })]]);
      const run = coverRun(table);
      const music = new Music(home, { run });
      const [album] = await music.library();
      assert.ok(album !== undefined);
      const covers = await music.covers([album.id]);
      assert.equal(covers.length, 1);
      assert.ok(covers[0]?.data.startsWith("data:image/jpeg;base64,"));
      const launches = launchCount(run);
      assert.equal(launches, 1);
      await music.covers([album.id]);
      assert.equal(launchCount(run), launches, "the cached cover is used again");
      const mtime = Math.round(statSync(join(home, "Music/Fields/cover.jpg")).mtimeMs);
      assert.equal(existsSync(join(home, ".cache/carlos/music/" + album.id + "-" + String(mtime) + ".jpg")), true);
    });
  });

  it("falls back to art embedded in the first track", async () => {
    await withHome(async (home) => {
      const track = file(home, "Fields/01-first.flac");
      const table = new Map([[track, discoverer({ title: "First", album: "Fields", image: true })]]);
      const run = coverRun(table, "image\\=\\(sample\\)89504e470d0a1a0a:__");
      const music = new Music(home, { run });
      const [album] = await music.library();
      assert.ok(album !== undefined);
      const covers = await music.covers([album.id]);
      assert.equal(covers.length, 1);
      assert.ok(covers[0]?.data.startsWith("data:image/jpeg;base64,"));
    });
  });

  it("refuses paths outside Music, including a symlink that points there", async () => {
    await withHome(async (home) => {
      const inside = file(home, "Fields/01-first.flac");
      const outside = join(home, "outside.flac");
      writeFileSync(outside, "not yours");
      mkdirSync(join(home, "Music"), { recursive: true });
      symlinkSync(outside, join(home, "Music", "link.flac"));
      const music = new Music(home);
      assert.equal(music.resolve("Fields/01-first.flac"), inside);
      assert.throws(() => music.resolve("../outside.flac"), /outside Music/);
      assert.throws(() => music.resolve("/etc/passwd"), /outside Music|audio/);
      assert.throws(() => music.resolve("link.flac"), /outside Music/);
    });
  });

  it("rescans only when the Music folder's mtime changes", async () => {
    await withHome(async (home) => {
      const track = file(home, "Fields/01-first.flac");
      const table = new Map([[track, discoverer({ title: "First", album: "Fields" })]]);
      const run = runFor(table);
      const music = new Music(home, { run });
      await music.library();
      const first = count(run);
      assert.ok(first > 0);
      await music.library();
      assert.equal(count(run), first);
      const root = join(home, "Music");
      utimesSync(root, new Date(), new Date(Date.now() + 5000));
      await music.library();
      assert.equal(count(run), first * 2);
    });
  });

  it("keeps the album and track rows in step with the folder", async () => {
    await withHome(async (home) => {
      const one = file(home, "Fields/01-first.flac");
      const two = file(home, "Fields/02-second.flac");
      const table = new Map([
        [one, discoverer({ title: "First", albumArtist: "A Band", album: "Fields", year: "2021", track: "1" })],
        [two, discoverer({ title: "Second", albumArtist: "A Band", album: "Fields", year: "2021", track: "2" })],
      ]);
      const music = new Music(home, { run: runFor(table) });
      const albums = await music.library();
      const albumRows = await albumModel.getAll({});
      assert.deepEqual(albumRows.map((row) => [row["id"], row["name"], row["year"]]), [[albums[0]?.id, "Fields", 2021]]);
      assert.deepEqual((await trackModel.getAll({})).map((row) => row["title"]).sort(), ["First", "Second"]);

      rmSync(two);
      utimesSync(join(home, "Music", "Fields"), new Date(), new Date(Date.now() + 5000));
      utimesSync(join(home, "Music"), new Date(), new Date(Date.now() + 5000));
      await music.library();
      assert.deepEqual((await trackModel.getAll({})).map((row) => row["title"]), ["First"], "a track gone from the folder leaves its row");
      assert.equal(String((await trackModel.getAll({}))[0]?.["album"]), albums[0]?.id);
    });
  });

  it("lists the person's albums before the system folder's", async () => {
    await withHome(async (home) => {
      const system = mkdtempSync(join(tmpdir(), "os-music-system-"));
      try {
        const mine = file(home, "Zebra/01-last.flac");
        const theirs = systemFile(system, "Aardvark/01-first.flac");
        const table = new Map<string, string>([
          [mine, discoverer({ title: "Last", artist: "Z Band", albumArtist: "Z Band", album: "Zebra", year: "2020", track: "1" })],
          [theirs, discoverer({ title: "First", artist: "A Band", albumArtist: "A Band", album: "Aardvark", year: "2021", track: "1" })],
        ]);
        const music = new Music(home, { system, run: runFor(table) });
        const albums = await music.library();
        assert.deepEqual(albums.map((album) => album.name), ["Zebra", "Aardvark"]);
      } finally {
        rmSync(system, { recursive: true, force: true });
      }
    });
  });

  it("keeps home ids and gives system tracks and albums their own", async () => {
    await withHome(async (home) => {
      const system = mkdtempSync(join(tmpdir(), "os-music-system-"));
      try {
        const mine = file(home, "Fields/01-first.flac");
        const theirs = systemFile(system, "Fields/01-first.flac");
        const table = new Map<string, string>([
          [mine, discoverer({ title: "First", artist: "Home Band", albumArtist: "Home Band", album: "Fields", year: "2020", track: "1" })],
          [theirs, discoverer({ title: "First", artist: "System Band", albumArtist: "System Band", album: "Fields", year: "2020", track: "1" })],
        ]);
        const music = new Music(home, { system, run: runFor(table) });
        const albums = await music.library();
        const homeAlbum = albums.find((album) => album.artist === "Home Band");
        const systemAlbum = albums.find((album) => album.artist === "System Band");
        assert.ok(homeAlbum !== undefined);
        assert.ok(systemAlbum !== undefined);
        assert.notEqual(homeAlbum.id, systemAlbum.id);
        const homeTrack = homeAlbum.tracks[0];
        const systemTrack = systemAlbum.tracks[0];
        assert.ok(homeTrack !== undefined);
        assert.ok(systemTrack !== undefined);
        assert.equal(homeTrack.id, idOf("Fields/01-first.flac"));
        assert.notEqual(homeTrack.id, systemTrack.id);
        assert.notEqual(systemAlbum.id, systemTrack.id);
      } finally {
        rmSync(system, { recursive: true, force: true });
      }
    });
  });

  it("serves a system track and refuses a symlink leaving the system folder", async () => {
    await withHome(async (home) => {
      const system = mkdtempSync(join(tmpdir(), "os-music-system-"));
      try {
        const bytes = Buffer.from("system-bytes");
        const theirs = systemFile(system, "Zoo/01-first.flac", bytes);
        const outside = join(home, "outside.flac");
        writeFileSync(outside, "not yours");
        mkdirSync(join(system, "Zoo"), { recursive: true });
        symlinkSync(outside, join(system, "Zoo/link.flac"));
        const table = new Map<string, string>([[theirs, discoverer({ title: "First", album: "Zoo" })]]);
        const music = new Music(home, { system, run: runFor(table) });
        const [album] = await music.library();
        assert.ok(album !== undefined);
        const id = album.tracks[0]?.id ?? "";
        assert.equal(await music.file(id), theirs);
        assert.equal(await music.file(idOf("system:Zoo/link.flac")), null);
        assert.throws(() => music.resolveSystem("Zoo/link.flac"), /outside Music/);
      } finally {
        rmSync(system, { recursive: true, force: true });
      }
    });
  });

  it("lists system albums when there is no Music folder", async () => {
    await withHome(async (home) => {
      const system = mkdtempSync(join(tmpdir(), "os-music-system-"));
      try {
        const theirs = systemFile(system, "Zoo/01-first.flac");
        const table = new Map<string, string>([[theirs, discoverer({ title: "First", album: "Zoo" })]]);
        const music = new Music(home, { system, run: runFor(table) });
        const albums = await music.library();
        assert.deepEqual(albums.map((album) => album.name), ["Zoo"]);
      } finally {
        rmSync(system, { recursive: true, force: true });
      }
    });
  });

  it("changes nothing when the system folder is missing", async () => {
    await withHome(async (home) => {
      const track = file(home, "Fields/01-first.flac");
      const table = new Map<string, string>([[track, discoverer({ title: "First", album: "Fields" })]]);
      const plain = await new Music(home, { run: runFor(table) }).library();
      const missing = await new Music(home, { system: join(home, "nope"), run: runFor(table) }).library();
      assert.deepEqual(missing, plain);
    });
  });

  it("rescans when the system folder's mtime changes", async () => {
    await withHome(async (home) => {
      const system = mkdtempSync(join(tmpdir(), "os-music-system-"));
      try {
        const mine = file(home, "Fields/01-first.flac");
        const theirs = systemFile(system, "Zoo/01-first.flac");
        const table = new Map<string, string>([
          [mine, discoverer({ title: "First", album: "Fields" })],
          [theirs, discoverer({ title: "First", album: "Zoo" })],
        ]);
        const run = runFor(table);
        const music = new Music(home, { system, run });
        await music.library();
        const first = count(run);
        assert.equal(first, 2);
        await music.library();
        assert.equal(count(run), first);
        utimesSync(system, new Date(), new Date(Date.now() + 5000));
        await music.library();
        assert.equal(count(run), first * 2);
      } finally {
        rmSync(system, { recursive: true, force: true });
      }
    });
  });

  it("finds a system album's cover beside the files", async () => {
    await withHome(async (home) => {
      const system = mkdtempSync(join(tmpdir(), "os-music-system-"));
      try {
        const track = systemFile(system, "Zoo/01-first.flac");
        systemFile(system, "Zoo/cover.jpg", jpeg());
        const table = new Map<string, string>([[track, discoverer({ title: "First", album: "Zoo" })]]);
        const music = new Music(home, { system, run: coverRun(table) });
        const [album] = await music.library();
        assert.ok(album !== undefined);
        const covers = await music.covers([album.id]);
        assert.equal(covers.length, 1);
        assert.ok(covers[0]?.data.startsWith("data:image/jpeg;base64,"));
        const mtime = Math.round(statSync(join(system, "Zoo/cover.jpg")).mtimeMs);
        assert.equal(existsSync(join(home, ".cache/carlos/music/" + album.id + "-" + String(mtime) + ".jpg")), true);
      } finally {
        rmSync(system, { recursive: true, force: true });
      }
    });
  });

  it("serves a track only under Music and with its key, with Range requests", async () => {
    await withHome(async (home) => {
      const bytes = Buffer.from("0123456789abcdef");
      const track = file(home, "Fields/01-first.flac", bytes);
      const table = new Map([[track, discoverer({ title: "First", album: "Fields" })]]);
      const music = new Music(home, { run: runFor(table) });
      const [album] = await music.library();
      assert.ok(album !== undefined);
      const id = album.tracks[0]?.id ?? "";
      const web = mkdtempSync(join(tmpdir(), "os-music-web-"));
      const server = await new Promise<LoopbackServer>((resolve) => {
        createLoopbackServer(web, web, 0, resolve, undefined, music);
      });
      const get = (path: string, headers: Record<string, string>): Promise<{ status: number; body: string; headers: Record<string, string> }> =>
        new Promise((resolve, reject) => {
          const req = request({ host: "127.0.0.1", port: server.port, path, headers }, (res) => {
            const chunks: Uint8Array[] = [];
            res.on("data", (chunk: Uint8Array) => chunks.push(chunk));
            res.on("end", () =>
              resolve({
                status: res.statusCode ?? 0,
                body: Buffer.concat(chunks).toString("utf8"),
                headers: Object.fromEntries(Object.entries(res.headers).map(([key, value]) => [key, String(value)])),
              }),
            );
          });
          req.on("error", reject);
          req.end();
        });
      const host = "127.0.0.1:" + String(server.port);
      try {
        const path = "/music/" + encodeURIComponent(id) + "?k=" + music.token;
        const full = await get(path, { host });
        assert.equal(full.status, 200);
        assert.equal(full.body, bytes.toString("utf8"));
        assert.equal(full.headers["accept-ranges"], "bytes");
        assert.equal(full.headers["content-type"], "audio/flac");

        const part = await get(path, { host, range: "bytes=2-5" });
        assert.equal(part.status, 206);
        assert.equal(part.body, "2345");
        assert.equal(part.headers["content-range"], "bytes 2-5/16");
        assert.equal(part.headers["content-length"], "4");

        const suffix = await get(path, { host, range: "bytes=-4" });
        assert.equal(suffix.status, 206);
        assert.equal(suffix.body, "cdef");

        assert.equal((await get(path, { host, range: "bytes=99-" })).status, 416);
        assert.equal((await get("/music/" + encodeURIComponent(id) + "?k=wrong", { host })).status, 404);
        assert.equal((await get("/music/nothing?k=" + music.token, { host })).status, 404);
        assert.equal((await get("/music/..%2Foutside.flac?k=" + music.token, { host })).status, 404);
      } finally {
        server.close();
        rmSync(web, { recursive: true, force: true });
      }
      const url = await music.url(id, "http://127.0.0.1:1234");
      assert.match(url, /^http:\/\/127\.0\.0\.1:1234\/music\/[0-9a-f]+\?k=/);
      assert.equal(await music.url("missing", "http://127.0.0.1:1234"), "");
    });
  });

  it("exposes the music service", async () => {
    await withHome(async (home) => {
      const service = musicService(new Music(home, { run: runFor(new Map()) }));
      assert.equal(service.name, "music");
      assert.deepEqual(
        service.methods.map((entry) => entry.name),
        ["musicCovers", "musicTrack"],
      );
      const covers = await service.methods[0]?.invoke(new Args([[]]));
      assert.deepEqual(covers, []);
    });
  });
});
