import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  ALWAYS_ALLOWED,
  FITNESS_KINDS,
  PERMISSIONS,
  LOCATION_OFF_REASON,
  PRIVILEGED,
  SYSTEM_FEATURES,
  askedUses,
  decide,
  installGrants,
  isPermission,
  journalLine,
  keptAfter,
  labelOf,
  permissionOf,
  scopeOf,
  scopedAfter,
} from "../src/lib/permissions.js";

/** @typedef {import("../src/lib/permissions.js").AppSubject} AppSubject */
/** @typedef {import("../src/lib/permissions.js").SiteSubject} SiteSubject */
/** @typedef {import("../src/lib/permissions.js").SystemSubject} SystemSubject */

/** @param {Partial<AppSubject>} [changes] @returns {AppSubject} */
const app = (changes = {}) => ({
  kind: "app",
  id: "whatsapp",
  name: "WhatsApp",
  appKind: "site",
  uses: [],
  granted: [],
  refused: [],
  ...changes,
});

/** @param {Partial<SiteSubject>} [changes] @returns {SiteSubject} */
const site = (changes = {}) => ({
  kind: "site",
  origin: "https://example.com",
  granted: [],
  refused: [],
  ...changes,
});

/** @param {Partial<SystemSubject>} [changes] @returns {SystemSubject} */
const system = (changes = {}) => ({
  kind: "system",
  id: "weather",
  name: "Weather",
  uses: ["location"],
  granted: [],
  refused: [],
  ...changes,
});

