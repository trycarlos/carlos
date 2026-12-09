import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import music from "../src/controllers/music.js";
import player from "../src/controllers/player.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 6000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {string} label @returns {HTMLElement | null} */
const control = (label) => document.querySelector('carlos-app-music .music-control[aria-label="' + label + '"]');

/** @param {Element} element @returns {Element} */
const captureless = (element) => {
  if (element instanceof HTMLElement) {
    element.setPointerCapture = () => {};
    element.releasePointerCapture = () => {};
    element.hasPointerCapture = () => false;
  }
  return element;
};

/**
 * @param {EventTarget} target
 * @param {string} type
 * @param {{ x?: number, y?: number, id?: number }} [init]
 */
const point = (target, type, { x = 0, y = 0, id = 1 } = {}) =>
  target.dispatchEvent(new PointerEvent(type, {
    pointerId: id,
    clientX: x,
    clientY: y,
    button: 0,
    pointerType: "touch",
    bubbles: true,
    composed: true,
    cancelable: true,
  }));

const fakeAudio = () => {
  let paused = true;
  let currentTime = 0;
  const audio = {
    get paused() { return paused; },
    get currentTime() { return currentTime; },
    set currentTime(value) { currentTime = value; },
    get duration() { return 30; },
    src: "",
    pause() { paused = true; player.audioPlaying(false); },
    play() { paused = false; player.audioPlaying(true); return Promise.resolve(); },
    load() {},
    removeAttribute() { audio.src = ""; },
  };
  return /** @type {HTMLAudioElement} */ (/** @type {unknown} */ (audio));
};

describe("Music, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast" }, stores: demoStores() });
    system.width.value = 390;
    windows.open("music");
    await until(() => music.albums.value.length > 0 && player.hasTrack.value);
    await opened().settle();
  });

  after(async () => {
    await page?.stop();
  });

  it("plays and pauses from the player's button", async () => {
    player.useAudio(fakeAudio());
    player.playing.value = false;
    await opened().settle();
    const play = control("Play");
    assert.ok(play instanceof HTMLElement, "the player offers Play");
    play.click();
    await until(() => player.playing.value);
    await until(() => control("Pause") !== null);
    const pause = control("Pause");
    assert.ok(pause instanceof HTMLElement);
    pause.click();
    await until(() => !player.playing.value);
  });

  it("opens an album from the collection and plays its first track", async () => {
    music.setPlace("collection");
    await until(() => document.querySelector('carlos-app-music .music-album[data-album="exotica"]') !== null);
    const album = document.querySelector('carlos-app-music .music-album[data-album="exotica"]');
    assert.ok(album instanceof HTMLElement);
    album.click();
    await until(() => music.place.value === "now");
    await until(() => player.title.value === "Exotica" && player.hasTrack.value);
    assert.equal(player.album.value, "Exotica");
  });

  it("plays the next track when Next is pressed", async () => {
    music.selectAlbum("jazz-hop", false);
    await opened().settle();
    await until(() => player.title.value === "Pacing");
    const next = control("Next");
    assert.ok(next instanceof HTMLElement);
    next.click();
    await until(() => player.title.value === "Make It Good");
    assert.equal(player.title.value, "Make It Good");
  });

  it("goes to the previous track, wrapping at the start of the queue", async () => {
    music.selectAlbum("jazz-hop", false);
    await opened().settle();
    await until(() => player.title.value === "Pacing");
    const previous = control("Previous");
    assert.ok(previous instanceof HTMLElement);
    previous.click();
    await until(() => player.title.value !== "Pacing" && player.hasTrack.value);
    assert.equal(player.index, player.queue.length - 1);
  });

  it("turns shuffle and repeat on and off", async () => {
    player.setShuffle(false);
    player.setRepeat(false);
    await opened().settle();
    const shuffle = control("Shuffle");
    const repeat = control("Repeat");
    assert.ok(shuffle instanceof HTMLElement);
    assert.ok(repeat instanceof HTMLElement);
    shuffle.click();
    repeat.click();
    await until(() => player.shuffle.value && player.repeat.value);
    shuffle.click();
    repeat.click();
    await until(() => !player.shuffle.value && !player.repeat.value);
  });

  it("seeks on a press and follows a drag along the scrubber", async () => {
    player.useAudio(fakeAudio());
    music.selectAlbum("jazz-hop", false);
    await opened().settle();
    await until(() => player.duration.value > 0);
    const duration = player.duration.value;
    const bar = document.querySelector("carlos-app-music carlos-music-now-playing .music-progress");
    assert.ok(bar instanceof HTMLElement, "the player offers the scrubber");
    captureless(/** @type {Element} */ (document.querySelector("carlos-app-music carlos-music-now-playing")));
    const rect = bar.getBoundingClientRect();
    const y = rect.top + rect.height / 2;
    point(bar, "pointerdown", { x: rect.left + rect.width * 0.25, y, id: 3 });
    point(bar, "pointerup", { x: rect.left + rect.width * 0.25, y, id: 3 });
    await until(() => Math.abs(player.position.value / duration - 0.25) < 0.02);
    point(bar, "pointerdown", { x: rect.left + rect.width * 0.25, y, id: 4 });
    point(bar, "pointermove", { x: rect.left + rect.width * 0.75, y, id: 4 });
    point(bar, "pointerup", { x: rect.left + rect.width * 0.75, y, id: 4 });
    await until(() => Math.abs(player.position.value / duration - 0.75) < 0.02);
  });
});
