import { defineApp } from "@lightstart/app";
import { openServedStore } from "@lightstart/app/serve";
import { models } from "@carlos/models/index.ts";
import { stores } from "@carlos/models/stores.ts";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Calls, RunResult, callsService, hasVoicePcm, stateOf, type CallProvider, type ProviderCall, type Run } from "../src/calls.ts";
import { carlosActions, type Keepers } from "../src/actions.ts";
import callModel from "@carlos/models/call.ts";
import { Args } from "../host/service.ts";
import type { CallInfo } from "../contract.ts";

const result = (stdout: string, code = 0, stderr = ""): RunResult => new RunResult(code, stdout, stderr, false);

interface FakeCall {
  number: string;
  direction: string;
  state: string;
}

interface Fake {
  run: Run;
  runs: { command: string; args: string[] }[];
  calls: Map<string, FakeCall>;
  add: (path: string, call: FakeCall) => void;
  setState: (path: string, state: string) => void;
}

const fakeModem = (initial: Record<string, FakeCall> = {}): Fake => {
  const calls = new Map<string, FakeCall>(Object.entries(initial));
  const runs: { command: string; args: string[] }[] = [];
  let made = 0;
  const run: Run = async (command, args) => {
    runs.push({ command, args });
    if (command === "amixer") return result("");
    if (command !== "mmcli") return result("", 1, "unexpected command");
    if (args[0] === "-m" && args.includes("--voice-list-calls")) {
      return result(JSON.stringify({ "modem.voice.call": [...calls.keys()] }));
    }
    if (args[0] === "-m") {
      const create = args.find((arg) => arg.startsWith("--voice-create-call="));
      if (create !== undefined) {
        made += 1;
        const path = "/org/freedesktop/ModemManager1/Call/" + String(made + 5);
        const number = create.slice("--voice-create-call=number=".length);
        calls.set(path, { number, direction: "out", state: "dialing" });
        return result("Successfully created new call: " + path);
      }
      const remove = args.find((arg) => arg.startsWith("--voice-delete-call="));
      if (remove !== undefined) {
        calls.delete(remove.slice("--voice-delete-call=".length));
        return result("");
      }
    }
    if (args[0] === "-o") {
      const path = args[1] ?? "";
      const call = calls.get(path);
      if (call === undefined) return result("", 1);
      if (args.includes("-J")) {
        return result(JSON.stringify({ call: { properties: { number: call.number, direction: call.direction, state: call.state } } }));
      }
      if (args.includes("--start")) return result("");
      if (args.includes("--accept")) {
        call.state = "active";
        return result("");
      }
      if (args.includes("--hangup")) {
        call.state = "terminated";
        return result("");
      }
      if (args.some((arg) => arg.startsWith("--send-dtmf="))) return result("");
    }
    return result("", 1, "unexpected arguments");
  };
  return {
    run,
    runs,
    calls,
    add: (path, call) => calls.set(path, call),
    setState: (path, state) => {
      const call = calls.get(path);
      if (call !== undefined) call.state = state;
    },
  };
};

/** A folder for the old log, and carlOS's models in memory, for one case. */
const withDir = async (run: (dir: string) => Promise<void>): Promise<void> => {
  const dir = mkdtempSync(join(tmpdir(), "os-calls-"));
  const store = await openServedStore({ app: defineApp({ name: "calls-test", host: "web", stores }), models, memoryOnly: true });
  try {
    await run(dir);
  } finally {
    await store.close();
    rmSync(dir, { recursive: true, force: true });
  }
};

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const INCOMING = "/org/freedesktop/ModemManager1/Call/1";
const OUTGOING = "/org/freedesktop/ModemManager1/Call/2";

const amixer = (control: string, value: string): { command: string; args: string[] } => ({
  command: "amixer",
  args: ["-c0", "-q", "cset", "name=" + control, value],
});

const EARPIECE_ON = [
  amixer("RX_CODEC_DMA_RX_0 Voice Mixer VoiceMMode1", "1"),
  amixer("RX_MACRO RX0 MUX", "AIF1_PB"),
  amixer("RX INT0_1 MIX1 INP0", "RX0"),
  amixer("RX INT0 DEM MUX", "CLSH_DSM_OUT"),
  amixer("RX_EAR Mode Switch", "1"),
  amixer("HPHL_RDAC Switch", "1"),
  amixer("RDAC3_MUX", "RX1"),
  amixer("EAR_RDAC Switch", "1"),
  amixer("EAR_PA Volume", "4"),
  amixer("HPHL Volume", "12"),
  amixer("HPHL Switch", "1"),
];

