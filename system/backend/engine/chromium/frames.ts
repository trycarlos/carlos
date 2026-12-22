/**
 * @file Chromium's frames: auto-attach, the paused start and each controlled frame over its CDP
 * session. One frame is a webview target (or an `other` target) that Chromium attached under the
 * shell's session; `ChromiumFrames` holds the per-launch frames, page scriptlets and tag lookups
 * and lets carlOS's policy register what runs before and after a frame's first document.
 */
import type { ClientHints, Frame, FrameTools, Frames } from "../engine.ts";
import type { Position } from "../../src/location.ts";
import type { Cdp } from "./cdp.ts";
import { ChromiumTools } from "./webmcp.ts";

/** The record an object-shaped reply carries, or an empty record for anything else. */
const recordOf = (value: unknown): Record<string, unknown> => {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
};

/** A shell marker's value when valid: 1 to 64 chars of [A-Za-z0-9_-]; null otherwise. */
const validTag = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  return /^[A-Za-z0-9_-]{1,64}$/.test(value) ? value : null;
};

/** One controlled frame the engine controls: its page's identity, scripts, bindings and position. */
class ChromiumFrame implements Frame {
  readonly id: string;
  /** The ID of the browser context the target's storage lives in, or null for the default one. */
  readonly partition: string | null;
  /** WebMCP, where the engine has it. */
  readonly tools: FrameTools | null;
  private cdp: Cdp;
  private toolsImpl: ChromiumTools | null;
  private bindings = new Map<string, (payload: string) => void>();

  constructor(cdp: Cdp, id: string, partition: string | null, webmcp = true) {
    this.cdp = cdp;
    this.id = id;
    this.partition = partition;
    this.toolsImpl = webmcp ? new ChromiumTools(cdp, id) : null;
    this.tools = this.toolsImpl;
  }

  async tag(): Promise<string | null> {
    try {
      const reply = await this.cdp.send("Runtime.evaluate", { expression: "document.documentElement?.dataset?.carlosFrame ?? null", returnByValue: true }, this.id);
      return validTag(recordOf(reply["result"])["value"]);
    } catch {
      return null;
    }
  }

  async url(): Promise<string | null> {
    try {
      const tree = await this.cdp.send("Page.getFrameTree", {}, this.id);
      const frame = recordOf(recordOf(tree["frameTree"])["frame"]);
      const url = frame["url"];
      return typeof url === "string" ? url : null;
    } catch {
      return null;
    }
  }

  async addPageScript(source: string): Promise<string> {
    const result = await this.cdp.send("Page.addScriptToEvaluateOnNewDocument", { source }, this.id);
    const identifier = result["identifier"];
    return typeof identifier === "string" ? identifier : "";
  }

  async removePageScript(id: string): Promise<void> {
    await this.cdp.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: id }, this.id);
  }

  async binding(name: string, listener: (payload: string) => void): Promise<void> {
    await this.cdp.send("Runtime.addBinding", { name }, this.id);
    this.bindings.set(name, listener);
  }

  async evaluate(expression: string): Promise<unknown> {
    const result = await this.cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, this.id);
    const inner = result["result"];
    if (typeof inner === "object" && inner !== null && !Array.isArray(inner)) return (inner as Record<string, unknown>)["value"];
    return undefined;
  }

  async setIdentity(identity: { userAgent: string; hints?: ClientHints }): Promise<void> {
    await this.cdp.send("Emulation.setUserAgentOverride", { userAgent: identity.userAgent, userAgentMetadata: identity.hints }, this.id);
  }

  async keepAwake(): Promise<void> {
    await this.cdp.send("Emulation.setFocusEmulationEnabled", { enabled: true }, this.id);
  }

  async setPosition(position: Position | null): Promise<void> {
    if (position === null) {
      await this.cdp.send("Emulation.clearGeolocationOverride", {}, this.id);
      return;
    }
    const params: Record<string, unknown> = {
      latitude: position.latitude,
      longitude: position.longitude,
      accuracy: position.accuracy,
    };
    if (position.altitude !== undefined) params["altitude"] = position.altitude;
    await this.cdp.send("Emulation.setGeolocationOverride", params, this.id);
  }

  async print(): Promise<Uint8Array> {
    const printed = await this.cdp.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true }, this.id);
    const data = printed["data"];
    if (typeof data !== "string" || data.length === 0) throw new Error("the page could not be printed");
    return Buffer.from(data, "base64");
  }

  /** Stop listening to the connection for this frame. */
  dispose(): void {
    if (this.toolsImpl !== null) this.toolsImpl.dispose();
  }

  /** Hand one `Runtime.bindingCalled` event to the listener for its binding, if any. */
  receiveBinding(params: Record<string, unknown>): void {
    const name = params["name"];
    if (typeof name !== "string") return;
    const listener = this.bindings.get(name);
    if (listener === undefined) return;
    const payload = params["payload"];
    if (typeof payload === "string") listener(payload);
  }
}

export class ChromiumFrames implements Frames {
  readonly cdp: Cdp;
  readonly downloadsDir: string;
  /** Whether each new frame gets its WebMCP tools. */
  private webmcp: boolean;
  /** The last main-world page scriptlet's identifier in each frame, so an update replaces it. */
  readonly pageScriptIds = new Map<string, string>();
  private frames = new Map<string, ChromiumFrame>();
  /** A shell frame marker to the frame carrying it, so the page can set that frame's identity. */
  private frameSessions = new Map<string, string>();
  private attachedListeners: ((frame: Frame) => Promise<void>)[] = [];
  private runningListeners: ((frame: Frame) => Promise<void>)[] = [];
  private goneListeners: ((frame: Frame) => void)[] = [];
  private shellSessionId: string | undefined;
  /** The frames still being configured: what the page asks of one waits, or the configuration would undo it. */
  private readonly configuring = new Map<string, Promise<void>>();

