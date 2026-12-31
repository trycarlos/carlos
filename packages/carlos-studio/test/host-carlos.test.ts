// node-only
import { done, eq, ok } from "@lightstart/test/assert.ts";
import { base64Of, bytesOf, carlosFiles, granted, servedLevel } from "../host/carlos.js";

/** @param {Uint8Array} bytes @returns {string} */
const encode = (bytes) => base64Of(bytes);

/** @param {Record<string, Uint8Array>} files @param {{ served?: number, grants?: string[] }} [options] */
const fakeCarlos = (files, { served = 6, grants = ["files:documents"] } = {}) => /** @type {any} */ ({
  can: (name) => grants.includes(name),
  ready: Promise.resolve({ served }),
  async request(method, args = []) {
    if (method === "files.read") {
      const [options] = /** @type {[{ path: string, as?: string, range?: { offset: number, length: number } }]} */ (args);
      const bytes = files[options.path];
      if (bytes === undefined) throw new Error("missing");
      if (options.as === "bytes" && options.range !== undefined) {
        ranges.push(options.range.offset);
        return { data: encode(bytes.subarray(options.range.offset, options.range.offset + options.range.length)), size: bytes.length };
      }
      if (options.as === "bytes") return { data: encode(bytes) };
      return { text: new TextDecoder().decode(bytes) };
    }
    if (method === "files.write") {
      const [options] = /** @type {[{ path: string, text?: string, data?: string, part?: { id: string, index: number, last: boolean } }]} */ (args);
      const bytes = options.data !== undefined ? bytesOf(options.data) : new TextEncoder().encode(options.text ?? "");
      if (options.part === undefined) files[options.path] = bytes;
      else {
        writes.push(`${options.part.index}:${options.part.last}`);
        const before = options.part.index === 0 ? new Uint8Array(0) : (uploads[options.part.id] ?? new Uint8Array(0));
        const joined = new Uint8Array(before.length + bytes.length);
        joined.set(before);
        joined.set(bytes, before.length);
        uploads[options.part.id] = joined;
        if (options.part.last) files[options.path] = joined;
      }
      return {};
    }
    if (method === "files.remove") {
      delete files[/** @type {string} */ (args[0])];
      return {};
    }
    if (method === "files.list") {
      const dir = /** @type {string} */ (args[0]);
      const prefix = `${dir.replace(/\/+$/, "")}/`;
      /** @type {Map<string, boolean>} */
      const entries = new Map();
      for (const path of Object.keys(files)) {
        if (!path.startsWith(prefix)) continue;
        const rest = path.slice(prefix.length);
        const slash = rest.indexOf("/");
        entries.set(slash < 0 ? rest : rest.slice(0, slash), slash >= 0);
      }
      if (entries.size === 0) throw new Error("no such folder");
      return { entries: [...entries].map(([name, folder]) => ({ name, kind: folder ? "folder" : "file", size: 0, modified: 0 })) };
    }
    if (method === "files.stat") {
      const [options] = /** @type {[{ path: string }]} */ (args);
      return files[options.path] === undefined ? null : { size: files[options.path].length };
    }
    throw new Error(`unexpected ${method}`);
  },
});

/** @type {Record<string, Uint8Array>} */
const uploads = {};
/** @type {string[]} */
const writes = [];
/** @type {number[]} */
const ranges = [];

const main = async () => {
  const files = /** @type {Record<string, Uint8Array>} */ ({
    "Documents/Posts/posts/one.md": new TextEncoder().encode("---\ntype: social-post\n---\n\nA post."),
    "Documents/Posts/posts/two.md": new TextEncoder().encode("---\ntype: social-post\n---\n\nAnother."),
    "Documents/Posts/posts/sub/three.md": new TextEncoder().encode("nested"),
    "Documents/Posts/media/pic.png": new Uint8Array([137, 80, 78, 71]),
  });
  const carlos = fakeCarlos(files);
  const backend = carlosFiles(carlos);

  eq("servedLevel reads the API level", await servedLevel(carlos), 6);
  ok("granted reads a permission", granted(carlos, "files:documents"));
  ok("granted refuses another", !granted(carlos, "files:videos"));

  eq("read returns text", await backend.read("Documents/Posts/posts/one.md"), "---\ntype: social-post\n---\n\nA post.");
  eq("read misses answer null", await backend.read("Documents/Posts/posts/none.md"), null);

  const blob = await backend.readBlob("Documents/Posts/media/pic.png");
  ok("readBlob returns bytes", blob !== null);
  eq("readBlob keeps the bytes", JSON.stringify([...new Uint8Array(await /** @type {Blob} */ (blob).arrayBuffer())]), JSON.stringify([137, 80, 78, 71]));
  eq("readBlob names the mime", /** @type {Blob} */ (blob).type, "image/png");
  eq("readBlob misses answer null", await backend.readBlob("Documents/Posts/media/none.png"), null);

  await backend.write("Documents/Posts/accounts/maya.md", "account text");
  eq("write stores text", new TextDecoder().decode(files["Documents/Posts/accounts/maya.md"]), "account text");

  await backend.write("Documents/Posts/media/new.png", new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" }));
  eq("write stores a Blob as base64", encode(files["Documents/Posts/media/new.png"]), encode(new Uint8Array([1, 2, 3])));

  const big = new Uint8Array(8 * 1024 * 1024 * 2 + 5).map((_, at) => at % 251);
  await backend.write("Documents/Posts/media/render.mp4", new Blob([big]));
  eq("a Blob over 8 MiB goes in parts, the last marked", writes.join(","), "0:false,1:false,2:true");
  eq("and arrives whole", files["Documents/Posts/media/render.mp4"]?.length, big.length);
  eq("in order", files["Documents/Posts/media/render.mp4"]?.[8 * 1024 * 1024 + 7], big[8 * 1024 * 1024 + 7]);
  const back = await backend.readBlob("Documents/Posts/media/render.mp4");
  eq("a file over 8 MiB is read back in ranges", ranges.join(","), [0, 8 * 1024 * 1024, 16 * 1024 * 1024].join(","));
  const again = new Uint8Array(await /** @type {Blob} */ (back).arrayBuffer());
  eq("whole and in order", `${again.length}:${again[16 * 1024 * 1024 + 2]}`, `${big.length}:${big[16 * 1024 * 1024 + 2]}`);

  const listing = await backend.list("Documents/Posts/posts");
  eq("list maps the entries", listing.map((entry) => `${entry.name}:${entry.kind}`).join(","), "one.md:file,two.md:file,sub:dir");
  eq("list builds the paths", listing[0].path, "Documents/Posts/posts/one.md");
  eq("a missing folder lists as empty", JSON.stringify(await backend.list("Documents/Posts/missing")), "[]");
  const refusing = {
    ...carlos,
    request: (method, args, options) => {
      if (method === "files.list") return Promise.reject(new Error("permission denied"));
      return carlos.request(method, args, options);
    },
  };
  const refused = await carlosFiles(refusing)
    .list("Documents/Posts/posts")
    .then(() => "", (error) => (error instanceof Error ? error.message : String(error)));
  eq("another list error still throws", refused, "permission denied");

  eq("exists asks files.stat", await backend.exists("Documents/Posts/posts/one.md"), true);
  eq("exists answers false for a miss", await backend.exists("Documents/Posts/posts/none.md"), false);

  await backend.delete("Documents/Posts/posts/one.md");
  eq("delete removes the file", files["Documents/Posts/posts/one.md"], undefined);

  done();
};

await main();