const EARPIECE_OFF = [
  amixer("HPHL Switch", "0"),
  amixer("HPHL_RDAC Switch", "0"),
  amixer("EAR_RDAC Switch", "0"),
  amixer("RX_EAR Mode Switch", "0"),
  amixer("RX_CODEC_DMA_RX_0 Voice Mixer VoiceMMode1", "0"),
];

const SPEAKER_ON = [amixer("TERT_MI2S_RX Voice Mixer VoiceMMode1", "1")];
const SPEAKER_OFF = [amixer("TERT_MI2S_RX Voice Mixer VoiceMMode1", "0")];

/** The uplink and the DSP chain, then the earpiece: what a call turns on by default. */
const AUDIO_ON = [
  amixer("VoiceMMode1 TX Topology", "69488"),
  amixer("VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3", "1"),
  amixer("TX DEC0 MUX", "SWR_MIC"),
  amixer("TX SMIC MUX0", "ADC0"),
  amixer("TX_AIF1_CAP Mixer DEC0", "1"),
  amixer("ADC1_MIXER Switch", "1"),
  amixer("ADC1 Switch", "1"),
  ...EARPIECE_ON,
];

const AUDIO_OFF = [
  ...EARPIECE_OFF,
  amixer("VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3", "0"),
  amixer("ADC1_MIXER Switch", "0"),
  amixer("ADC1 Switch", "0"),
  amixer("TX SMIC MUX0", "ZERO"),
  amixer("TX_AIF1_CAP Mixer DEC0", "0"),
];

const amixerRuns = (fake: Fake): { command: string; args: string[] }[] =>
  fake.runs.filter((call) => call.command === "amixer");