  constructor(cdp: Cdp, downloadsDir: string, webmcp = true) {
    this.cdp = cdp;
    this.downloadsDir = downloadsDir;
    this.webmcp = webmcp;
    cdp.on("Target.attachedToTarget", (params, from) => {
      this.onAttachedTarget(params, from);
    });
    cdp.on("Target.detachedFromTarget", (params) => {
      this.onDetachedTarget(params);
    });
    cdp.on("Runtime.bindingCalled", (params, sessionId) => {
      if (typeof sessionId !== "string") return;
      const frame = this.frames.get(sessionId);
      if (frame !== undefined) frame.receiveBinding(params);
    });
  }

  /**
   * Test seam: add a controlled frame without auto-attach, for tests that stub the CDP connection
   * and need the frames to include a session.
   * @param id the frame's session id
   * @param partition the browser context id, or null
   */
  addSession(id: string, partition: string | null = null): void {
    this.frames.set(id, new ChromiumFrame(this.cdp, id, partition, this.webmcp));
  }

  onAttached(listener: (frame: Frame) => Promise<void>): void {
    this.attachedListeners.push(listener);
  }

  onRunning(listener: (frame: Frame) => Promise<void>): void {
    this.runningListeners.push(listener);
  }

  onGone(listener: (frame: Frame) => void): void {
    this.goneListeners.push(listener);
  }

  all(): Iterable<Frame> {
    return this.frames.values();
  }

  /**
   * Pause every new target before its first document runs and configure the controlled ones.
   * @param shellSessionId the shell's session; only targets attached under it are configured
   * @param timeoutMs how long the call may take; 0 waits forever
   */
  async autoAttach(shellSessionId?: string, timeoutMs = 0): Promise<void> {
    this.shellSessionId = shellSessionId;
    await this.cdp.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, undefined, timeoutMs);
  }

  /**
   * The controlled frame carrying `tag`, reusing the tag-to-frame lookup, or null when none does.
   * A frame answers its tag while it is still paused, so this waits until it is configured.
   * @param tag the shell's marker on the frame's document
   */
  async frameByTag(tag: string): Promise<Frame | null> {
    const known = this.frameSessions.get(tag);
    if (known !== undefined) {
      const frame = this.frames.get(known);
      if (frame !== undefined) return frame;
      this.frameSessions.delete(tag);
    }
    for (const frame of this.frames.values()) {
      if ((await frame.tag()) === tag) {
        await this.configuring.get(frame.id);
        this.frameSessions.set(tag, frame.id);
        return frame;
      }
    }
    return null;
  }

  /** @param params a Target.attachedToTarget event's @param from the session it attached under */
  private onAttachedTarget(params: Record<string, unknown>, from: string | undefined): void {
    if (!(from === this.shellSessionId || from === undefined)) return;
    const id = params["sessionId"];
    if (typeof id !== "string") return;
    const info = recordOf(params["targetInfo"]);
    const type = info["type"];
    const controlled = type === "webview" || type === "other";
    const context = info["browserContextId"];
    const partition = typeof context === "string" ? context : null;
    void this.attach(id, controlled, partition).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write("carlos-shell: a controlled frame could not be configured: " + message + "\n");
    });
  }

  /** @param params a Target.detachedFromTarget event's */
  private onDetachedTarget(params: Record<string, unknown>): void {
    const id = params["sessionId"];
    if (typeof id !== "string") return;
    const frame = this.frames.get(id);
    this.frames.delete(id);
    if (frame !== undefined) frame.dispose();
    this.pageScriptIds.delete(id);
    for (const [tag, session] of this.frameSessions) if (session === id) this.frameSessions.delete(tag);
    if (frame === undefined) return;
    for (const listener of this.goneListeners.slice()) listener(frame);
  }

  private async attach(id: string, controlled: boolean, partition: string | null): Promise<void> {
    const frame = controlled ? new ChromiumFrame(this.cdp, id, partition, this.webmcp) : null;
    let configured = (): void => undefined;
    if (frame !== null) {
      this.frames.set(id, frame);
      this.configuring.set(id, new Promise((resolve) => {
        configured = resolve;
      }));
    }
    try {
      if (frame !== null) await this.prelude(frame);
      if (frame !== null) {
        for (const listener of this.attachedListeners.slice()) await listener(frame);
      }
    } finally {
      this.configuring.delete(id);
      configured();
      await this.cdp.send("Runtime.runIfWaitingForDebugger", {}, id);
    }
    if (frame === null) return;
    for (const listener of this.runningListeners.slice()) await listener(frame);
  }

  /**
   * What a controlled frame needs before any listener runs: its response headers, its downloads
   * and its page and runtime enabled.
   * @param frame
   */
  private async prelude(frame: ChromiumFrame): Promise<void> {
    try {
      await this.cdp.send("Network.enable", {}, frame.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write("carlos-shell: could not read a frame's response headers: " + message + "\n");
    }
    try {
      await this.cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: this.downloadsDir }, frame.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write("carlos-shell: a frame's downloads could not be allowed: " + message + "\n");
    }
    try {
      await this.cdp.send("Page.enable", {}, frame.id);
      await this.cdp.send("Runtime.enable", {}, frame.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write("carlos-shell: a frame's notifications could not be caught: " + message + "\n");
    }
  }
}
