import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { defineComponent } from "@lightstart/light";
import { open } from "../../../uri.js";
import delivery from "../controllers/delivery.js";
import { createAudioRecorder } from "../lib/recorder.js";

/** @import { Prop, Drill } from "../types.ts" */

/** @param {string} value */
const decode = (value) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const fmtClock = (/** @type {number} */ s) => {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, "0")}`;
};

export default defineComponent({
  tag: "delivery-drill",
  props: {
    id: "",
    _recorder: /** @type {Prop<Awaited<ReturnType<typeof createAudioRecorder>> | null>} */ (T.object({ reactive: false, defaultValue: null })),
    _timer: /** @type {Prop<ReturnType<typeof setTimeout> | undefined>} */ (T.object({ reactive: false })),
    _meter: /** @type {Prop<{ context: AudioContext, frame: number } | null>} */ (T.object({ reactive: false, defaultValue: null })),
    level: 0,
    uri: "",
    drill: /** @type {Prop<Drill | null>} */ (T.object({ attribute: false, defaultValue: null })),
    phase: "idle",
    elapsed: 0,
    error: "",
  },

  connected() {
    return this._load();
  },

  /** @param {{ changedProps: Map<string, unknown> }} args */
  updated({ changedProps }) {
    if (changedProps.has("id")) return this._load();
  },

  async _load() {
    this.drill = this.id ? await delivery.drill(decode(this.id)) : null;
  },

  disconnected() {
    this._recorder?.cancel();
    clearInterval(this._timer);
    this.stopMeter();
  },

  /** @param {MediaStream} stream */
  startMeter(stream) {
    this.stopMeter();
    const Context = globalThis.AudioContext;
    if (typeof Context !== "function") return;
    const context = new Context();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const meter = { context, frame: 0 };
    const tick = () => {
      analyser.getFloatTimeDomainData(samples);
      const rms = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
      this.level = Math.min(100, Math.round(rms * 400));
      meter.frame = requestAnimationFrame(tick);
    };
    meter.frame = requestAnimationFrame(tick);
    this._meter = meter;
  },

  stopMeter() {
    const meter = this._meter;
    if (!meter) return;
    cancelAnimationFrame(meter.frame);
    meter.context.close().catch(() => {});
    this._meter = null;
    this.level = 0;
  },

  async toggleRecord() {
    const drill = this.drill;
    if (!drill) return;
    if (this.phase === "recording" && this._recorder) {
      clearInterval(this._timer);
      this.stopMeter();
      this.phase = "processing";
      const durationSec = this.elapsed;
      const blob = await this._recorder.stop();
      const ext = this._recorder.ext;
      this._recorder = null;
      return this.finish(blob, ext, "mic", durationSec);
    }
    this.error = "";
    try {
      this._recorder = await createAudioRecorder();
    } catch (err) {
      this.error = err instanceof Error && err.name === "NotAllowedError" ? "Microphone permission denied." : err instanceof Error ? err.message : String(err);
      return;
    }
    this.elapsed = 0;
    this.phase = "recording";
    this.startMeter(this._recorder.stream);
    const startedAt = Date.now();
    this._timer = setInterval(() => (this.elapsed = (Date.now() - startedAt) / 1000), 250);
  },

  /** @param {Event} e */
  async onFile(e) {
    const file = /** @type {HTMLInputElement} */ (e.target).files?.[0];
    /** @type {HTMLInputElement} */ (e.target).value = "";
    if (!file || this.phase === "recording") return;
    this.phase = "processing";
    const ext = (file.name?.split(".").pop() || "webm").toLowerCase();
    await this.finish(file, ext, "import", 0);
  },

  /**
   * @param {Blob} blob
   * @param {string} ext
   * @param {string} source
   * @param {number} durationSec
   */
  async finish(blob, ext, source, durationSec) {
    const drill = this.drill;
    if (!drill) return;
    try {
      const id = await delivery.record({ blob, ext, drill, source, durationSec });
      this.phase = "idle";
      open(`delivery://take/${id}`);
    } catch (err) {
      this.error = err instanceof Error ? err.message : String(err);
      this.phase = "idle";
    }
  },

  render() {
    const drill = this.drill;
    if (!drill) return html`<div class="dl-place"><p class="dl-quiet">Drill not found.</p></div>`;
    const recording = this.phase === "recording";
    const busy = this.phase === "processing";
    const over = drill.targetDurationSec && this.elapsed > drill.targetDurationSec;
    return html`
      <div class="dl-place">
        <div class="dl-scroll">
          <section class="dl-hero">
            <div class="dl-hero-head">
              <div>
                <h1 class="dl-h1">${drill.title}</h1>
                <p class="dl-quiet">${drill.description} · target ${fmtClock(drill.targetDurationSec)}</p>
              </div>
              ${drill.scriptId
                ? html`<button type="button" class="dl-action ghost" @click=${() => open(`delivery://script/${drill.scriptId}`)}>Edit script</button>`
                : ""}
            </div>
            <p class="dl-script">${drill.script}</p>
            ${drill.tips?.length
              ? html`<ul class="dl-tips">${drill.tips.map((tip) => html`<li>${tip}</li>`)}</ul>`
              : null}
          </section>

          <section class="dl-recorder">
            <div class="dl-row">
              <button type="button" class="dl-record ${recording ? "on" : ""}" ?disabled=${busy} @click=${() => this.toggleRecord()}>
                <lc-icon name=${recording ? "square" : "mic"} size="16"></lc-icon>
                ${recording ? "Stop" : busy ? "Working…" : "Record"}
              </button>
              ${recording
                ? html`<span class="dl-clock ${over ? "over" : ""}">${fmtClock(this.elapsed)}</span>`
                : html`<label class="dl-action ghost file">
                    <input type="file" accept="audio/*,video/*" class="dl-hidden" @change=${(/** @type {Event} */ e) => this.onFile(e)} />
                    Import a recording
                  </label>`}
            </div>
            ${recording
              ? html`<div class="dl-meter"><span style=${"width:" + String(this.level) + "%"}></span></div>`
              : null}
            ${this.error ? html`<p class="dl-error" role="alert">${this.error}</p>` : null}
          </section>
        </div>
      </div>
    `;
  },
});