describe("calls", () => {
  it("maps ModemManager's call states to the page's", () => {
    assert.equal(stateOf("ringing-in"), "ringing");
    assert.equal(stateOf("waiting"), "ringing");
    assert.equal(stateOf("dialing"), "dialing");
    assert.equal(stateOf("ringing-out"), "dialing");
    assert.equal(stateOf("active"), "active");
    assert.equal(stateOf("held"), "held");
    assert.equal(stateOf("terminated"), "ended");
  });

  it("places a call, validating the number and running mmcli without a shell", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem();
      const calls = new Calls({
        dir,
        run: fake.run,
        watch: () => {},
        ring: () => {},
        clock: () => 1000,
        contacts: { nameFor: (number) => (number.includes("0120") ? "Ana" : "") },
      });
      for (const bad of ["", "12ab", "1".repeat(33), "++"]) {
        const answer = await calls.dial(bad);
        assert.equal(answer.state, "ended");
        assert.equal(answer.id, "");
      }
      assert.equal(fake.runs.length, 0, "a bad number never reaches mmcli");

      const answer = await calls.dial("+55 21 5550-0120");
      assert.equal(answer.direction, "out");
      assert.equal(answer.state, "dialing");
      assert.equal(answer.name, "Ana");
      assert.equal(answer.startedAt, 1000);
      assert.equal(answer.answeredAt, 0);
      const create = fake.runs.find((call) => call.args.some((arg) => arg.startsWith("--voice-create-call=")));
      assert.deepEqual(create?.args, ["-m", "any", "--voice-create-call=number=+552155500120"]);
      const start = fake.runs.find((call) => call.args.includes("--start"));
      assert.deepEqual(start?.args, ["-o", "/org/freedesktop/ModemManager1/Call/6", "--start"]);
    });
  });

  it("logs a missed incoming call and orders the log newest first", async () => {
    await withDir(async (dir) => {
      let now = 1000;
      const fake = fakeModem({
        [INCOMING]: { number: "+55 21 5550-0121", direction: "in", state: "ringing-in" },
      });
      const calls = new Calls({
        dir,
        run: fake.run,
        watch: () => {},
        ring: () => {},
        clock: () => now,
        contacts: { nameFor: () => "Mae" },
      });
      await calls.refresh();
      assert.equal((await calls.state()).current?.state, "ringing");
      assert.equal((await calls.state()).current?.answeredAt, 0);
      now = 2000;
      fake.setState(INCOMING, "terminated");
      await calls.refresh();
      const first = (await calls.state());
      assert.equal(first.current, null);
      assert.deepEqual(first.log, [
        {
          id: INCOMING + "@1000",
          provider: "modem",
          handle: "tel:+552155500121",
          person: "",
          number: "+552155500121",
          name: "Mae",
          direction: "in",
          missed: true,
          at: 1000,
          seconds: 0,
        },
      ]);
      assert.ok(fake.runs.some((call) => call.args.includes("--voice-delete-call=" + INCOMING)));

      now = 3000;
      fake.add(OUTGOING, { number: "+55 21 5550-0122", direction: "out", state: "dialing" });
      await calls.refresh();
      now = 4000;
      fake.setState(OUTGOING, "active");
      await calls.refresh();
      assert.equal((await calls.state()).current?.answeredAt, 4000);
      now = 10000;
      fake.setState(OUTGOING, "terminated");
      await calls.refresh();
      const log = (await calls.state()).log;
      assert.equal(log.length, 2);
      assert.equal(log[0]?.seconds, 6);
      assert.equal(log[0]?.missed, false);
      assert.equal(log[1]?.id, INCOMING + "@1000");
    });
  });

  it("answers a ringing call and hangs it up", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem({
        [INCOMING]: { number: "+55 21 5550-0123", direction: "in", state: "ringing-in" },
      });
      const calls = new Calls({ dir, run: fake.run, watch: () => {}, ring: () => {}, clock: () => 5000 });
      await calls.refresh();
      await calls.answer();
      assert.equal((await calls.state()).current?.state, "active");
      assert.ok(fake.runs.some((call) => call.args.includes("--accept")));
      await calls.hangup();
      assert.equal((await calls.state()).current, null);
      assert.ok(fake.runs.some((call) => call.args.includes("--hangup")));
      assert.equal((await calls.state()).log[0]?.missed, false);
    });
  });

  it("sends tones one digit at a time and refuses anything else", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem({ [OUTGOING]: { number: "+55 21 5550-0124", direction: "out", state: "active" } });
      const calls = new Calls({ dir, run: fake.run, watch: () => {}, ring: () => {}, clock: () => 6000 });
      await calls.refresh();
      const before = fake.runs.length;
      await calls.sendTones("1*#2");
      const tones = fake.runs.slice(before).filter((call) => call.args.some((arg) => arg.startsWith("--send-dtmf=")));
      assert.deepEqual(
        tones.map((call) => call.args),
        [
          ["-o", OUTGOING, "--send-dtmf=1"],
          ["-o", OUTGOING, "--send-dtmf=*"],
          ["-o", OUTGOING, "--send-dtmf=#"],
          ["-o", OUTGOING, "--send-dtmf=2"],
        ],
      );
      const second = fake.runs.length;
      await calls.sendTones("12a");
      assert.equal(fake.runs.length, second, "a bad digit sends nothing");
    });
  });

  it("routes the phone's audio when a call is active and unmutes and ends it", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem({ [OUTGOING]: { number: "+55 21 5550-0125", direction: "out", state: "active" } });
      const calls = new Calls({
        dir,
        run: fake.run,
        watch: () => {},
        ring: () => {},
        clock: () => 7000,
        voiceDevice: () => true,
      });
      assert.deepEqual((await calls.state()).audio, { available: true, speaker: false, muted: false });
      await calls.refresh();
      assert.deepEqual(amixerRuns(fake), AUDIO_ON);

      fake.runs.length = 0;
      assert.deepEqual(await calls.setAudio(false, true), { available: true, speaker: false, muted: true });
      assert.deepEqual(amixerRuns(fake), [amixer("VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3", "0")]);

      fake.runs.length = 0;
      assert.deepEqual(await calls.setAudio(false, false), { available: true, speaker: false, muted: false });
      assert.deepEqual(amixerRuns(fake), [amixer("VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3", "1")]);

      // Speaker pressed during the call: the earpiece off, the loudspeaker on; and back.
      fake.runs.length = 0;
      assert.deepEqual(await calls.setAudio(true, false), { available: true, speaker: true, muted: false });
      assert.deepEqual(amixerRuns(fake), [...EARPIECE_OFF, ...SPEAKER_ON]);
      fake.runs.length = 0;
      assert.deepEqual(await calls.setAudio(false, false), { available: true, speaker: false, muted: false });
      assert.deepEqual(amixerRuns(fake), [...SPEAKER_OFF, ...EARPIECE_ON]);

      fake.runs.length = 0;
      fake.setState(OUTGOING, "terminated");
      await calls.refresh();
      assert.deepEqual(amixerRuns(fake), AUDIO_OFF.concat([]));
      assert.deepEqual((await calls.state()).audio, { available: true, speaker: false, muted: false });
    });
  });

  it("routes the audio while a call still rings, before q6voiced opens the voice stream", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem({ [INCOMING]: { number: "+55 21 5550-0127", direction: "in", state: "ringing-in" } });
      const calls = new Calls({ dir, run: fake.run, watch: () => {}, ring: () => {}, clock: () => 7500, voiceDevice: () => true });
      await calls.refresh();
      assert.equal((await calls.state()).current?.state, "ringing");
      assert.deepEqual(amixerRuns(fake), AUDIO_ON);

      fake.runs.length = 0;
      fake.setState(INCOMING, "active");
      await calls.refresh();
      assert.deepEqual(amixerRuns(fake), []);
    });
  });

  it("still shows a ringing call when People cannot answer who it is", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem({ [INCOMING]: { number: "+55 21 5550-0128", direction: "in", state: "ringing-in" } });
      const calls = new Calls({
        dir,
        run: fake.run,
        watch: () => {},
        ring: () => {},
        clock: () => 7600,
        lookup: { lookup: () => Promise.reject(new Error("People could not open")) },
      });
      await calls.refresh();
      const current = (await calls.state()).current;
      assert.equal(current?.state, "ringing");
      assert.equal(current?.name, "");
    });
  });

  it("refreshes when the monitor reports a call event", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem();
      const watcher: { changed: (() => void) | null } = { changed: null };
      const calls = new Calls({
        dir,
        run: fake.run,
        ring: () => {},
        watch: (changed) => {
          watcher.changed = changed;
        },
        clock: () => 8000,
      });
      fake.add(INCOMING, { number: "+55 21 5550-0126", direction: "in", state: "ringing-in" });
      assert.ok(watcher.changed !== null);
      if (watcher.changed !== null) watcher.changed();
      await delay(250);
      assert.equal((await calls.state()).current?.number, "+552155500126");
    });
  });

  it("answers empty and never throws without a modem", async () => {
    await withDir(async (dir) => {
      const run: Run = async () => result("", -1, "spawn mmcli ENOENT");
      const calls = new Calls({ dir, run, watch: () => {}, ring: () => {}, clock: () => 9000, voiceDevice: () => false });
      await calls.refresh();
      assert.deepEqual((await calls.state()), {
        current: null,
        log: [],
        audio: { available: false, speaker: false, muted: false },
      });
      const answer = await calls.dial("+55 21 5550-0127");
      assert.equal(answer.state, "ended");
      await calls.answer();
      await calls.hangup();
      await calls.sendTones("123");
      assert.deepEqual(await calls.setAudio(true, true), { available: false, speaker: true, muted: true });
      assert.equal((await calls.state()).current, null);
    });
  });

  it("keeps the log in the call model, newest first and at most 500", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem();
      let now = 100;
      const calls = new Calls({ dir, run: fake.run, watch: () => {}, ring: () => {}, clock: () => now });
      for (let index = 0; index < 3; index += 1) {
        const path = "/org/freedesktop/ModemManager1/Call/" + String(10 + index);
        fake.add(path, { number: "+55 21 5550-0130", direction: "in", state: "ringing-in" });
        await calls.refresh();
        now += 100;
        fake.setState(path, "terminated");
        await calls.refresh();
        now += 100;
      }
      const again = new Calls({ dir, run: fake.run, watch: () => {}, ring: () => {}, clock: () => now });
      assert.equal((await again.state()).log.length, 3);
      assert.equal((await again.state()).log[0]?.at, 500);
    });
  });

  it("brings the old calls.json into the model once, kept as calls.json.bak", async () => {
    await withDir(async (dir) => {
      writeFileSync(join(dir, "calls.json"), JSON.stringify({ log: [
        { id: "a@1", number: "+55 21 5550-0131", name: "Dora", direction: "in", missed: true, at: 100, seconds: 0 },
        { id: "b@2", number: "+55 21 5550-0132", name: "", direction: "out", missed: false, at: 200, seconds: 30 },
      ] }));
      const fake = fakeModem();
      const calls = new Calls({ dir, run: fake.run, watch: () => {}, ring: () => {}, clock: () => 300 });
      await calls.open();
      assert.deepEqual((await calls.state()).log.map((entry) => [entry.id, entry.missed, entry.at]), [["b@2", false, 200], ["a@1", true, 100]]);
      assert.equal(existsSync(join(dir, "calls.json")), false);
      assert.equal(existsSync(join(dir, "calls.json.bak")), true);
    });
  });

  it("emits the current call and the log as they change", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem({ [INCOMING]: { number: "+55 21 5550-0128", direction: "in", state: "ringing-in" } });
      const events: (CallInfo | null)[] = [];
      const logs: number[] = [];
      const calls = new Calls({
        dir,
        run: fake.run,
        watch: () => {},
        ring: () => {},
        clock: () => 1000,
        emitCall: (call) => events.push(call),
        emitLog: (log) => logs.push(log.length),
      });
      await calls.refresh();
      fake.setState(INCOMING, "active");
      await calls.refresh();
      fake.setState(INCOMING, "terminated");
      await calls.refresh();
      assert.deepEqual(
        events.map((call) => (call === null ? null : call.state)),
        ["ringing", "active", null],
      );
      assert.deepEqual(logs, [1]);
    });
  });

  it("lets a provider ring, routes answer and hangup to it, and logs its call", async () => {
    await withDir(async (dir) => {
      const handled: string[] = [];
      const control: { emit: ((state: ProviderCall) => void) | null } = { emit: null };
      const provider: CallProvider = {
        id: "app",
        dial: (handle) => {
          handled.push("dial " + handle);
          return Promise.resolve("app-2");
        },
        answer: (id) => {
          handled.push("answer " + id);
          return Promise.resolve();
        },
        hangup: (id) => {
          handled.push("hangup " + id);
          control.emit?.({ provider: "app", id, handle: "tel:+15550001111", direction: "in", state: "ended" });
          return Promise.resolve();
        },
        start: (onState) => {
          control.emit = onState;
          return () => {
            control.emit = null;
          };
        },
      };
      const calls = new Calls({
        dir,
        providers: [provider],
        clock: () => 1000,
        lookup: { lookup: () => Promise.resolve({ person: "person-1", name: "Bea", picture: "" }) },
      });
      control.emit?.({ provider: "app", id: "app-1", handle: "tel:+15550001111", direction: "in", state: "ringing" });
      await calls.refresh();
      const ringing = (await calls.state()).current;
      assert.equal(ringing?.provider, "app");
      assert.equal(ringing?.person, "person-1");
      assert.equal(ringing?.name, "Bea");
      assert.equal(ringing?.number, "+15550001111");

      await calls.answer();
      await calls.hangup();
      assert.deepEqual(handled, ["answer app-1", "hangup app-1"]);
      const log = (await calls.state()).log;
      assert.equal(log.length, 1);
      assert.equal(log[0]?.provider, "app");
      assert.equal(log[0]?.handle, "tel:+15550001111");
      assert.equal(log[0]?.person, "person-1");
      assert.equal(log[0]?.number, "+15550001111");
    });
  });

  it("draws an app's call and forwards answer and hangup back to it", async () => {
    await withDir(async (dir) => {
      const forwarded: unknown[] = [];
      const calls = new Calls({
        dir,
        providers: [],
        clock: () => 1000,
        forwardToApp: (app, request) => forwarded.push({ app, ...request }),
      });
      await calls.report("chat", { id: "c1", handle: "tel:+15550002222", direction: "in", state: "ringing" });
      const ringing = (await calls.state()).current;
      assert.equal(ringing?.provider, "app:chat");
      assert.equal(ringing?.state, "ringing");
      assert.equal(ringing?.number, "+15550002222");
      await calls.answer();
      await calls.hangup();
      assert.deepEqual(forwarded, [
        { app: "chat", action: "answer", id: "c1" },
        { app: "chat", action: "hangup", id: "c1" },
      ]);
      await calls.report("chat", { id: "c1", handle: "tel:+15550002222", direction: "in", state: "ended" });
      assert.equal((await calls.state()).current, null);
      assert.equal((await calls.state()).log.length, 1);
    });
  });

  it("picks a route's sink from wpctl status and answers false when there is none", async () => {
    await withDir(async (dir) => {
      const runs: { command: string; args: string[] }[] = [];
      let status = [
        "Audio",
        " \u251c\u2500 Sinks:",
        " \u2502  *   44. Speaker",
        " \u2502      45. Earpiece",
      ].join("\n");
      const run: Run = async (command, args) => {
        runs.push({ command, args });
        if (command !== "wpctl") return result("", 1, "unexpected command");
        if (args[0] === "status") return result(status);
        if (args[0] === "set-default") return result("");
        return result("", 1);
      };
      const calls = new Calls({ dir, providers: [], run, clock: () => 1000 });
      assert.deepEqual(await calls.routes(), ["earpiece", "speaker"]);
      assert.equal(await calls.route("speaker"), true);
      assert.deepEqual(runs.filter((entry) => entry.command === "wpctl").map((entry) => entry.args), [
        ["status"],
        ["status"],
        ["set-default", "44"],
      ]);
      status = ["Audio", " \u251c\u2500 Sinks:", " \u2502  *   44. Speaker"].join("\n");
      assert.equal(await calls.route("earpiece"), false);
      assert.deepEqual(await calls.routes(), ["speaker"]);
    });
  });

  it("answers the calls actions: place without a sheet, and forget one entry or all", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem();
      const calls = new Calls({ dir, run: fake.run, watch: () => {}, ring: () => {}, clock: () => 1000 });
      const actions = carlosActions({ calls } as unknown as Keepers);
      assert.deepEqual(await actions["calls.place"]({ handle: "+55 21 5550-0140" }), { ok: true });
      assert.deepEqual(await actions["calls.place"]({ handle: "12ab" }), { ok: false });
      await callModel.add({ id: "a@1", number: "+552155500141", at: 100 });
      await callModel.add({ id: "b@2", number: "+552155500142", at: 200 });
      await actions["calls.forget"]({ id: "a@1" });
      assert.deepEqual((await calls.state()).log.map((entry) => entry.id), ["b@2"]);
      await actions["calls.forget"]({ id: "" });
      assert.deepEqual((await calls.state()).log, []);
    });
  });
});

