/**
 * @file Word suggestions for the keyboard: Portuguese and English by frequency (keyboard/words-*.txt,
 * CC BY-SA 4.0, see keyboard/NOTICE.md) and the person's own words as they type them. A prefix
 * matches without its accents ("nao" finds "não"), so a missing accent is suggested back, and put
 * back at the space where the letters typed are no word themselves (`accented`).
 */

/**
 * @typedef {{ getItem: (key: string) => string | null, setItem: (key: string, value: string) => void }} Store
 * @typedef {{ storage?: Store | null, fetchText?: (url: string) => Promise<string>, lists?: string[] }} SuggestOptions
 * @typedef {[string, string, string]} Offers
 */

/** Portuguese first: English words count 0.6 of a Portuguese word as frequent. @type {ReadonlyArray<{ url: string, weight: number }>} */
const LISTS = [
  { url: "keyboard/words-pt.txt", weight: 1 },
  { url: "keyboard/words-en.txt", weight: 0.6 },
];
const OWN_KEY = "carlos.keyboard.words";
const OWN_MAX = 2000;
/** How much commoner an accented word must be than its letters typed bare for the space to put its accents back. */
export const ACCENT_ODDS = 20;

/**
 * Without accents and in lower case: what a prefix is compared on.
 * @param {string} word
 * @returns {string}
 */
export const plain = (word) => word.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/**
 * The words the strip offers for what is being typed.
 * @param {SuggestOptions} [options]
 */
