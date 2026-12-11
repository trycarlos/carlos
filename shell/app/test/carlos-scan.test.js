import assert from "node:assert/strict";
import test from "node:test";
import { startScan } from "../src/lib/carlos-scan.js";

const LINK =
  "carlos-pair:1?a=" +
  encodeURIComponent("http://192.168.1.5:8765") +
  "&k=" +
  "A".repeat(43) +
  "&s=" +
  "A".repeat(22) +
  "&n=Studio";

/**
 * A backend that answers the frames in order, then null.
 * @param {string[]} texts
 */
const fakeCall = (texts) => {
  const frames = texts.map((jpeg, index) => ({ seq: index + 1, jpeg }));
  const state = { started: 0, stopped: 0, asked: 0 };
  return {
    state,
    call: {
      scanStart() {
        state.started += 1;
      },
      /** @param {number} after */
      scanFrame(after) {
        state.asked += 1;
        return frames.find((frame) => frame.seq > after) ?? null;
      },
      scanStop() {
        state.stopped += 1;
      },
    },
  };
};

test("the loop stops at the first carlOS link and ignores other codes", async () => {
  const { call, state } = fakeCall(["https://example.com", "just some words", LINK]);
  /** @type {string[]} */
  const links = [];
  /** @type {{ url: string, seq: number }[]} */
  const frames = [];
  await startScan({
    call,
    decode: (jpeg) => jpeg,
    onFrame: (url, seq) => frames.push({ url, seq }),
    onLink: (link) => links.push(link),
  });
  assert.deepEqual(links, [LINK], "onLink is called once, with the link");
  assert.equal(state.stopped, 1, "scanStop is called once on success");
  assert.equal(state.started, 1);
  assert.equal(frames.length, 3, "every frame is offered for the preview");
  assert.equal(frames[0].url, "data:image/jpeg;base64,https://example.com");
});

test("aborting stops the scan and ends the loop", async () => {
  const { call, state } = fakeCall(["https://example.com", LINK]);
  const abort = new AbortController();
  await startScan({
    call,
    decode: (jpeg) => jpeg,
    onFrame: () => abort.abort(),
    signal: abort.signal,
  });
  assert.equal(state.stopped, 1, "scanStop is called once on abort");
});

test("an error stops the scan and rejects", async () => {
  const { call, state } = fakeCall(["https://example.com"]);
  await assert.rejects(
    startScan({
      call,
      decode: () => {
        throw new Error("the frame could not be read");
      },
    }),
    /could not be read/,
  );
  assert.equal(state.stopped, 1, "scanStop is called once on an error");
});
