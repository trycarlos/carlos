import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import type { Cdp } from "../engine/chromium/cdp.ts";
import { ChromiumFrames } from "../engine/chromium/frames.ts";
import { ChromiumApp } from "../src/app.ts";

const pdfText = "%PDF-1.4\nfake\n";

/** A DevTools connection whose sessions carry shell markers and answer printToPDF. */
class FakeCdp {
  tags = new Map<string, string | null>();
  sent: { method: string; params: Record<string, unknown> | undefined; sessionId: string | undefined }[] = [];

  on(): void {}

  send(method: string, params?: Record<string, unknown>, sessionId?: string): Promise<Record<string, unknown>> {
    this.sent.push({ method, params, sessionId });
    if (method === "Runtime.evaluate") return Promise.resolve({ result: { value: this.tags.get(sessionId ?? "") ?? null } });
    if (method === "Page.printToPDF") return Promise.resolve({ data: Buffer.from(pdfText).toString("base64") });
    return Promise.resolve({});
  }

  calls(method: string): { params: Record<string, unknown> | undefined; sessionId: string | undefined }[] {
    return this.sent.filter((entry) => entry.method === method);
  }
}

const withApp = async (run: (app: ChromiumApp, cdp: FakeCdp, home: string) => Promise<void>): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "carlos-print-"));
  try {
    const home = join(root, "home");
    const app = new ChromiumApp({
      web: join(root, "web"),
      light: join(root, "light"),
      launcher: "/bin/false",
      chromium: "/bin/false",
      userDataDir: join(root, "profile"),
      home,
      flags: [],
      iwa: false,
    });
    const cdp = new FakeCdp();
    app.cdp = cdp as unknown as Cdp;
    app.frames = new ChromiumFrames(cdp as unknown as Cdp, app.downloadsDir);
    for (const id of ["s1", "s2"]) app.frames.addSession(id);
    await run(app, cdp, home);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

describe("printPage", () => {
  it("finds the session with the tag, prints to Documents and answers the path", async () => {
    await withApp(async (app, cdp, home) => {
      cdp.tags.set("s1", "other-tag");
      cdp.tags.set("s2", "tab-two");
      const path = await app.printPage("tab-two", "The trams of Santa Teresa");
      assert.equal(path, join(home, "Documents", "The trams of Santa Teresa.pdf"));
      assert.equal(readFileSync(path, "utf8"), pdfText);
      const printed = cdp.calls("Page.printToPDF");
      assert.equal(printed.length, 1);
      assert.equal(printed[0]?.sessionId, "s2");
      assert.deepEqual(printed[0]?.params, { printBackground: true, preferCSSPageSize: true });
    });
  });

  it("adds a suffix when the file name is taken", async () => {
    await withApp(async (app, cdp, home) => {
      cdp.tags.set("s1", "tab-one");
      const first = await app.printPage("tab-one", "A page");
      const second = await app.printPage("tab-one", "A page");
      const third = await app.printPage("tab-one", "A page");
      assert.equal(first, join(home, "Documents", "A page.pdf"));
      assert.equal(second, join(home, "Documents", "A page (2).pdf"));
      assert.equal(third, join(home, "Documents", "A page (3).pdf"));
    });
  });

  it("errors when no frame has the tag", async () => {
    await withApp(async (app, cdp) => {
      cdp.tags.set("s1", "tab-one");
      await assert.rejects(() => app.printPage("missing-tag", "A page"), /no frame has that tag/);
    });
  });
});
