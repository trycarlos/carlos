import "./desktop-isolation.ts";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { ServiceHost } from "../host/host.ts";
import { RunResult, type Runner } from "../host/run.ts";
import { composeServices } from "../services.ts";
import { ChromiumApp } from "../src/app.ts";
import { Auth } from "../src/auth.ts";
import { Calls } from "../src/calls.ts";
import { Camera } from "../src/camera.ts";
import { Devices } from "../src/devices.ts";
import { Files } from "../src/files.ts";
import { Me } from "../src/me.ts";
import { Messages } from "../src/messages.ts";
import { Music } from "../src/music.ts";
import { Network } from "../src/network.ts";
import { Passwords } from "../src/passwords.ts";
import { Photos } from "../src/photos.ts";
import { Security } from "../src/security.ts";
import { Settings } from "../src/settings.ts";
import { Store } from "../src/store.ts";
import { Tasks } from "../src/tasks.ts";
import { Terminals } from "../src/terminal.ts";
import { AiRelay } from "../src/ai-relay.ts";
import { Voice } from "../src/voice.ts";
import { MemoryWatch } from "../src/memory.ts";

const here = fileURLToPath(new URL("..", import.meta.url));
const contractText = readFileSync(join(here, "contract.ts"), "utf8");
const handlersText = readFileSync(join(here, "app", "src", "lib", "backend", "demo", "handlers.ts"), "utf8");
const demoDataText = readFileSync(join(here, "app", "src", "lib", "backend", "demo", "data.ts"), "utf8");

const blockOf = (text: string, name: string): string => {
  const start = text.indexOf("export interface " + name + " {");
  if (start < 0) return "";
  const end = text.indexOf("\n}", start);
  return end < 0 ? text.slice(start) : text.slice(start, end);
};

const namesIn = (text: string, pattern: RegExp): string[] => {
  const names: string[] = [];
  for (const match of text.matchAll(pattern)) if (match[1] !== undefined) names.push(match[1]);
  return names;
};

const unique = (names: string[]): string[] => [...new Set(names)].sort();

const compare = (label: string, actual: string[], expected: string[]): void => {
  const have = new Set(actual);
  const want = new Set(expected);
  const missing = [...want].filter((name) => !have.has(name)).sort();
  const extra = [...have].filter((name) => !want.has(name)).sort();
  if (missing.length === 0 && extra.length === 0) return;
  assert.fail(
    label +
      " differs: missing " +
      (missing.length === 0 ? "none" : missing.join(", ")) +
      "; extra " +
      (extra.length === 0 ? "none" : extra.join(", ")),
  );
};

/** The home's topics: typed in the contract, sent only by the demo until the device has a source for them. */
const DEMO_ONLY_EVENTS = ["runs", "suggested", "workshop"];

const runner: Runner = async () => new RunResult(0, "", "", false);

describe("backend parity", () => {
  it("has the same methods and events as the contract and the demo", () => {
    const root = mkdtempSync(join(tmpdir(), "carlos-parity-"));
    try {
      const home = join(root, "home");
      const state = join(root, "state");
      mkdirSync(home, { recursive: true });
      mkdirSync(state, { recursive: true });
      const cache = join(root, "cache", "catalogue.json");
      const requests = join(root, "requests");

      const files = new Files(home);
      const photos = new Photos(home);
      const music = new Music(home);
      const camera = new Camera({ sysfs: join(root, "sys") });
      const me = new Me({ home, user: "parity", stateDir: state, passwd: () => "" });
      const auth = new Auth({ user: "parity", check: () => false, paths: [] });
      const messages = new Messages({ dir: state, run: runner, clock: () => 0 });
      const calls = new Calls({ dir: state, run: runner, watch: () => {}, ring: () => {}, clock: () => 0 });
      const tasks = new Tasks({ dir: state, clock: () => 0 });
      const devices = new Devices({ run: runner });
      const network = new Network({ run: runner });
      const settings = new Settings({
        run: () => new RunResult(0, "", "", false),
        settingsFile: join(state, "settings.json"),
        requestsDir: requests,
      });
      const security = new Security({ requestsDir: requests });
      const store = new Store({ dir: state, cache });
      const terminals = new Terminals({ vsockPath: join(root, "vsock"), unixPath: join(root, "agent.sock"), emit: () => {} });
      const ai = new AiRelay({ emit: () => {} });
      const voice = new Voice({ helper: join(root, "carlos-voice"), voice: join(root, "voice.onnx"), home });
      const passwords = new Passwords({ dir: state });
      const memory = new MemoryWatch({ root: join(root, "proc"), emit: () => {} });
      const app = new ChromiumApp({
        web: join(root, "web"),
        light: join(root, "light"),
        launcher: "/bin/false",
        chromium: "/bin/false",
        userDataDir: join(root, "profile"),
        flags: [],
        iwa: false,
      });

      const host = new ServiceHost(
        composeServices({
          app,
          files,
          photos,
          music,
          camera,
          me,
          auth,
          messages,
          calls,
          tasks,
          devices,
          network,
          settings,
          security,
          store,
          terminals,
          ai,
          voice,
          passwords,
          memory,
          session: { run: runner },
        }),
      );

      const api = unique(namesIn(blockOf(contractText, "Api"), /^\s{2}([A-Za-z0-9_]+)\(/gm));
      const events = unique(namesIn(blockOf(contractText, "Events"), /^\s{2}([A-Za-z0-9_]+):/gm));
      const demo = unique([
        ...namesIn(handlersText, /app\.handle\("([^"]+)"/g),
        ...namesIn(demoDataText, /handlers\.set\("([^"]+)"/g),
      ]);

      compare("the services' methods", host.methodNames(), api);
      compare("the demo's methods", demo, api);
      compare("the services' events", host.eventNames(), events.filter((name) => !DEMO_ONLY_EVENTS.includes(name)));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