export const createSuggest = (options = {}) => {
  const storage = options.storage ?? null;
  const fetchText = options.fetchText ?? ((url) => (typeof fetch === "function"
    ? fetch(url).then((response) => (response.ok ? response.text() : ""), () => "")
    : Promise.resolve("")));
  /** Sorted by their plain form: [plain, word, score]. A word in both lists keeps its best score. @type {Array<[string, string, number]>} */
  let entries = [];
  /** @type {Promise<void> | null} */
  let loading = null;
  /** @type {Record<string, number>} */
  let own = {};
  try {
    const saved = /** @type {unknown} */ (JSON.parse(storage?.getItem(OWN_KEY) ?? "{}"));
    if (saved !== null && typeof saved === "object") own = /** @type {Record<string, number>} */ (saved);
  } catch {
    own = {};
  }

  const load = () => {
    if (loading !== null) return loading;
    // A layout keyboard's own lists (one word a line, most frequent first) in place of carlOS's.
    const given = options.lists !== undefined && options.lists.length > 0 ? options.lists : null;
    const weights = given !== null ? given.map((_, i) => (i === 0 ? 1 : 0.6)) : LISTS.map((list) => list.weight);
    loading = (given !== null ? Promise.resolve(given) : Promise.all(LISTS.map((list) => fetchText(list.url)))).then((texts) => {
      /** @type {Map<string, number>} */
      const best = new Map();
      texts.forEach((text, list) => {
        const weight = weights[list] ?? 0.6;
        const words = text.split("\n");
        for (let rank = 0; rank < words.length; rank++) {
          const word = words[rank];
          if (word.length < 2) continue;
          const score = weight / (rank + 20);
          if (!best.has(word) || /** @type {number} */ (best.get(word)) < score) best.set(word, score);
        }
      });
      entries = [...best].map(([word, score]) => [plain(word), word, score]);
      entries.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[2] - b[2]));
    });
    return loading;
  };

  /**
   * The first entry whose plain form is not before the prefix.
   * @param {string} prefix
   * @returns {number}
   */
  const lowerBound = (prefix) => {
    let lo = 0;
    let hi = entries.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (entries[mid][0] < prefix) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  /**
   * @param {string} word
   * @returns {number}
   */
  const ownScore = (word) => {
    const count = own[word];
    return typeof count === "number" ? Math.min(count, 20) * 0.0005 : 0;
  };

  /**
   * @param {string} word
   * @param {string} typed
   * @returns {string}
   */
  const shaped = (word, typed) => {
    if (typed.length > 1 && typed === typed.toUpperCase()) return word.toUpperCase();
    if (typed[0] !== typed[0].toLowerCase()) return word[0].toUpperCase() + word.slice(1);
    return word;
  };

  /**
   * Three words for what is being typed: [left, middle, right], the middle the likeliest (often
   * the typed word itself, with its accents put back), the left the letters as typed when they
   * differ from it. Empty strings where there is nothing to say.
   * @param {string} typed
   * @returns {Offers}
   */
  const suggest = (typed) => {
    if (typed.length === 0) return ["", "", ""];
    const prefix = plain(typed);
    /** @type {Map<string, number>} */
    const found = new Map();
    /** @param {string} word @param {number} score */
    const add = (word, score) => {
      if (!found.has(word) || /** @type {number} */ (found.get(word)) < score) found.set(word, score);
    };
    for (let i = lowerBound(prefix); i < entries.length && entries[i][0].startsWith(prefix); i++) {
      const [form, word, score] = entries[i];
      add(word, (score + ownScore(word)) * (form === prefix ? 3 : 1));
    }
    for (const word of Object.keys(own))
      if (plain(word).startsWith(prefix)) add(word, ownScore(word) * (plain(word) === prefix ? 3 : 1));

    /** @type {Map<string, Array<[string, number]>>} */
    const kept = new Map();
    for (const [word, score] of [...found].sort((a, b) => b[1] - a[1])) {
      const form = plain(word);
      const first = kept.get(form);
      if (first === undefined) kept.set(form, [[word, score]]);
      else if (score >= first[0][1] / 4) first.push([word, score]);
    }
    const ranked = [...kept.values()]
      .flat()
      .sort((a, b) => b[1] - a[1])
      .map(([word]) => shaped(word, typed));
    if (ranked.length === 0) return ["", typed, ""];
    const best = ranked[0];
    const literal = best !== "" && best !== typed ? typed : "";
    const rest = ranked.filter((word) => word !== best && word !== literal);
    return [literal || rest[1] || "", best, rest[0] || ""];
  };

  /**
   * The typed word with its accents put back ("nao" to "não", "voce" to "você"), in the case it was
   * typed in, where the accented word is far the more common (ACCENT_ODDS times or more: the lists,
   * taken from what people write, have "nao" too, but "esta" and "está", "e" and "é" are both
   * words and both common); null when it has accents already, is one of the person's own, or has no
   * accented form that much commoner.
   * @param {string} typed
   * @returns {string | null}
   */
  const accented = (typed) => {
    const key = typed.toLowerCase();
    if (key.length < 2 || plain(key) !== key || typeof own[key] === "number") return null;
    /** @type {string | null} */
    let best = null;
    let bestScore = 0;
    let literal = 0;
    for (let i = lowerBound(key); i < entries.length && entries[i][0] === key; i++) {
      const [, word, score] = entries[i];
      if (word === key) literal = score;
      else if (score > bestScore) {
        best = word;
        bestScore = score;
      }
    }
    return best !== null && bestScore >= literal * ACCENT_ODDS ? shaped(best, typed) : null;
  };

  /**
   * A word typed whole (letters only, two or more): it counts as the person's own from now on.
   * @param {string} word
   */
  const learn = (word) => {
    const key = word.toLowerCase();
    if (key.length < 2 || !/^[a-zà-ÿ']+$/.test(key)) return;
    own[key] = (typeof own[key] === "number" ? own[key] : 0) + 1;
    const keys = Object.keys(own);
    if (keys.length > OWN_MAX) {
      keys.sort((a, b) => own[a] - own[b]);
      for (const old of keys.slice(0, keys.length - OWN_MAX)) delete own[old];
    }
    try {
      storage?.setItem(OWN_KEY, JSON.stringify(own));
    } catch {
    }
  };

  return { load, suggest, learn, accented };
};
