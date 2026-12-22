/**
 * @file The shell's IWA origin is the person's site data: which recorded or installed origin is
 * reused at startup, and what a failed startup does to it.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { canonicalShellOrigin, chooseShellOrigin, readShellOrigin, writeShellOrigin } from "../engine/chromium/shell-origin.ts";
import { useSystemFrame } from "../engine/chromium/profile.ts";
import { ChromiumEngine } from "../engine/chromium/engine.ts";

const A = "isolated-app://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/";
const B = "isolated-app://bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/";
const C = "isolated-app://cccccccccccccccccccccccccccccccccccccccccccccccccccc/";

const tempDir = (): string => mkdtempSync(join(tmpdir(), "carlos-shell-origin-"));

/** Preferences shaped like Chromium's: content settings carry each app's install and use times. */
const prefsWithTimes = (times: Array<[string, string]>): Record<string, unknown> => {
  const siteEngagement: Record<string, unknown> = {};
  for (const [origin, time] of times) {
    siteEngagement[origin + ",*"] = {
      last_modified: time,
      setting: { lastEngagementTime: 0, lastShortcutLaunchTime: Number(time), pointsAddedToday: 0, rawScore: 0 },
    };
  }
  return { profile: { content_settings: { exceptions: { site_engagement: siteEngagement } } } };
};

const writeProfile = (userDataDir: string, prefs: unknown): void => {
  mkdirSync(join(userDataDir, "Default"), { recursive: true });
  writeFileSync(join(userDataDir, "Default", "Preferences"), JSON.stringify(prefs));
};

class FakeEngine extends ChromiumEngine {
  launched: string[] = [];
  stopped = 0;
  settle: (attempt: number, reuse: string) => Promise<string>;

  constructor(settle: (attempt: number, reuse: string) => Promise<string>) {
    super();
    this.settle = settle;
  }

  override async launchIwa(_installUrl: string, reuse: string): Promise<void> {
    this.launched.push(reuse);
    const origin = await this.settle(this.launched.length, reuse);
    this.origin = origin.replace(/\/$/, "");
  }

  override async waitReady(_ms: number): Promise<void> {
    return;
  }

  override async stopChromium(): Promise<void> {
    this.stopped += 1;
  }
}

const startEngine = (engine: FakeEngine, userDataDir: string, stateDir: string): Promise<unknown> =>
  engine.start({
    installUrl: "http://127.0.0.1:8471/",
    userDataDir,
    stateDir,
    downloadsDir: join(userDataDir, "downloads"),
    launcher: "/bin/false",
    chromium: "/bin/false",
  });

describe("choosing the shell origin", () => {
  it("normalises and records the origin in the state folder", () => {
    const dir = tempDir();
    try {
      assert.equal(canonicalShellOrigin("isolated-app://abc/"), "isolated-app://abc/");
      assert.equal(canonicalShellOrigin(" isolated-app://abc "), "isolated-app://abc/");
      assert.equal(canonicalShellOrigin("https://example.com/"), "");
      writeShellOrigin(dir, "isolated-app://abc");
      assert.equal(readShellOrigin(dir), "isolated-app://abc/");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("reuses the recorded origin while the profile holds it, whatever else is there", () => {
    assert.equal(chooseShellOrigin(B, [A, B]), B);
  });

  it("falls back to the first origin when the record is stale or absent", () => {
    assert.equal(chooseShellOrigin(C, [A]), A);
    assert.equal(chooseShellOrigin("", [B, A]), B);
  });

  it("installs fresh when the record is stale and the profile holds none", () => {
    assert.equal(chooseShellOrigin(B, []), "");
  });
});

describe("starting the shell with an origin", () => {
  it("retries a failed attempt with the same origin instead of forgetting it", async () => {
    const root = tempDir();
    const userDataDir = join(root, "profile");
    try {
      writeProfile(userDataDir, prefsWithTimes([[A, "100"]]));
      const state = join(root, "state");
      writeShellOrigin(state, A);
      const app = new FakeEngine(async (attempt) => {
        if (attempt < 3) throw new Error("slow start");
        return A;
      });
      await startEngine(app, userDataDir, state);
      assert.deepEqual(app.launched, [A, A, A]);
      assert.equal(app.stopped, 2);
      assert.equal(readShellOrigin(state), A);
      assert.match(readFileSync(join(userDataDir, "Default", "Preferences"), "utf8"), /isolated-app:\/\/aaaaaaaa/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("installs fresh only after every reuse attempt failed, keeping the old origin", async () => {
    const root = tempDir();
    const userDataDir = join(root, "profile");
    const state = join(root, "state");
    try {
      writeProfile(userDataDir, prefsWithTimes([[A, "100"]]));
      writeShellOrigin(state, A);
      const app = new FakeEngine(async (_attempt, reuse) => {
        if (reuse === A) throw new Error("slow start");
        if (app.launched.filter((entry) => entry === "").length === 1) {
          writeFileSync(join(userDataDir, "Default", "Preferences"), JSON.stringify(prefsWithTimes([[A, "100"], [B, "200"]])));
          throw new Error("incomplete fresh install");
        }
        writeFileSync(join(userDataDir, "Default", "Preferences"), JSON.stringify(prefsWithTimes([[A, "100"], [C, "300"]])));
        return C;
      });
      await startEngine(app, userDataDir, state);
      assert.deepEqual(app.launched, [A, A, A, "", ""]);
      const prefs = readFileSync(join(userDataDir, "Default", "Preferences"), "utf8");
      assert.match(prefs, /isolated-app:\/\/aaaaaaaa/, "the old origin stays in Preferences");
      assert.doesNotMatch(prefs, /isolated-app:\/\/bbbbbbbb/, "the failed fresh install is forgotten");
      assert.match(prefs, /isolated-app:\/\/cccccccc/, "the new origin is in Preferences");
      assert.equal(readShellOrigin(state), C, "the new origin is recorded once it works");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("the session restore preference", () => {
  it("is written with the system frame preference and preserves other profile settings", () => {
    const dir = tempDir();
    try {
      mkdirSync(join(dir, "Default"));
      writeFileSync(join(dir, "Default", "Preferences"), JSON.stringify({ browser: { window_placement: { x: 1 } }, session: { other: true } }));
      useSystemFrame(dir);
      const prefs = JSON.parse(readFileSync(join(dir, "Default", "Preferences"), "utf8"));
      assert.equal(prefs.session.restore_on_startup, 1);
      assert.equal(prefs.session.other, true);
      assert.equal(prefs.browser.custom_chrome_frame, false);
      useSystemFrame(dir);
      const again = JSON.parse(readFileSync(join(dir, "Default", "Preferences"), "utf8"));
      assert.equal(again.session.restore_on_startup, 1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
