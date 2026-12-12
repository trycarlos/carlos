/**
 * @file Carlos's accent against what Alan heard: each case is a sentence's American phonemes, the
 * Brazilian phonemes the tuned Python rules made of them, and the ids Piper's Cadu voice read.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { brazilianAccent, brazilianWord, phonemeIds, type PhonemeIdMap } from "../voice.ts";

interface GoldenCase {
  text: string;
  american: string;
  brazilian: string;
  ids: number[];
}

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL("./fixtures/" + name, import.meta.url), "utf8"));
const cases = fixture("voice-golden.json") as GoldenCase[];
const cadu = fixture("cadu-phoneme-ids.json") as PhonemeIdMap;

describe("Carlos's accent", () => {
  it("says every tuned sentence as Alan heard it", () => {
    assert.ok(cases.length >= 10);
    for (const golden of cases) assert.equal(brazilianAccent(golden.american), golden.brazilian, golden.text);
  });

  it("gives Piper's Cadu voice the same ids", () => {
    for (const golden of cases) assert.deepEqual(phonemeIds(golden.brazilian, cadu), golden.ids, golden.text);
  });

  it("keeps the word I as English says it", () => {
    assert.equal(brazilianWord("aɪ"), "aɪ");
  });

  it("says a final stop with its Brazilian i, and ti as tchi", () => {
    assert.equal(brazilianWord("sˈɛt"), "sˈɛtʃi");
    assert.equal(brazilianWord("klˈɑːk"), "klˈaːki");
  });

  it("gives the flapped t its t back and the r-coloured vowel its r", () => {
    assert.equal(brazilianWord("fˈɔːɹɾi"), "fˈɔːɾtʃi");
    assert.equal(brazilianWord("θˈɜːɾi"), "tˈɛɾtʃi");
  });

  it("leaves out a phoneme the voice does not know", () => {
    assert.deepEqual(phonemeIds("a☃", { "^": [1], _: [0], $: [2], a: [14] }), [1, 0, 14, 0, 2]);
  });
});
