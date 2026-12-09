import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Files, MAX_GAME_SAVE, filesService } from "../src/files.ts";
import { Args } from "../host/service.ts";

const withHome = (run: (home: string, files: Files) => void): void => {
  const home = mkdtempSync(join(tmpdir(), "os-files-"));
  try {
    run(home, new Files(home));
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
};

/** A home and a state folder beside it, so a game's signing key never lands in the home. */
const withGame = (run: (home: string, state: string, files: Files) => void): void => {
  const root = mkdtempSync(join(tmpdir(), "os-games-"));
  const home = join(root, "home");
  const state = join(root, "state");
  mkdirSync(home);
  try {
    run(home, state, new Files(home, state));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

describe("files", () => {
  it("lists folders first, then files, each by name without hidden entries", () => {
    withHome((home, files) => {
      mkdirSync(join(home, "zebra"));
      mkdirSync(join(home, "Alpha"));
      mkdirSync(join(home, ".hidden-folder"));
      writeFileSync(join(home, "apple.txt"), "apple");
      writeFileSync(join(home, "Banana.md"), "# banana");
      writeFileSync(join(home, "Cherry.PNG"), "png");
      writeFileSync(join(home, ".secret"), "secret");

      const listing = files.listDir("");
      assert.equal(listing.path, "");
      assert.deepEqual(
        listing.entries.map((entry) => entry.name),
        ["Alpha", "zebra", "apple.txt", "Banana.md", "Cherry.PNG"],
      );
      const alpha = listing.entries[0];
      assert.equal(alpha?.kind, "folder");
      assert.equal(alpha?.size, 0);
      assert.equal(alpha?.type, "Folder");
      assert.equal(listing.entries[2]?.type, "Text");
      assert.equal(listing.entries[3]?.type, "Markdown");
      assert.equal(listing.entries[4]?.type, "PNG image");
      for (const entry of listing.entries) assert.ok(entry.modified > 0);
    });
  });

  it("names types by extension", () => {
    withHome((home, files) => {
      const types: Record<string, string> = {
        "a.png": "PNG image",
        "a.jpg": "JPEG image",
        "a.jpeg": "JPEG image",
        "a.gif": "GIF image",
        "a.webp": "WebP image",
        "a.svg": "SVG image",
        "a.pdf": "PDF document",
        "a.zip": "ZIP archive",
        "a.tar": "Tar archive",
        "a.tgz": "Tar archive",
        "a.gz": "Archive",
        "a.xz": "Archive",
        "a.zst": "Archive",
        "a.iso": "Disk image",
        "a.img": "Disk image",
        "a.qcow2": "Disk image",
        "a.raw": "Disk image",
        "a.mp3": "MP3 audio",
        "a.flac": "FLAC audio",
        "a.ogg": "Ogg audio",
        "a.opus": "Opus audio",
        "a.wav": "WAV audio",
        "a.m4a": "M4A audio",
        "a.mp4": "MP4 video",
        "a.webm": "WebM video",
        "a.mkv": "MKV video",
        "a.txt": "Text",
        "a.md": "Markdown",
        "a.json": "JSON",
        "a.html": "HTML document",
        "a.bin": "File",
        "noext": "File",
      };
      for (const name of Object.keys(types)) writeFileSync(join(home, name), "x");
      const byName = new Map(files.listDir("").entries.map((entry) => [entry.name, entry.type]));
      for (const [name, type] of Object.entries(types)) assert.equal(byName.get(name), type, name);
    });
  });

  it("makes folders, renames and removes, answering the affected folder", () => {
    withHome((home, files) => {
      const made = files.makeDir("Photos");
      assert.equal(made.path, "");
      assert.ok(made.entries.some((entry) => entry.name === "Photos" && entry.kind === "folder"));

      const nested = files.makeDir("Photos/2026");
      assert.equal(nested.path, "Photos");
      assert.deepEqual(nested.entries.map((entry) => entry.name), ["2026"]);

      writeFileSync(join(home, "Photos", "2026", "a.txt"), "hi");
      const renamed = files.rename("Photos/2026/a.txt", "b.txt");
      assert.equal(renamed.path, "Photos/2026");
      assert.deepEqual(renamed.entries.map((entry) => entry.name), ["b.txt"]);
      assert.equal(renamed.entries[0]?.size, 2);

      const removed = files.remove("Photos/2026/b.txt");
      assert.equal(removed.path, "Photos/2026");
      assert.deepEqual(removed.entries, []);

      const gone = files.remove("Photos");
      assert.equal(gone.path, "");
      assert.ok(!gone.entries.some((entry) => entry.name === "Photos"));
    });
  });

  it("removes folders with everything inside", () => {
    withHome((home, files) => {
      mkdirSync(join(home, "Old", "deep"), { recursive: true });
      writeFileSync(join(home, "Old", "deep", "a.txt"), "x");
      const listing = files.remove("Old");
      assert.deepEqual(listing.entries, []);
    });
  });

  it("moves files and folders into a folder, answering that folder", () => {
    withHome((home, files) => {
      mkdirSync(join(home, "Src", "Photos", "2026"), { recursive: true });
      mkdirSync(join(home, "Dest"));
      writeFileSync(join(home, "Src", "a.txt"), "a");
      writeFileSync(join(home, "Src", "Photos", "2026", "b.txt"), "b");

      const movedFile = files.move(["Src/a.txt"], "Dest");
      assert.equal(movedFile.path, "Dest");
      assert.deepEqual(movedFile.entries.map((entry) => entry.name), ["a.txt"]);
      assert.ok(!existsSync(join(home, "Src", "a.txt")));

      const movedFolder = files.move(["Src/Photos"], "Dest");
      assert.deepEqual(movedFolder.entries.map((entry) => entry.name), ["Photos", "a.txt"]);
      assert.equal(movedFolder.entries[0]?.kind, "folder");
      assert.ok(existsSync(join(home, "Dest", "Photos", "2026", "b.txt")));
    });
  });

  it("copies files and folders, leaving the source in place", () => {
    withHome((home, files) => {
      mkdirSync(join(home, "Src", "Photos"), { recursive: true });
      mkdirSync(join(home, "Dest"));
      writeFileSync(join(home, "Src", "a.txt"), "a");
      writeFileSync(join(home, "Src", "Photos", "b.txt"), "b");

      const copiedFile = files.copy(["Src/a.txt"], "Dest");
      assert.equal(copiedFile.path, "Dest");
      assert.deepEqual(copiedFile.entries.map((entry) => entry.name), ["a.txt"]);
      assert.ok(existsSync(join(home, "Src", "a.txt")));

      const copiedFolder = files.copy(["Src/Photos"], "Dest");
      assert.deepEqual(copiedFolder.entries.map((entry) => entry.name), ["Photos", "a.txt"]);
      assert.ok(existsSync(join(home, "Src", "Photos", "b.txt")));
      assert.ok(existsSync(join(home, "Dest", "Photos", "b.txt")));
    });
  });

  it("gives an item whose name is taken the next free name", () => {
    withHome((home, files) => {
      mkdirSync(join(home, "Src"));
      mkdirSync(join(home, "Dest"));
      writeFileSync(join(home, "Src", "report.pdf"), "new");
      writeFileSync(join(home, "Dest", "report.pdf"), "old");
      writeFileSync(join(home, "Dest", "report (2).pdf"), "older");
      mkdirSync(join(home, "Src", "Photos"));
      mkdirSync(join(home, "Dest", "Photos"));

      const listing = files.copy(["Src/report.pdf"], "Dest");
      assert.deepEqual(listing.entries.map((entry) => entry.name), ["Photos", "report (2).pdf", "report (3).pdf", "report.pdf"]);

      const folders = files.move(["Src/Photos"], "Dest");
      assert.ok(folders.entries.some((entry) => entry.name === "Photos (2)" && entry.kind === "folder"));
      assert.ok(!existsSync(join(home, "Src", "Photos")));
    });
  });

  it("leaves an item moved into the folder it is already in", () => {
    withHome((home, files) => {
      mkdirSync(join(home, "Photos"));
      writeFileSync(join(home, "Photos", "a.txt"), "a");
      writeFileSync(join(home, "note.txt"), "n");

      const homeListing = files.move(["note.txt"], "");
      assert.deepEqual(homeListing.entries.map((entry) => entry.name), ["Photos", "note.txt"]);
      const folderListing = files.move(["Photos/a.txt"], "Photos");
      assert.deepEqual(folderListing.entries.map((entry) => entry.name), ["a.txt"]);
    });
  });

  it("refuses to move or copy a folder into itself or its own subfolder", () => {
    withHome((home, files) => {
      mkdirSync(join(home, "A", "B"), { recursive: true });
      assert.throws(() => files.move(["A"], "A"), /cannot move a folder into itself/);
      assert.throws(() => files.move(["A"], "A/B"), /cannot move a folder into itself/);
      assert.throws(() => files.copy(["A"], "A"), /cannot move a folder into itself/);
      assert.throws(() => files.copy(["A"], "A/B"), /cannot move a folder into itself/);
      assert.ok(existsSync(join(home, "A", "B")));
    });
  });

  it("refuses move and copy paths outside the home", () => {
    const outside = mkdtempSync(join(tmpdir(), "os-files-outside-"));
    try {
      writeFileSync(join(outside, "secret.txt"), "secret");
      withHome((home, files) => {
        mkdirSync(join(home, "Dest"));
        symlinkSync(outside, join(home, "escape"), "dir");
        assert.throws(() => files.move(["escape"], "Dest"), /outside the home/);
        assert.throws(() => files.copy(["escape"], "Dest"), /outside the home/);
        assert.throws(() => files.move([""], "Dest"), /invalid path/);
        assert.throws(() => files.copy(["missing.txt"], "Dest"), /no such file or folder/);
        assert.throws(() => files.move(["missing.txt"], "Dest"), /no such file or folder/);
        assert.throws(() => files.move(["a"], "missing"), /no such folder/);
      });
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  it("refuses unsafe paths and names", () => {
    withHome((home, files) => {
      writeFileSync(join(home, "a.txt"), "a");
      writeFileSync(join(home, "b.txt"), "b");
      assert.throws(() => files.listDir("/etc"), /absolute|outside the home/);
      assert.throws(() => files.listDir("../x"), /invalid path/);
      assert.throws(() => files.listDir("a\u0000b"), /invalid path/);
      assert.throws(() => files.rename("a.txt", "x/y"), /invalid name/);
      assert.throws(() => files.rename("a.txt", ".."), /invalid name/);
      assert.throws(() => files.rename("a.txt", "b.txt"), /already exists/);
      assert.throws(() => files.remove(""), /cannot remove the home folder/);
      assert.throws(() => files.listDir("a.txt"), /no such folder/);
      assert.throws(() => files.remove("missing.txt"), /no such file or folder/);
    });
  });

  it("refuses a symlink whose real location is outside the home", () => {
    const outside = mkdtempSync(join(tmpdir(), "os-files-outside-"));
    try {
      writeFileSync(join(outside, "secret.txt"), "secret");
      withHome((home, files) => {
        symlinkSync(outside, join(home, "escape"), "dir");
        assert.throws(() => files.listDir("escape"), /outside the home/);
        assert.throws(() => files.listDir("escape/secret.txt"), /outside the home/);
        assert.throws(() => files.makeDir("escape/new"), /outside the home/);
        assert.throws(() => files.remove("escape"), /outside the home/);
      });
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  it("places lists only the folders that exist", () => {
    withHome((home, files) => {
      mkdirSync(join(home, "Downloads"));
      mkdirSync(join(home, "Documents"));
      mkdirSync(join(home, "Pictures"));
      writeFileSync(join(home, "Music"), "not a folder");
      const places = files.places();
      assert.deepEqual(places, [
        { id: "home", name: "Home", path: "" },
        { id: "downloads", name: "Downloads", path: "Downloads" },
        { id: "documents", name: "Documents", path: "Documents" },
        { id: "pictures", name: "Pictures", path: "Pictures" },
      ]);
    });
  });

  it("reports the storage of the home filesystem", () => {
    withHome((_home, files) => {
      const storage = files.storage();
      assert.ok(storage.total > 0);
      assert.ok(storage.free > 0);
      assert.ok(storage.free <= storage.total);
    });
  });

  it("keeps a signed game save at Games/<id>/save.json, written atomically", () => {
    withGame((home, _state, files) => {
      assert.equal(files.loadGame("solitaire"), null);
      assert.equal(files.saveGame("solitaire", '{"deal":1}'), true);
      assert.deepEqual(files.loadGame("solitaire"), { data: { deal: 1 }, intact: true });
      const dir = join(home, "Games", "solitaire");
      assert.deepEqual(readdirSync(dir), ["save.json"]);
      const stored = JSON.parse(readFileSync(join(dir, "save.json"), "utf8")) as Record<string, unknown>;
      assert.equal(stored["v"], 1);
      assert.equal(typeof stored["mac"], "string");
      assert.equal(files.saveGame("solitaire", '{"deal":2}'), true);
      assert.deepEqual(files.loadGame("solitaire"), { data: { deal: 2 }, intact: true });
      assert.deepEqual(readdirSync(dir), ["save.json"]);
    });
  });

  it("keeps a signed game progress at Games/<id>/progress.json", () => {
    withGame((home, _state, files) => {
      assert.equal(files.loadProgress("solitaire"), null);
      assert.equal(files.saveProgress("solitaire", '{"done":1,"total":2}'), true);
      assert.deepEqual(files.loadProgress("solitaire"), { data: { done: 1, total: 2 }, intact: true });
      assert.ok(existsSync(join(home, "Games", "solitaire", "progress.json")));
    });
  });

  it("answers an edited save as not intact, never refusing it", () => {
    withGame((home, _state, files) => {
      const read = (): Record<string, unknown> => JSON.parse(readFileSync(join(home, "Games", "solitaire", "save.json"), "utf8")) as Record<string, unknown>;
      const write = (record: Record<string, unknown>): void => writeFileSync(join(home, "Games", "solitaire", "save.json"), JSON.stringify(record), "utf8");

      assert.equal(files.saveGame("solitaire", '{"deal":1}'), true);
      const data = read();
      write({ ...data, data: { deal: 9 } });
      assert.deepEqual(files.loadGame("solitaire"), { data: { deal: 9 }, intact: false });

      const mac = read();
      write({ ...mac, mac: "0".repeat(64) });
      assert.deepEqual(files.loadGame("solitaire"), { data: { deal: 9 }, intact: false });

      writeFileSync(join(home, "Games", "solitaire", "save.json"), '{"deal":4}', "utf8");
      assert.deepEqual(files.loadGame("solitaire"), { data: { deal: 4 }, intact: false });
    });
  });

  it("does not verify a save written for another app id", () => {
    withGame((home, _state, files) => {
      assert.equal(files.saveGame("solitaire", '{"deal":1}'), true);
      mkdirSync(join(home, "Games", "poker"), { recursive: true });
      writeFileSync(join(home, "Games", "poker", "save.json"), readFileSync(join(home, "Games", "solitaire", "save.json")));
      assert.deepEqual(files.loadGame("poker"), { data: { deal: 1 }, intact: false });
      assert.deepEqual(files.loadGame("solitaire"), { data: { deal: 1 }, intact: true });
    });
  });

  it("keeps the signing key at mode 0600 outside the home and reuses it", () => {
    withGame((home, state, files) => {
      assert.equal(files.saveGame("solitaire", '{"deal":1}'), true);
      const keyFile = join(state, "game.key");
      assert.ok(existsSync(keyFile));
      assert.equal(statSync(keyFile).mode & 0o777, 0o600);
      const key = readFileSync(keyFile);
      assert.equal(key.length, 32);
      assert.equal(existsSync(join(home, "game.key")), false);

      const again = new Files(home, state);
      assert.deepEqual(again.loadGame("solitaire"), { data: { deal: 1 }, intact: true });
      assert.deepEqual(readFileSync(keyFile), key);
    });
  });

  it("refuses a save over the limit and a game id that would leave the home", () => {
    withGame((home, state, files) => {
      assert.throws(() => files.saveGame("solitaire", "x".repeat(MAX_GAME_SAVE + 1)), /longer than/);
      assert.throws(() => files.saveProgress("solitaire", "x".repeat(MAX_GAME_SAVE + 1)), /longer than/);
      assert.throws(() => files.saveGame("../evil", "{}"), /invalid game/);
      assert.throws(() => files.loadGame("Bad Id"), /invalid game/);
      const outside = mkdtempSync(join(tmpdir(), "os-games-outside-"));
      try {
        symlinkSync(outside, join(home, "Games"), "dir");
        assert.throws(() => files.saveGame("solitaire", "{}"), /outside the home/);
      } finally {
        rmSync(outside, { recursive: true, force: true });
      }
      assert.equal(existsSync(join(state, "game.key")), false, "a refused save never makes a key");
    });
  });

  it("exposes the files service", async () => {
    const home = mkdtempSync(join(tmpdir(), "os-files-service-"));
    try {
      writeFileSync(join(home, "a.txt"), "a");
      const service = filesService(new Files(home));
      assert.equal(service.name, "files");
      assert.deepEqual(
        service.methods.map((entry) => entry.name),
        ["places", "listDir", "makeDir", "rename", "remove", "move", "copy", "storage", "saveGame", "loadGame", "saveProgress", "loadProgress"],
      );
      const listing = (await service.methods[1]?.invoke(new Args([""]))) as { entries: { name: string }[] };
      assert.ok(listing.entries.some((entry) => entry.name === "a.txt"));
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });
});