describe("the permissions table", () => {
  it("names every permission carlOS offers, in the person's words", () => {
    assert.equal(Object.keys(PERMISSIONS).length, 45);
    assert.deepEqual(PERMISSIONS.camera, {
      id: "camera",
      name: "Camera",
      sentence: "use the camera",
      kind: "asked",
      sign: true,
    });
    assert.deepEqual(PERMISSIONS.bluetooth, {
      id: "bluetooth",
      name: "Bluetooth devices",
      sentence: "connect to a Bluetooth device you pick",
      kind: "install",
      sign: false,
    });
    assert.equal(PERMISSIONS.notifications.kind, "install");
    assert.equal(PERMISSIONS["clipboard-read"].sign, false);
    assert.deepEqual(PERMISSIONS.terminal, { id: "terminal", name: "Terminal", sentence: "open a shell", kind: "install", sign: false });
    assert.deepEqual(PERMISSIONS["files:pictures"], { id: "files:pictures", name: "Your pictures", sentence: "open your pictures", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS["files:downloads"], { id: "files:downloads", name: "Your downloads", sentence: "open your downloads", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS["files:videos"], { id: "files:videos", name: "Your videos", sentence: "open your videos", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS["files:music"], { id: "files:music", name: "Your music files", sentence: "open your music files", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS["files:documents"], { id: "files:documents", name: "Your documents", sentence: "open your documents", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS["files:all"], { id: "files:all", name: "All your files", sentence: "read and change every file in your home", kind: "install", sign: false });
    assert.deepEqual(PERMISSIONS.media, { id: "media", name: "Your music", sentence: "play your music", kind: "install", sign: false });
    assert.deepEqual(PERMISSIONS["music:read"], { id: "music:read", name: "Your music", sentence: "read your music library", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS["games:saves"], { id: "games:saves", name: "Your saves", sentence: "keep its save in your files", kind: "install", sign: false });
    assert.deepEqual(PERMISSIONS.tile, { id: "tile", name: "Live tile", sentence: "put what it is doing on its tile", kind: "install", sign: false });
    assert.deepEqual(PERMISSIONS.vibrate, { id: "vibrate", name: "Vibration", sentence: "vibrate the phone", kind: "install", sign: false });
    assert.deepEqual(PERMISSIONS.workout, { id: "workout", name: "Workouts", sentence: "keep a workout running with the screen off and show it on the lock", kind: "install", sign: true });
    assert.deepEqual(PERMISSIONS["activity:read"], { id: "activity:read", name: "Your steps", sentence: "read your steps and active minutes", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS["fitness:read"], { id: "fitness:read", name: "Your fitness record", sentence: "read your workouts, routes or heart rate", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS["fitness:write"], { id: "fitness:write", name: "Your fitness record", sentence: "add workouts, routes or heart rate", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS.live, { id: "live", name: "Live state", sentence: "show what it is doing on your home and lock, with one action", kind: "install", sign: false });
    assert.deepEqual(PERMISSIONS["computer:sessions"], {
      id: "computer:sessions",
      name: "Your computers' sessions",
      sentence: "see and answer the agent sessions on your paired computers",
      kind: "asked",
      sign: false,
    });
    assert.equal(PRIVILEGED.has("computer:sessions"), false, "a normal Store app may declare it");
    assert.deepEqual(PERMISSIONS["computer:start"], {
      id: "computer:start",
      name: "Start agent sessions",
      sentence: "start agent sessions on your paired computers",
      kind: "asked",
      sign: false,
    });
    assert.equal(PRIVILEGED.has("computer:start"), false, "a normal Store app may declare it");
    assert.deepEqual(PERMISSIONS["library:read"], { id: "library:read", name: "Your media library", sentence: "see your photos, videos and sounds", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS["library:write"], { id: "library:write", name: "Your media library", sentence: "change titles, tags and notes in your media library", kind: "asked", sign: false });
    assert.deepEqual(PERMISSIONS["library:all"], { id: "library:all", name: "All your media", sentence: "read and change every item in your media library", kind: "install", sign: false });
    assert.deepEqual(FITNESS_KINDS, ["workout", "route", "day", "pulse", "count"]);
    assert.equal(isPermission("camera"), true);
    assert.equal(isPermission("midi"), false);
    assert.deepEqual(permissionOf("location"), PERMISSIONS.location);
    assert.equal(permissionOf("midi"), null);
    assert.deepEqual(ALWAYS_ALLOWED, ["download", "fullscreen", "clipboard-write"]);
  });

  it("labels an unknown id by turning its separators into spaces", () => {
    assert.equal(labelOf("camera"), "Camera");
    assert.equal(labelOf("contacts:write"), "Your contacts");
    assert.equal(labelOf("system_battery"), "system battery");
    assert.equal(labelOf("some-new_thing"), "some new thing");
  });

  it("splits an app's uses into what install grants and what may be asked", () => {
    const uses = ["notifications", "system:battery", "camera", "microphone", "not-a-permission"];
    assert.deepEqual(installGrants(uses), ["notifications", "system:battery"]);
    assert.deepEqual(askedUses(uses), ["camera", "microphone"]);
  });

  it("keeps the catalogue's uses in step with the table", () => {
    const surface = JSON.parse(readFileSync(new URL("../../../docs/api/current.json", import.meta.url), "utf8"));
    assert.deepEqual(new Set(surface.uses), new Set(Object.keys(PERMISSIONS)));
  });

  it("names carlOS's own features and what each uses", () => {
    assert.deepEqual(SYSTEM_FEATURES.weather, {
      id: "weather",
      nameKey: "permissions.system.weather",
      uses: ["location"],
    });
  });
});

describe("deciding a request", () => {
  it("allows an always-allowed permission for anyone, whatever is kept", () => {
    assert.deepEqual(decide(site({ refused: ["download"] }), "download"), { verdict: "allow", reason: "" });
    assert.deepEqual(decide(app({ refused: ["fullscreen"] }), "fullscreen"), { verdict: "allow", reason: "" });
    assert.deepEqual(decide(app({ appKind: "lockscreen" }), "clipboard-write"), { verdict: "allow", reason: "" });
  });

  it("refuses a permission carlOS does not offer", () => {
    assert.deepEqual(decide(app(), "midi"), { verdict: "refuse", reason: "carlOS does not offer midi" });
    assert.deepEqual(decide(app({ appKind: "lockscreen" }), "midi"), { verdict: "refuse", reason: "carlOS does not offer midi" });
  });

  it("refuses every permission to a component", () => {
    for (const appKind of ["lockscreen", "home", "keyboard"])
      assert.deepEqual(decide(app({ appKind, uses: ["camera"], granted: ["camera"] }), "camera"), {
        verdict: "refuse",
        reason: "WhatsApp may use no permission",
      });
  });

  it("refuses a privileged capability to a non-system app without asking", () => {
    const privileged = new Set(["camera"]);
    assert.deepEqual(decide(app({ uses: ["camera"] }), "camera", {}, privileged), {
      verdict: "refuse",
      reason: "WhatsApp may not use camera: only a system app may",
    });
    assert.equal(decide(app({ uses: ["camera"], granted: ["camera"] }), "camera", {}, privileged).verdict, "refuse");
    assert.equal(decide(app({ uses: ["camera"], system: true }), "camera", {}, privileged).verdict, "ask");
  });

  it("keeps the terminal a privileged capability", () => {
    assert.equal(PRIVILEGED.has("terminal"), true);
    assert.equal(PERMISSIONS.terminal.kind, "install");
    assert.deepEqual(decide(app({ uses: ["terminal"] }), "terminal"), {
      verdict: "refuse",
      reason: "WhatsApp may not use terminal: only a system app may",
    });
    assert.equal(decide(app({ uses: ["terminal"], system: true, granted: ["terminal"] }), "terminal").verdict, "allow");
  });

  it("keeps every file in the home a privileged capability", () => {
    assert.equal(PRIVILEGED.has("files:all"), true);
    assert.equal(PERMISSIONS["files:all"].kind, "install");
    assert.deepEqual(decide(app({ uses: ["files:all"] }), "files:all"), {
      verdict: "refuse",
      reason: "WhatsApp may not use files:all: only a system app may",
    });
    assert.equal(decide(app({ uses: ["files:all"], system: true, granted: ["files:all"] }), "files:all").verdict, "allow");
  });

  it("keeps the whole media library a privileged capability", () => {
    assert.equal(PRIVILEGED.has("library:all"), true);
    assert.equal(PERMISSIONS["library:all"].kind, "install");
    assert.deepEqual(decide(app({ uses: ["library:all"] }), "library:all"), {
      verdict: "refuse",
      reason: "WhatsApp may not use library:all: only a system app may",
    });
    assert.equal(decide(app({ uses: ["library:all"], system: true, granted: ["library:all"] }), "library:all").verdict, "allow");
    assert.equal(decide(app({ uses: ["library:read"] }), "library:read").verdict, "ask");
    assert.equal(decide(app({ uses: ["library:write"] }), "library:write").verdict, "ask");
  });

  it("keeps people, calls and messages all for system apps", () => {
    for (const id of ["people:all", "calls:all", "messages:all"]) {
      assert.equal(PRIVILEGED.has(id), true, id);
      assert.equal(PERMISSIONS[id].kind, "install", id);
      assert.deepEqual(decide(app({ uses: [id] }), id), {
        verdict: "refuse",
        reason: "WhatsApp may not use " + id + ": only a system app may",
      });
      assert.equal(decide(app({ uses: [id], granted: [id] }), id).verdict, "refuse", id);
      assert.equal(decide(app({ uses: [id], system: true, granted: [id] }), id).verdict, "allow");
    }
    for (const id of ["people:read", "people:write", "calls:provide", "messages:provide"]) {
      assert.equal(PERMISSIONS[id].kind, id.endsWith(":provide") ? "install" : "asked", id);
      assert.equal(PRIVILEGED.has(id), false, id);
    }
    assert.equal(decide(app({ uses: ["people:read"] }), "people:read").verdict, "ask");
    assert.equal(decide(app({ uses: ["people:provide"], granted: ["people:provide"] }), "people:provide").verdict, "allow");
  });

  it("refuses a request from another origin inside the app's frame", () => {
    const subject = app({ uses: ["camera"] });
    assert.deepEqual(decide(subject, "camera", { origin: "https://evil.example", appOrigin: "https://web.whatsapp.com" }), {
      verdict: "refuse",
      reason: "the request comes from https://evil.example, not WhatsApp's own origin",
    });
    assert.equal(decide(subject, "camera", { origin: "https://web.whatsapp.com", appOrigin: "https://web.whatsapp.com" }).verdict, "ask");
    assert.equal(decide(subject, "camera", { origin: "https://web.whatsapp.com" }).verdict, "ask");
  });

  it("refuses an app permission its record does not declare", () => {
    assert.deepEqual(decide(app({ uses: [] }), "microphone"), {
      verdict: "refuse",
      reason: "WhatsApp does not declare microphone in its record",
    });
    assert.equal(decide(app({ uses: ["microphone"] }), "microphone").verdict, "ask");
  });

  it("refuses an install permission to a site even when it was granted", () => {
    assert.deepEqual(decide(site({ granted: ["notifications"] }), "notifications"), {
      verdict: "refuse",
      reason: "notifications is only for installed apps",
    });
  });

  it("refuses what was refused before it allows what was granted", () => {
    const subject = app({ uses: ["camera"], granted: ["camera"], refused: ["camera"] });
    assert.deepEqual(decide(subject, "camera"), { verdict: "refuse", reason: "the person refused camera for WhatsApp" });
  });

  it("allows what was granted or allowed only this time", () => {
    assert.deepEqual(decide(app({ uses: ["camera"], granted: ["camera"] }), "camera"), { verdict: "allow", reason: "" });
    assert.deepEqual(decide(app({ uses: ["camera"] }), "camera", { once: ["camera"] }), { verdict: "allow", reason: "" });
    assert.equal(decide(site({ origin: "https://maps.example" }), "location", { once: ["location"] }).verdict, "allow");
  });

  it("refuses an install permission that is turned off", () => {
    assert.deepEqual(decide(app({ uses: ["notifications"] }), "notifications"), {
      verdict: "refuse",
      reason: "notifications is turned off for WhatsApp",
    });
    assert.equal(decide(app({ uses: ["notifications"], granted: ["notifications"] }), "notifications").verdict, "allow");
  });

  it("grants Bluetooth when an app declares it, and refuses it when it does not", () => {
    assert.deepEqual(decide(app({ uses: ["bluetooth"], granted: ["bluetooth"] }), "bluetooth"), { verdict: "allow", reason: "" });
    assert.deepEqual(decide(app({ uses: [] }), "bluetooth"), {
      verdict: "refuse",
      reason: "WhatsApp does not declare bluetooth in its record",
    });
    assert.deepEqual(installGrants(["bluetooth", "camera"]), ["bluetooth"]);
  });

  it("refuses an asked permission from an app that is not in front", () => {
    assert.deepEqual(decide(app({ uses: ["camera"] }), "camera", { front: false }), {
      verdict: "refuse",
      reason: "WhatsApp is not in front",
    });
    assert.equal(decide(app({ uses: ["camera"] }), "camera", { front: true }).verdict, "ask");
  });

  it("asks for an asked permission that nothing decided", () => {
    assert.deepEqual(decide(app({ uses: ["microphone"] }), "microphone"), { verdict: "ask", reason: "" });
    assert.deepEqual(decide(site(), "camera"), { verdict: "ask", reason: "" });
  });

  it("refuses a location ask while the system switch is off, even when it was granted", () => {
    for (const subject of [
      app({ uses: ["location"] }),
      app({ uses: ["location"], granted: ["location"] }),
      site({ granted: ["location"] }),
      site(),
      system({ granted: ["location"] }),
    ]) {
      assert.deepEqual(decide(subject, "location", { locationOn: false }), {
        verdict: "refuse",
        reason: LOCATION_OFF_REASON,
      });
    }
    assert.equal(decide(app({ uses: ["location"], granted: ["location"] }), "location", { locationOn: true }).verdict, "allow");
    assert.equal(decide(app({ uses: ["camera"], granted: ["camera"] }), "camera", { locationOn: false }).verdict, "allow");
  });
});

describe("deciding a carlOS feature's request", () => {
  it("asks for a declared permission that nothing decided", () => {
    assert.deepEqual(decide(system(), "location"), { verdict: "ask", reason: "" });
  });

  it("refuses a permission the feature does not declare", () => {
    assert.deepEqual(decide(system({ uses: [] }), "location"), {
      verdict: "refuse",
      reason: "Weather does not declare location in its record",
    });
  });

  it("allows a kept yes and refuses a kept no", () => {
    assert.deepEqual(decide(system({ granted: ["location"] }), "location"), { verdict: "allow", reason: "" });
    assert.deepEqual(decide(system({ refused: ["location"] }), "location"), {
      verdict: "refuse",
      reason: "the person refused location for Weather",
    });
  });

  it("allows a permission allowed only this time", () => {
    assert.deepEqual(decide(system(), "location", { once: ["location"] }), { verdict: "allow", reason: "" });
  });

  it("refuses a request from a feature that is not in front", () => {
    assert.deepEqual(decide(system(), "location", { front: false }), {
      verdict: "refuse",
      reason: "Weather is not in front",
    });
    assert.equal(decide(system(), "location", { front: true }).verdict, "ask");
  });
});

describe("keeping an answer", () => {
  it("moves a permission into the list the answer names and out of the other", () => {
    assert.deepEqual(keptAfter({ granted: [], refused: [] }, "camera", "allow"), { granted: ["camera"], refused: [] });
    assert.deepEqual(keptAfter({ granted: ["camera"], refused: [] }, "camera", "refuse"), { granted: [], refused: ["camera"] });
    assert.deepEqual(keptAfter({ granted: [], refused: ["camera"] }, "camera", "ask"), { granted: [], refused: [] });
  });

  it("keeps both lists sorted and without duplicates", () => {
    const kept = keptAfter({ granted: ["microphone", "camera"], refused: ["camera"] }, "camera", "allow");
    assert.deepEqual(kept, { granted: ["camera", "microphone"], refused: [] });
    assert.deepEqual(keptAfter(kept, "location", "allow"), { granted: ["camera", "location", "microphone"], refused: [] });
    assert.deepEqual(keptAfter(kept, "camera", "refuse"), { granted: ["microphone"], refused: ["camera"] });
  });

  it("keeps a fitness grant's kinds with it, reads them back, and lets an old kept record stand", () => {
    const scoped = scopedAfter({ granted: [], refused: [] }, "fitness:read", ["workout", "route"], 1234);
    assert.deepEqual(scoped, { granted: ["fitness:read"], refused: [], scopes: { "fitness:read": { kinds: ["workout", "route"], since: 1234 } } });
    assert.deepEqual(scopeOf(scoped, "fitness:read"), { kinds: ["workout", "route"], since: 1234 });
    assert.deepEqual(scopeOf({ granted: ["fitness:read"], refused: [] }, "fitness:read"), { kinds: [...FITNESS_KINDS], since: 0 });
    assert.deepEqual(scopeOf(null, "fitness:read"), { kinds: [...FITNESS_KINDS], since: 0 });
    const kept = keptAfter(scoped, "fitness:write", "allow");
    assert.deepEqual(kept.scopes, { "fitness:read": { kinds: ["workout", "route"], since: 1234 } });
    assert.deepEqual(keptAfter(scoped, "fitness:read", "refuse"), { granted: [], refused: ["fitness:read"], scopes: {} });
  });

  it("keeps only the fitness kinds a grant names", () => {
    const scoped = scopedAfter({ granted: [], refused: [] }, "fitness:write", ["workout", "day", "bogus"], 1);
    assert.deepEqual(scoped.scopes?.["fitness:write"].kinds, ["workout", "day"]);
  });
});

describe("the journal", () => {
  it("writes one line naming the subject, the permission and the verdict", () => {
    assert.equal(journalLine("WhatsApp", "camera", "allow", ""), "permission WhatsApp camera allowed");
    assert.equal(journalLine("WhatsApp", "camera", "refuse", "WhatsApp is not in front"), "permission WhatsApp camera refused (WhatsApp is not in front)");
    assert.equal(journalLine("https://example.com", "location", "ask", ""), "permission https://example.com location asked");
  });
});
