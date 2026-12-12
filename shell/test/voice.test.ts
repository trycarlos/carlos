import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { brazilianAccent, phonemeIds, type PhonemeIdMap } from "@carlos/ai/voice.ts";
import { PipeWirePlayer, Voice, VoiceReader, type VoiceChild, type VoicePlayer, type VoiceSpawn } from "../src/voice.ts";

const here = dirname(fileURLToPath(import.meta.url));
const fixture = join(here, "fixtures", "carlos-voice-fake.mjs");

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** A map with ids for every character the canned sentences use, so the ids are not all the same. */
const map: PhonemeIdMap = (() => {
  const ids: Record<string, readonly number[]> = { "^": [1], _: [0], $: [2] };
  let next = 10;
  for (const american of ["hˈaɪ ˈælən.", "mˈɪstɚ tˈɛst."]) {
    for (const character of brazilianAccent(american)) {
      if (ids[character] === undefined) ids[character] = [next++];
    }
  }
  return ids;
})();

class FakePlayer implements VoicePlayer {
  plays: { bytes: Uint8Array; rate: number }[] = [];
  stops = 0;

  play(bytes: Uint8Array, rate: number): Promise<void> {
    this.plays.push({ bytes, rate });
    return Promise.resolve();
  }

  stop(): void {
    this.stops++;
  }
}

interface Made {
  voice: Voice;
  player: FakePlayer;
  children: ChildProcess[];
  dir: string;
}

const makeVoice = (options: { model?: boolean; delay?: number; spawn?: VoiceSpawn } = {}): Made => {
  const dir = mkdtempSync(join(tmpdir(), "carlos-voice-test-"));
  const helper = join(dir, "carlos-voice");
  writeFileSync(helper, "");
  if (options.model !== false) {
    writeFileSync(join(dir, "voice.onnx"), "");
    writeFileSync(join(dir, "voice.onnx.json"), JSON.stringify({ phoneme_id_map: map }));
  }
  const children: ChildProcess[] = [];
  const spawnChild: VoiceSpawn =
    options.spawn ??
    ((command: string, args: string[]): VoiceChild => {
      void command;
      void args;
      const child = spawn(process.execPath, [fixture], {
        env: { ...process.env, FAKE_VOICE_DELAY: String(options.delay ?? 0) },
        stdio: ["pipe", "pipe", "ignore"],
      });
      children.push(child);
      return child as unknown as VoiceChild;
    });
  const player = new FakePlayer();
  const voice = new Voice({
    helper,
    espeakData: join(dir, "espeak-ng-data"),
    voice: join(dir, "voice.onnx"),
    spawn: spawnChild,
    player,
    map,
  });
  return { voice, player, children, dir };
};

const stopChildren = (children: ChildProcess[]): void => {
  for (const child of children) child.kill("SIGKILL");
};

describe("the voice helper's protocol", () => {
  it("reads lines and their PCM across any chunk boundary", () => {
    const pcm = new Uint8Array([0, 0, 0, 1]);
    const stream = new Uint8Array([
      ...Buffer.from("hˈaɪ\n"),
      ...Buffer.from("audio 4 22050\n"),
      ...pcm,
      ...Buffer.from("audio 2 16000\n"),
      9,
      8,
      ...Buffer.from("error nope\n"),
    ]);
    for (const size of [1, 2, 3, 5, 7, stream.length]) {
      const reader = new VoiceReader();
      const replies = [];
      for (let at = 0; at < stream.length; at += size) replies.push(...reader.push(stream.slice(at, at + size)));
      assert.equal(replies.length, 4, "chunks of " + String(size));
      assert.deepEqual(replies[0], { kind: "line", line: "hˈaɪ", bytes: new Uint8Array(0), rate: 0 });
      assert.equal(replies[1]?.kind, "audio");
      assert.deepEqual([...replies[1]!.bytes], [...pcm]);
      assert.equal(replies[1]?.rate, 22050);
      assert.deepEqual([...replies[2]!.bytes], [9, 8]);
      assert.equal(replies[2]?.rate, 16000);
      assert.deepEqual(replies[3], { kind: "line", line: "error nope", bytes: new Uint8Array(0), rate: 0 });
    }
  });
});

