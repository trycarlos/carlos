import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BLOCKLIST_PIECE, readBlocklistPiece } from "../src/app.ts";

/** Every piece of the list at `path`, asked the way the page asks (controllers/browser.js). */
const allPieces = (path: string): string[] => {
  const utf8 = new TextEncoder();
  const pieces: string[] = [];
  let from = 0;
  for (;;) {
    const piece = readBlocklistPiece(path, from);
    if (piece.length === 0) return pieces;
    pieces.push(piece);
    from += utf8.encode(piece).length;
  }
};

describe("readBlocklistPiece", () => {
  it("hands the list over in pieces that end at a line's end and join back into the file", () => {
    const root = mkdtempSync(join(tmpdir(), "carlos-blocklist-"));
    try {
      const path = join(root, "hosts");
      const lines: string[] = ["# a list"];
      let length = 0;
      for (let i = 0; length < BLOCKLIST_PIECE * 2.5; i += 1) {
        const line = "0.0.0.0 host" + String(i) + (i % 1000 === 7 ? ".exämple" : ".example");
        lines.push(line);
        length += line.length + 1;
      }
      const text = lines.join("\n") + "\n";
      writeFileSync(path, text);
      const pieces = allPieces(path);
      assert.equal(pieces.length, 3);
      assert.equal(pieces.join(""), text);
      for (const piece of pieces) assert.equal(piece.endsWith("\n"), true);
      assert.equal(readBlocklistPiece(join(root, "missing"), 0), "");
      assert.equal(readBlocklistPiece("", 0), "");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
