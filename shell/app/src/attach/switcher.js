/**
 * @file The app switcher (phone only), a list of what is open: every open app twice, its own window
 * shrunk into a strip of cards that scrolls sideways, and a row in the list under it with what the
 * app is doing now and a close. The windows stay where they are in the page: only their transforms
 * and clips change, and an invisible hit layer above the strip takes the taps and swipes, so nothing
 * reaches the apps inside the cards. A tap on a card or a row goes to that app (it grows from its card
 * to the screen); a swipe up on a card, a swipe to the left on a row, or a close throws it away;
 * Close all closes every app; a tap on empty ground goes back to the latest; Home lets every card
 * fall and fade over Start. The foot says how much memory is in use, and each row what its app holds.
 */
import { animate, stagger } from "./motion.js";
import { CARD, cardX, formatMemory, memoryOf, memoryUse, stripWidth } from "../lib/switcher.js";

const BAR = 44;
const SWIPE_CLOSE = 0.35;
const ROW_CLOSE = 104;

/** @param {number} value */
const px = (value) => Math.round(value * 100) / 100 + "px";

/**
 * @typedef {import("../lib/switcher.js").LiveLine} LiveLine
 * @typedef {import("../../../contract.ts").ProcessMemoryReading} ProcessMemoryReading
 * @typedef {{ id: string, window: HTMLElement, hit: HTMLElement, row: HTMLElement, memory: HTMLElement, x: number }} Card
 * @typedef {{
 *   header: (open: number) => string,
 *   closeAll: string,
 *   close: string,
 *   closeApp: (name: string) => string,
 *   none: string,
 *   live: (line: LiveLine) => string,
 *   asleep: string,
 *   memory: (used: string, total: string) => string,
 *   memoryShort: string,
 * }} SwitcherWords
 * @typedef {{
 *   element: HTMLElement,
 *   area: () => HTMLElement,
 *   frameOf: (id: string) => HTMLElement | null,
 *   ordered: () => string[],
 *   focused: () => string | null,
 *   appName: (id: string) => string,
 *   appIcon: (id: string) => string,
 *   appIconView?: (id: string) => { image: string, glyph: string, text: string, color: string, ink: boolean } | null,
 *   live?: (id: string) => LiveLine,
 *   memory?: () => Promise<{ level: string, availableMiB: number, totalMiB: number } | null>,
 *   appMemory?: () => Promise<ProcessMemoryReading | null>,
 *   words?: SwitcherWords,
 *   focus: (id: string) => void,
 *   close: (id: string) => void,
 *   dismiss?: (options: { to?: string | null, home?: boolean }) => Promise<void>,
 *   openCount: () => number,
 * }} SwitcherDeps
 */

/** @type {SwitcherWords} */
const ENGLISH = {
  header: (open) => open + " open",
  closeAll: "Close all",
  close: "Close",
  closeApp: (name) => "Close " + name,
  none: "No apps open",
  live: (line) => line.text,
  asleep: "Asleep",
  memory: (used, total) => used + " GB of " + total + " GB in use",
  memoryShort: "Memory is short",
};

/**
 * @param {SwitcherDeps} deps
 */
