/**
 * @file Carlos's microphone: records while the mustache is held and transcribes with
 * `@lightstart/stt` when the finger lifts. The face owns this, so the controller never touches the
 * page; it only asks for `start`, `stop` (a Blob) and the words.
 */
import { prepare, transcribe } from "@lightstart/stt";

/** @typedef {{ prepare(): Promise<unknown>, start(): Promise<void>, stop(): Promise<Blob | null>, cancel(): Promise<void>, transcribe(blob: Blob, language: string): Promise<string> }} Voice */

/** Whether the page can record at all. @returns {boolean} */
const canRecord = () => typeof MediaRecorder !== "undefined" && typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia !== undefined;

/**
 * A recorder for one hold at a time.
 * @returns {Voice}
 */
export const createVoice = () => {
  /** @type {MediaStream | null} */
  let stream = null;
  /** @type {MediaRecorder | null} */
  let recorder = null;
  /** @type {Blob[]} */
  let chunks = [];
  /** @type {Promise<unknown> | null} */
  let prepared = null;

  const release = () => {
    if (stream !== null) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
    }
    recorder = null;
    chunks = [];
  };

  return {
    prepare() {
      if (prepared === null)
        prepared = prepare().catch((error) => {
          prepared = null;
          throw error;
        });
      return prepared;
    },

    async start() {
      if (!canRecord()) throw new Error("no microphone");
      if (recorder !== null) return;
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.start();
    },

    stop() {
      const current = recorder;
      if (current === null) {
        release();
        return Promise.resolve(null);
      }
      recorder = null;
      return new Promise((resolve) => {
        current.onstop = () => {
          const type = current.mimeType.length > 0 ? current.mimeType : "audio/webm";
          const blob = new Blob(chunks, { type });
          const empty = blob.size === 0;
          release();
          resolve(empty ? null : blob);
        };
        try {
          current.stop();
        } catch {
          release();
          resolve(null);
        }
      });
    },

    async cancel() {
      await this.stop();
    },

    async transcribe(blob, language) {
      const result = await transcribe(blob, { language });
      return result.text;
    },
  };
};
