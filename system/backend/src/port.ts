/**
 * @file The backend's end of the page's rpc channel, over the desktop bridge: what the backend posts
 * reaches the page as `window.__desktopPort(frame)`, and what the page posts with
 * `window.__desktopPortSend(frame)` arrives through the bridge's binding as a `$port` call (which
 * takes no reply). `@lightstart/rpc` reads it as any `Port`; `serveModels` serves the models on it.
 * With the lock's check set, every frame passes it on the way in and on the way out.
 */
import type { LockGate } from "./lock-gate.ts";

type Listener = (event: { data: unknown }) => void;

export class BridgePort {
  private listeners: Listener[] = [];
  private readonly send: (data: unknown) => void;
  /** Tools without a graphical session can omit the gate. */
  gate: LockGate | null = null;

  /** @param send how a frame reaches the page (it drops frames while the page is not there) */
  constructor(send: (data: unknown) => void) {
    this.send = send;
  }

  postMessage(data: unknown): void {
    const frame = this.gate === null ? data : this.gate.leave(data);
    if (frame !== undefined) this.send(frame);
  }

  addEventListener(name: string, listener: Listener): void {
    if (name === "message") this.listeners.push(listener);
  }

  removeEventListener(name: string, listener: Listener): void {
    if (name === "message") this.listeners = this.listeners.filter((entry) => entry !== listener);
  }

  /** A frame the page posted. */
  deliver(data: unknown): void {
    if (this.gate !== null && !this.gate.enter(data, this.send)) return;
    for (const listener of this.listeners.slice()) listener({ data });
  }
}

/** The page's side, installed with the bridge at document start: `__desktopPortSend` and the listeners `__desktopPort` calls. */
export const portShim = `(() => {
  if (typeof window.__desktopPortSend === "function") return;
  const send = window.__desktopSend;
  if (typeof send !== "function") return;
  const listeners = [];
  window.__desktopPortSend = (frame) => send(JSON.stringify([0, "$port", [frame]]));
  window.__desktopPortListen = (listener) => {
    listeners.push(listener);
    return () => {
      const at = listeners.indexOf(listener);
      if (at >= 0) listeners.splice(at, 1);
    };
  };
  window.__desktopPort = (frame) => {
    for (const listener of listeners.slice()) listener(frame);
  };
})();`;