export const attachSwitcher = (deps) => {
  const { element } = deps;
  const words = deps.words ?? ENGLISH;
  const liveOf = (/** @type {string} */ id) => deps.live?.(id) ?? { kind: "none", text: "", count: 0 };
  let shown = false;
  /** @type {Promise<void> | null} */
  let closing = null;
  /** @type {Card[]} */
  let cards = [];
  /** @type {string | null} */
  let front = null;
  /** @type {ProcessMemoryReading | null} */
  let appMemory = null;
  let memoryShort = false;
  /** @type {ReturnType<typeof setInterval> | null} */
  let memoryTimer = null;

  const hits = document.createElement("div");
  hits.className = "switcher-hits";
  hits.hidden = true;
  const strip = document.createElement("div");
  strip.className = "switcher-strip";
  const track = document.createElement("div");
  track.className = "switcher-strip-track";
  strip.append(track);
  hits.append(strip);
  document.body.append(hits);

  const margin = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--layout-margin")) || 16;

  const geometry = () => {
    const area = deps.area().getBoundingClientRect();
    const ground = element.getBoundingClientRect();
    return { scale: CARD.width / Math.max(1, area.width), dx: ground.left - area.left, dy: ground.top - area.top };
  };

  /**
   * The card's window: shrunk, placed in the strip, and cut to the card's picture.
   * @param {Card} card
   * @param {number} [lift]
   */
  const transformFor = (card, lift = 0) => {
    const { scale, dx, dy } = geometry();
    return "translate(" + px(dx + card.x - strip.scrollLeft) + ", " + px(dy + BAR + lift) + ") scale(" + scale + ")";
  };
  /** @param {Card} card */
  const clipFor = (card) => {
    const { scale } = geometry();
    return "inset(0px 0px " + px(Math.max(0, card.window.offsetHeight - CARD.height / scale)) + " 0px)";
  };

  /** @param {Card} card */
  const place = (card) => {
    card.window.style.transform = transformFor(card);
    card.window.style.clipPath = clipFor(card);
  };

  /**
   * An app's mark, as the rest of the shell draws it: its picture, glyph or letter on its colour.
   * @param {string} id
   * @param {string} extra
   */
  const markFor = (id, extra) => {
    const icon = document.createElement("span");
    icon.className = "app-icon " + extra + " " + deps.appIcon(id);
    const view = deps.appIconView?.(id) ?? null;
    if (view !== null && (view.image.length > 0 || view.glyph.length > 0 || view.text.length > 0)) {
      if (view.color.length > 0) icon.style.background = view.color;
      icon.style.color = view.ink ? "#15171c" : "#fff";
      if (view.image.length > 0) {
        const image = document.createElement("img");
        image.src = view.image;
        image.alt = "";
        icon.append(image);
      } else if (view.glyph.length > 0) {
        const glyph = document.createElement("lc-icon");
        glyph.setAttribute("name", "os-" + view.glyph);
        icon.append(glyph);
      } else icon.textContent = view.text;
    } else {
      const glyph = document.createElement("lc-icon");
      glyph.setAttribute("name", "os-app-" + deps.appIcon(id));
      icon.append(glyph);
    }
    return icon;
  };

  /** @param {string} name */
  const glyph = (name) => {
    const icon = document.createElement("lc-icon");
    icon.setAttribute("name", "os-" + name);
    return icon;
  };

  /**
   * The card's hit: the picture (with Asleep over a window that sleeps) and its name under it.
   * @param {string} id
   */
  const hitFor = (id) => {
    const name = deps.appName(id);
    const line = liveOf(id);
    const hit = document.createElement("div");
    hit.className = "switcher-card" + (id === front ? " selected" : "") + (line.kind === "asleep" ? " asleep" : "");
    hit.setAttribute("role", "button");
    hit.setAttribute("aria-label", name);
    hit.tabIndex = 0;
    const picture = document.createElement("div");
    picture.className = "switcher-card-picture";
    if (line.kind === "asleep") {
      const sleeping = document.createElement("span");
      sleeping.className = "switcher-card-asleep";
      sleeping.append(glyph("moon"), document.createTextNode(words.asleep));
      picture.append(sleeping);
    }
    const label = document.createElement("div");
    label.className = "switcher-card-label";
    const text = document.createElement("span");
    text.textContent = name;
    label.append(markFor(id, "tiny"), text);
    hit.append(picture, label);
    hit.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        void request({ to: id });
      }
    });
    return hit;
  };

  /**
   * The app's row: its mark, its name, what it is doing now, and close; a swipe to the left uncovers
   * Close behind it.
   * @param {string} id
   */
  const rowFor = (id) => {
    const name = deps.appName(id);
    const line = liveOf(id);
    const wrap = document.createElement("div");
    wrap.className = "switcher-row-wrap";
    wrap.dataset["app"] = id;
    const behind = document.createElement("div");
    behind.className = "switcher-row-closing";
    behind.textContent = words.close;
    behind.setAttribute("aria-hidden", "true");
    const row = document.createElement("div");
    row.className = "switcher-row" + (id === front ? " selected" : "");
    row.setAttribute("role", "button");
    row.tabIndex = 0;
    const said = words.live(line);
    row.setAttribute("aria-label", said.length > 0 ? name + ", " + said : name);
    const text = document.createElement("div");
    text.className = "switcher-row-text";
    const title = document.createElement("div");
    title.className = "switcher-row-name";
    title.textContent = name;
    text.append(title);
    if (said.length > 0) {
      const live = document.createElement("div");
      live.className = "switcher-row-live " + line.kind;
      if (line.kind === "asleep") live.append(glyph("moon"));
      if (line.kind === "playing") {
        const dot = document.createElement("span");
        dot.className = "switcher-row-dot";
        live.append(dot);
      }
      const phrase = document.createElement("span");
      phrase.textContent = said;
      live.append(phrase);
      text.append(live);
    }
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "switcher-row-close";
    closeButton.setAttribute("aria-label", words.closeApp(name));
    closeButton.append(glyph("x"));
    closeButton.addEventListener("click", (event) => {
      event.stopPropagation();
      throwAway(id);
    });
    const memory = document.createElement("span");
    memory.className = "switcher-row-memory";
    memory.setAttribute("aria-hidden", "true");
    row.append(markFor(id, "row"), text, memory, closeButton);
    row.addEventListener("keydown", (event) => {
      if (event.target === row && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        void request({ to: id });
      }
    });
    wrap.append(behind, row);
    followRowSwipes(id, row);
    return wrap;
  };

  /**
   * A card follows a finger going up (the strip itself scrolls sideways, with the browser's own pan);
   * let go high enough, or fast, and the app is closed. A tap goes to it.
   * @param {Card} card
   */
  const followCardSwipes = (card) => {
    /** @type {{ id: number, x: number, y: number, rising: boolean, gone: boolean, lastY: number, lastT: number, velocity: number } | null} */
    let start = null;
    card.hit.addEventListener("pointerdown", (event) => {
      start = { id: event.pointerId, x: event.clientX, y: event.clientY, rising: false, gone: false, lastY: event.clientY, lastT: event.timeStamp, velocity: 0 };
    });
    card.hit.addEventListener("pointermove", (event) => {
      if (start === null || event.pointerId !== start.id) return;
      const rise = Math.max(0, start.y - event.clientY);
      const across = Math.abs(event.clientX - start.x);
      if (!start.rising) {
        if (across > 8) start.gone = true;
        if (start.gone || rise < 8 || rise < across) return;
        start.rising = true;
        card.hit.setPointerCapture(event.pointerId);
      }
      start.velocity = (start.lastY - event.clientY) / Math.max(1, event.timeStamp - start.lastT);
      start.lastY = event.clientY;
      start.lastT = event.timeStamp;
      card.window.style.transform = transformFor(card, -rise);
      card.hit.style.transform = "translateY(" + px(-rise) + ")";
      card.window.style.opacity = String(1 - Math.min(0.6, rise / (CARD.height * 1.5)));
    });
    /** @param {PointerEvent} event */
    const end = (event) => {
      if (start === null || event.pointerId !== start.id) return;
      const begun = start;
      start = null;
      if (!begun.rising) {
        if (event.type === "pointerup" && !begun.gone) void request({ to: card.id });
        return;
      }
      const rise = Math.max(0, begun.y - event.clientY);
      if (event.type === "pointerup" && (rise > CARD.height * SWIPE_CLOSE || begun.velocity > 0.8)) {
        throwAway(card.id, rise);
        return;
      }
      const from = card.window.style.transform;
      const faded = card.window.style.opacity || "1";
      place(card);
      card.window.style.opacity = "1";
      card.hit.style.transform = "";
      animate(card.window, [{ transform: from, opacity: faded }, { transform: card.window.style.transform, opacity: 1 }], { easing: "spring:snappy", fill: "backwards" });
    };
    card.hit.addEventListener("pointerup", end);
    card.hit.addEventListener("pointercancel", end);
  };

  /**
   * A row follows a finger going left (the list scrolls up and down with the browser's own pan);
   * let go past Close and the app is closed. A tap goes to it.
   * @param {string} id
   * @param {HTMLElement} row
   */
  const followRowSwipes = (id, row) => {
    /** @type {{ id: number, x: number, y: number, sliding: boolean, gone: boolean } | null} */
    let start = null;
    row.addEventListener("pointerdown", (event) => {
      if (event.target instanceof Element && event.target.closest(".switcher-row-close") !== null) return;
      start = { id: event.pointerId, x: event.clientX, y: event.clientY, sliding: false, gone: false };
    });
    row.addEventListener("pointermove", (event) => {
      if (start === null || event.pointerId !== start.id) return;
      const left = Math.max(0, start.x - event.clientX);
      const down = Math.abs(event.clientY - start.y);
      if (!start.sliding) {
        if (down > 8) start.gone = true;
        if (start.gone || left < 8 || left < down) return;
        start.sliding = true;
        row.setPointerCapture(event.pointerId);
      }
      row.style.transform = "translateX(" + px(-left) + ")";
    });
    /** @param {PointerEvent} event */
    const end = (event) => {
      if (start === null || event.pointerId !== start.id) return;
      const begun = start;
      start = null;
      if (!begun.sliding) {
        if (event.type === "pointerup" && !begun.gone) void request({ to: id });
        return;
      }
      const left = Math.max(0, begun.x - event.clientX);
      if (event.type === "pointerup" && left > ROW_CLOSE * 0.8) {
        throwAway(id);
        return;
      }
      const from = row.style.transform;
      row.style.transform = "";
      animate(row, [{ transform: from }, { transform: "none" }], { easing: "spring:snappy" });
    };
    row.addEventListener("pointerup", end);
    row.addEventListener("pointercancel", end);
  };

  /**
   * @param {Card} card
   * @param {boolean} on
   */
  const reveal = (card, on) => card.window.classList.toggle("switcher-shown", on);

  /** @param {Card} card */
  const release = (card) => {
    reveal(card, false);
    card.window.style.transform = "";
    card.window.style.transformOrigin = "";
    card.window.style.clipPath = "";
    card.window.style.opacity = "";
    for (const animation of card.window.getAnimations()) animation.cancel();
  };

  const foot = () => {
    const box = document.createElement("div");
    box.className = "switcher-foot";
    const memory = deps.memory?.();
    if (memory === undefined) return box;
    memory.then((value) => {
      const use = value === null ? null : memoryUse(value);
      if (use === null || !box.isConnected) return;
      const text = document.createElement("div");
      text.className = "switcher-memory";
      text.textContent = value !== null && value.level !== "ok" ? words.memory(use.used, use.total) + " · " + words.memoryShort : words.memory(use.used, use.total);
      const meter = document.createElement("div");
      meter.className = "switcher-meter" + (value !== null && value.level !== "ok" ? " short" : "");
      const fill = document.createElement("i");
      fill.style.width = Math.round(use.share * 1000) / 10 + "%";
      meter.append(fill);
      box.append(text, meter);
    }, () => {});
    return box;
  };

  /** Each row's figure: its site's processes, or the Browser's tabs; crimson when it is the largest and memory is short. */
  const showMemory = () => {
    let largest = 0;
    /** @type {Map<string, number | null>} */
    const values = new Map();
    for (const card of cards) {
      const pss = liveOf(card.id).kind === "asleep" ? null : memoryOf(appMemory, card.id);
      values.set(card.id, pss);
      if (pss !== null && pss > largest) largest = pss;
    }
    for (const card of cards) {
      const pss = values.get(card.id) ?? null;
      card.memory.textContent = formatMemory(pss);
      card.memory.classList.toggle("short", memoryShort && pss !== null && pss === largest && largest > 0);
    }
  };

  /** Ask for the open apps' memory and the machine's, then show what each row holds. */
  const refreshAppMemory = async () => {
    try {
      const apps = deps.appMemory === undefined ? null : await deps.appMemory();
      const machine = deps.memory === undefined ? null : await deps.memory();
      if (!shown) return;
      appMemory = apps ?? null;
      memoryShort = machine !== null && typeof machine.level === "string" && machine.level !== "ok";
      showMemory();
    } catch {
      // No reading this time; the next one, five seconds on, tries again.
    }
  };

  const stopMemory = () => {
    if (memoryTimer !== null) clearInterval(memoryTimer);
    memoryTimer = null;
  };

  /** Ask once now, then every five seconds while the switcher stays open; never otherwise. */
  const startMemory = () => {
    stopMemory();
    if (deps.appMemory === undefined) return;
    void refreshAppMemory();
    memoryTimer = setInterval(() => void refreshAppMemory(), 5000);
  };

  const render = () => {
    const ids = deps.ordered().filter((id) => deps.frameOf(id) !== null);
    for (const card of cards) reveal(card, false);
    track.replaceChildren();
    if (ids.length === 0) {
      cards = [];
      const empty = document.createElement("p");
      empty.className = "switcher-empty";
      empty.textContent = words.none;
      element.replaceChildren(empty);
      return;
    }
    const top = document.createElement("div");
    top.className = "switcher-top";
    const count = document.createElement("span");
    count.className = "switcher-count";
    count.textContent = words.header(ids.length);
    const all = document.createElement("button");
    all.type = "button";
    all.className = "switcher-close-all";
    all.append(glyph("trash"), document.createTextNode(words.closeAll));
    all.addEventListener("click", (event) => {
      event.stopPropagation();
      closeAll();
    });
    top.append(count, all);
    const room = document.createElement("div");
    room.className = "switcher-strip-room";
    const list = document.createElement("div");
    list.className = "switcher-list";
    const m = margin();
    track.style.width = px(stripWidth(ids.length, m));
    cards = ids.map((id, index) => {
      const window = /** @type {HTMLElement} */ (deps.frameOf(id));
      const row = rowFor(id);
      const card = { id, window, hit: hitFor(id), row, memory: /** @type {HTMLElement} */ (row.querySelector(".switcher-row-memory")), x: cardX(index, m) };
      card.hit.style.left = px(card.x);
      reveal(card, true);
      window.style.transformOrigin = "0 0";
      place(card);
      followCardSwipes(card);
      track.append(card.hit);
      list.append(card.row);
      return card;
    });
    element.replaceChildren(top, room, list, foot());
    showMemory();
  };

  const onScroll = () => {
    if (!shown) return;
    for (const card of cards) card.window.style.transform = transformFor(card);
  };
  strip.addEventListener("scroll", onScroll, { passive: true });

  const open = () => {
    if (shown || closing !== null) return;
    front = deps.focused();
    shown = true;
    element.hidden = false;
    hits.hidden = false;
    document.body.classList.add("switching");
    strip.scrollLeft = 0;
    render();
    startMemory();
    if (cards.length === 0) return;
    animate(element, [{ opacity: 0 }, { opacity: 1 }], { duration: "enter", easing: "ease" });
    let rising = 0;
    for (const card of cards) {
      const to = card.window.style.transform;
      const cut = card.window.style.clipPath;
      if (card.id === front) animate(card.window, [{ transform: "translate(0px, 0px) scale(1)", clipPath: "inset(0px 0px 0px 0px)" }, { transform: to, clipPath: cut }], { easing: "spring:smooth", fill: "backwards" });
      else animate(card.window, [{ transform: to + " translateY(120px)", opacity: 0 }, { transform: to, opacity: 1 }], { easing: "spring:smooth", delay: 40 + rising++ * 20, fill: "backwards" });
    }
    stagger(cards.map((card) => card.row), [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: "enter", delay: 60 });
    stagger(cards.map((card) => /** @type {Element} */ (card.hit.lastElementChild)), [{ opacity: 0 }, { opacity: 1 }], { duration: "enter", delay: 80 });
  };

  const tidy = () => {
    stopMemory();
    appMemory = null;
    memoryShort = false;
    for (const card of cards) release(card);
    cards = [];
    track.replaceChildren();
    hits.hidden = true;
    element.hidden = true;
    element.replaceChildren();
    document.body.classList.remove("switching");
  };

  /**
   * Put the switcher away: `to` an app, back to the most recent one when none is named, or `home`.
   * @param {{ to?: string | null, home?: boolean }} [options]
   * @returns {Promise<void>}
   */
  const close = ({ to = null, home = false } = {}) => {
    if (!shown) return closing ?? Promise.resolve();
    shown = false;
    stopMemory();
    const chosen = home ? null : cards.find((card) => card.id === to) ?? cards[0] ?? null;
    if (chosen !== null) deps.focus(chosen.id);
    const moves = [animate(element, [{ opacity: 1 }, { opacity: 0 }], { duration: "leave", easing: "ease-in" })];
    for (const card of cards) {
      const from = card.window.style.transform;
      const cut = card.window.style.clipPath;
      if (card === chosen) {
        card.window.style.transform = "translate(0px, 0px) scale(1)";
        card.window.style.clipPath = "inset(0px 0px 0px 0px)";
        moves.push(animate(card.window, [{ transform: from, clipPath: cut }, { transform: "translate(0px, 0px) scale(1)", clipPath: "inset(0px 0px 0px 0px)" }], { easing: "spring:smooth" }));
      } else moves.push(animate(card.window, [{ transform: from, opacity: 1 }, { transform: from + " translateY(40px)", opacity: 0 }], { duration: "leave", easing: "ease-in" }));
      moves.push(animate(card.hit, [{ opacity: 1 }, { opacity: 0 }], { duration: "leave", easing: "ease-in" }));
    }
    closing = Promise.all(moves.map((move) => move.finished.catch(() => null))).then(() => {
      closing = null;
      tidy();
    });
    return closing;
  };

  /**
   * Leave through the controller when there is one, so its state and Back follow.
   * @param {{ to?: string | null, home?: boolean }} options
   */
  const request = (options) => (deps.dismiss !== undefined ? deps.dismiss(options) : close(options));

  /**
   * Close one app: its card goes up and out, its row folds away, and the others close the gap.
   * @param {string} id
   * @param {number} [rise]
   */
  const throwAway = (id, rise = 0) => {
    const card = cards.find((entry) => entry.id === id);
    if (card === undefined) return;
    const from = transformFor(card, -rise);
    const gone = transformFor(card, -(BAR + CARD.height + 40));
    const out = animate(card.window, [{ transform: from, opacity: card.window.style.opacity || 1 }, { transform: gone, opacity: 0 }], { duration: "leave", easing: "ease-in" });
    animate(card.hit, [{ opacity: 1 }, { opacity: 0 }], { duration: "leave", easing: "ease-in" });
    const height = card.row.getBoundingClientRect().height;
    animate(card.row, [{ height: px(height), opacity: 1 }, { height: "0px", opacity: 0 }], { duration: "leave", easing: "ease-in", fill: "forwards" });
    out.finished.then(() => {
      const before = new Map(cards.filter((entry) => entry !== card).map((entry) => [entry.id, entry.window.style.transform]));
      release(card);
      out.cancel();
      deps.close(id);
      if (!shown) return;
      if (deps.openCount() === 0) {
        void request({ home: true });
        return;
      }
      requestAnimationFrame(() => {
        render();
        for (const entry of cards) {
          const was = before.get(entry.id);
          if (was !== undefined && was !== entry.window.style.transform)
            animate(entry.window, [{ transform: was }, { transform: entry.window.style.transform }], { easing: "spring:snappy", fill: "backwards" });
        }
      });
    }, () => {});
  };

  const closeAll = () => {
    const leaving = [...cards];
    const moves = leaving.flatMap((card) => [
      animate(card.window, [{ opacity: 1 }, { opacity: 0 }], { duration: "leave", easing: "ease-in", fill: "forwards" }),
      animate(card.hit, [{ opacity: 1 }, { opacity: 0 }], { duration: "leave", easing: "ease-in", fill: "forwards" }),
      animate(card.row, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-24px)" }], { duration: "leave", easing: "ease-in", fill: "forwards" }),
    ]);
    void Promise.all(moves.map((move) => move.finished.catch(() => null))).then(() => {
      for (const card of leaving) {
        release(card);
        deps.close(card.id);
      }
      void request({ home: true });
    });
  };

  /** Empty ground: the switcher's own, the strip's, under the list, the foot. @param {EventTarget | null} target */
  const ground = (target) => target === element || target === strip || target === track || (target instanceof Element && target.matches(".switcher-top, .switcher-strip-room, .switcher-list, .switcher-foot"));
  /** @param {Event} event */
  const onClick = (event) => {
    if (shown && ground(event.target)) void request({});
  };
  element.addEventListener("click", onClick);
  strip.addEventListener("click", onClick);

  return {
    open,
    close,
    isOpen: () => shown,
    dispose: () => {
      stopMemory();
      strip.removeEventListener("scroll", onScroll);
      strip.removeEventListener("click", onClick);
      element.removeEventListener("click", onClick);
      hits.remove();
    },
  };
};