describe("calls service", () => {
  it("answers its name, methods and events, and a call reaches the module", async () => {
    await withDir(async (dir) => {
      const fake = fakeModem();
      const service = callsService(new Calls({ dir, run: fake.run, watch: () => {}, ring: () => {}, clock: () => 1000 }));
      assert.equal(service.name, "calls");
      assert.deepEqual(service.methods.map((entry) => entry.name), [
        "calls",
        "dial",
        "answer",
        "hangup",
        "sendTones",
        "setCallAudio",
      ]);
      assert.deepEqual(service.events, ["call", "callLog", "callProvider"]);
      assert.deepEqual(await service.methods[5]?.invoke(new Args([false, true])), {
        available: false,
        speaker: false,
        muted: true,
      });
      const answer = await service.methods[1]?.invoke(new Args(["12ab"]));
      assert.equal((answer as CallInfo).state, "ended");
    });
  });
});

describe("the call's voice stream", () => {
  it("is found by its name among the card's playback streams, whatever its number", () => {
    const card = mkdtempSync(join(tmpdir(), "os-card-"));
    try {
      const stream = (name: string, id: string): void => {
        mkdirSync(join(card, name));
        writeFileSync(join(card, name, "info"), "card: 0\ndevice: 0\nstream: PLAYBACK\nid: " + id + " (*)\nname: \n");
      };
      for (const [index, id] of ["MultiMedia1", "MultiMedia2", "MultiMedia3"].entries()) stream("pcm" + String(index) + "p", id);
      assert.equal(hasVoicePcm(card), false);
      stream("pcm3c", "VoiceMMode1");
      assert.equal(hasVoicePcm(card), false);
      stream("pcm3p", "VoiceMMode1");
      assert.equal(hasVoicePcm(card), true);
      assert.equal(hasVoicePcm(join(card, "missing")), false);
    } finally {
      rmSync(card, { recursive: true, force: true });
    }
  });
});