describe("the voice", () => {
  it("says the sentences in order with the accented ids", async () => {
    const made = makeVoice();
    try {
      assert.deepEqual(made.voice.status(), { ready: true, reason: "" });
      const sentences = ["hˈaɪ ˈælən.", "mˈɪstɚ tˈɛst."];
      await made.voice.say("Hi Alan. Mister test.");
      assert.equal(made.player.plays.length, 2);
      for (const [index, sentence] of sentences.entries()) {
        const expected = phonemeIds(brazilianAccent(sentence), map);
        const bytes = made.player.plays[index]?.bytes ?? new Uint8Array(0);
        assert.equal(bytes[0], expected.length & 0xff);
        assert.equal(bytes[1], expected[0]! & 0xff);
        assert.equal(bytes[2], expected[expected.length - 1]! & 0xff);
        assert.equal(bytes[3], (index + 1) & 0xff);
        assert.equal(made.player.plays[index]?.rate, 22050);
      }
      assert.deepEqual(made.voice.status(), { ready: true, reason: "" });
    } finally {
      stopChildren(made.children);
    }
  });

  it("replaces the first say with the second", async () => {
    const made = makeVoice({ delay: 60 });
    try {
      const first = made.voice.say("First.");
      await delay(15);
      const second = made.voice.say("Second.");
      await Promise.all([first, second]);
      // The first say never sent a speak: its two sentences never played.
      assert.equal(made.player.plays.length, 2);
      assert.deepEqual(made.player.plays.map((play) => play.bytes[3]), [1, 2]);
    } finally {
      stopChildren(made.children);
    }
  });

  it("stops what plays and what was queued", async () => {
    const made = makeVoice({ delay: 60 });
    try {
      const saying = made.voice.say("Stop this.");
      await delay(15);
      made.voice.stop();
      await saying;
      assert.equal(made.player.plays.length, 0);
      assert.ok(made.player.stops > 0);
    } finally {
      stopChildren(made.children);
    }
  });

  it("reports a missing voice file and says nothing", async () => {
    let spawned = 0;
    const made = makeVoice({ model: false, spawn: () => (spawned++, {} as VoiceChild) });
    try {
      assert.deepEqual(made.voice.status(), { ready: false, reason: "no voice file" });
      await made.voice.say("Nothing.");
      assert.equal(spawned, 0);
      assert.equal(made.player.plays.length, 0);
    } finally {
      stopChildren(made.children);
    }
  });

  it("reports a missing helper", async () => {
    const made = makeVoice();
    try {
      rmSync(made.voice.helper, { force: true });
      assert.deepEqual(made.voice.status(), { ready: false, reason: "no helper" });
    } finally {
      stopChildren(made.children);
    }
  });
});

describe("the PipeWire player", () => {
  it("asks pw-play for raw 16-bit mono at the voice's rate, and a dead player ends the sentence quietly", async () => {
  const calls: { command: string; args: string[] }[] = [];
  let errorListener: ((error: unknown) => void) | null = null;
  let exitListener: ((value?: unknown) => void) | null = null;
  const player = new PipeWirePlayer((command, args) => {
    calls.push({ command, args });
    return {
      stdin: {
        write: () => true,
        end: () => {
          errorListener?.(new Error("write EPIPE"));
        },
        on: (_event: "error", listener: (error: unknown) => void) => {
          errorListener = listener;
        },
      },
      stdout: null,
      kill: () => true,
      on: (event: "exit" | "error", listener: (value?: unknown) => void) => {
        if (event === "exit") exitListener = listener;
      },
    };
  });
  await player.play(new Uint8Array(4), 22050);
  assert.deepEqual(calls, [{ command: "pw-play", args: ["--raw", "--rate", "22050", "--channels", "1", "--format", "s16", "-"] }]);
  assert.equal(exitListener !== null, true);
});
});
