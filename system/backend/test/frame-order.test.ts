import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ChromiumFrames } from "../engine/chromium/frames.ts";
import type { Cdp } from "../engine/chromium/cdp.ts";

/** A connection that answers a frame's tag at once, as Chromium does even while the frame is paused. */
class FakeCdp {
  sent: string[] = [];
  private listeners = new Map<string, (params: Record<string, unknown>, from?: string) => void>();

  on(event: string, listener: (params: Record<string, unknown>, from?: string) => void): void {
    this.listeners.set(event, listener);
  }

  emit(event: string, params: Record<string, unknown>): void {
    this.listeners.get(event)?.(params, undefined);
  }

  send(method: string, params: Record<string, unknown>): Promise<Record<string, unknown>> {
    this.sent.push(method === "Emulation.setUserAgentOverride" ? String(params["userAgent"]) : method);
    return Promise.resolve(method === "Runtime.evaluate" ? { result: { value: "abcdef0123456789" } } : {});
  }
}

describe("a frame asked for while it is being configured", () => {
  it("is answered once it is, so the identity the page gives it is the one it keeps", async () => {
    const cdp = new FakeCdp();
    const frames = new ChromiumFrames(cdp as unknown as Cdp, "/tmp");
    let release = (): void => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    frames.onAttached(async (frame) => {
      await held;
      await frame.setIdentity({ userAgent: "phone" });
    });
    cdp.emit("Target.attachedToTarget", { sessionId: "s1", targetInfo: { type: "webview" } });
    const asked = frames.frameByTag("abcdef0123456789").then((frame) => frame?.setIdentity({ userAgent: "desktop" }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    release();
    await asked;
    assert.deepEqual(cdp.sent.filter((name) => name === "phone" || name === "desktop"), ["phone", "desktop"]);
  });
});
