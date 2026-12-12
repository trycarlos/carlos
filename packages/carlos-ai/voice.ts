/**
 * @file Carlos's voice: English said with a Brazilian accent by a Brazilian Portuguese Piper voice
 * (Cadu). The sentence is phonemized as American English (espeak-ng's `en-us`), then every sound
 * English has and Portuguese lacks becomes the one a Brazilian says in its place, so the voice only
 * meets sounds it learned: θ and ð as t and d, æ as é, the schwa as the Portuguese unstressed a, the
 * English r as the tap (and as the "rr" at a word's start), h as the "rr", the flapped t and d as t
 * and d. Then the accent itself: a word ending in a stop gains an "i" ("set" is séti), and "ti" and
 * "di" become "tchi" and "dji". Tuned by ear with Alan on 2026-12-11; the cases in
 * test/fixtures/voice-golden.json are what he heard.
 */

/** English sounds as a Brazilian says them, in the order they are replaced (longer ones first). */
const SWAPS: ReadonlyArray<readonly [string, string]> = [
  ["oʊ", "o"],
  ["θ", "t"],
  ["ð", "d"],
  ["æ", "ɛ"],
  ["ɑ", "a"],
  ["ʌ", "a"],
  ["ə", "ɐ"],
  ["ɚɹ", "eɾ"],
  ["ɚ", "eɾ"],
  ["ɜːɹ", "ɛɾ"],
  ["ɜɹ", "ɛɾ"],
  ["ɜː", "ɛɾ"],
  ["ɜ", "ɛɾ"],
  ["ᵻ", "i"],
  ["j", "i"],
  ["h", "x"],
];

const STOPS = new Set(["t", "d", "k", "p", "b", "g"]);
const VOWELS = new Set(["a", "e", "i", "o", "u", "ɐ", "ɔ", "ɛ", "ɪ", "ʊ"]);
const PUNCTUATION = /[.,?!:]+$/;

/** One word's phonemes (as espeak-ng writes them for `en-us`), said as a Brazilian says them. */
export const brazilianWord = (american: string): string => {
  let word = american.replaceAll("ɾ", "t");
  if (word.startsWith("ɹ") || word.startsWith("ˈɹ")) word = word.replace("ɹ", "x");
  for (const [english, brazilian] of SWAPS) word = word.replaceAll(english, brazilian);
  word = word.replaceAll("ɹ", "ɾ");
  const tail = PUNCTUATION.exec(word)?.[0] ?? "";
  let core = word.slice(0, word.length - tail.length);
  const last = core.at(-1);
  if (last !== undefined && STOPS.has(last) && [...core].some((sound) => VOWELS.has(sound))) core += "i";
  core = core.replaceAll("ti", "tʃi").replaceAll("di", "dʒi");
  return core + tail;
};

/** A sentence's American phonemes, words parted by spaces, said with Carlos's accent. */
export const brazilianAccent = (american: string): string => american.split(" ").map(brazilianWord).join(" ");

/** A Piper voice's map from a phoneme to its ids (the `phoneme_id_map` of its `.onnx.json`). */
export type PhonemeIdMap = Readonly<Record<string, readonly number[]>>;

/**
 * The ids a Piper voice reads for a sentence's phonemes, as Piper makes them: the start, a pad, each
 * phoneme followed by a pad, the end. A phoneme the voice does not know is left out, as Piper does.
 */
export const phonemeIds = (phonemes: string, map: PhonemeIdMap): number[] => {
  const ids = [...(map["^"] ?? []), ...(map["_"] ?? [])];
  for (const phoneme of phonemes) {
    const known = map[phoneme];
    if (known === undefined) continue;
    ids.push(...known, ...(map["_"] ?? []));
  }
  ids.push(...(map["$"] ?? []));
  return ids;
};
