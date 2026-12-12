import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { CarlosSpeech } from "../src/lib/carlos-speech.js";

beforeEach(() => {
  try {
    globalThis.localStorage?.clear();
  } catch {}
});

/**
 * A fake backend voice, remembering what it was asked.
 * @param {{ ready: boolean, reason: string }} status
 * @returns {{ call: { say: (text: string) => unknown, sayStop: () => unknown, voiceStatus: () => { ready: boolean, reason: string } }, said: string[], stops: number, status_asks: number }}
 */
const fakeVoice = (status) => {
  /** @type {string[]} */
  const said = [];
  const calls = {
    said,
    stops: 0,
    status_asks: 0,
    call: {
      say: (/** @type {string} */ text) => {
        said.push(text);
      },
      sayStop: () => {
        calls.stops += 1;
      },
      voiceStatus: () => {
        calls.status_asks += 1;
        return status;
      },
    },
  };
  return calls;
};

test("speaking on and ready says the text once and asks the voice once", async () => {
  const voice = fakeVoice({ ready: true, reason: "" });
  const speech = new CarlosSpeech({ call: voice.call });
  await speech.sayAnswer("Brightness is 40%.");
  await speech.sayAnswer("Again.");
  assert.deepEqual(voice.said, ["Brightness is 40%.", "Again."]);
  assert.equal(voice.status_asks, 1);
});

test("speaking off says nothing", async () => {
  const voice = fakeVoice({ ready: true, reason: "" });
  const speech = new CarlosSpeech({ call: voice.call });
  speech.setSpeaks(false);
  await speech.sayAnswer("Brightness is 40%.");
  assert.deepEqual(voice.said, []);
  assert.equal(voice.status_asks, 0);
});

test("a voice that is not ready says nothing and keeps the reason", async () => {
  const voice = fakeVoice({ ready: false, reason: "the phone has no voice" });
  const speech = new CarlosSpeech({ call: voice.call });
  await speech.sayAnswer("Brightness is 40%.");
  assert.deepEqual(voice.said, []);
  assert.equal(speech.ready.value, false);
  assert.equal(speech.reason.value, "the phone has no voice");
});

test("turning speaking on asks the voice again", async () => {
  const voice = fakeVoice({ ready: true, reason: "" });
  const speech = new CarlosSpeech({ call: voice.call });
  await speech.refresh();
  speech.setSpeaks(false);
  speech.setSpeaks(true);
  await Promise.resolve();
  assert.equal(voice.status_asks, 2);
});

test("stop stops the voice", () => {
  const voice = fakeVoice({ ready: true, reason: "" });
  const speech = new CarlosSpeech({ call: voice.call });
  speech.stop();
  assert.equal(voice.stops, 1);
});
