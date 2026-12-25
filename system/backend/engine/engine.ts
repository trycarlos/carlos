/**
 * @file The engine boundary: the browser's process and its control, as the backend's app and
 * services use it. Chromium is the first implementation (engine/chromium/); nothing here names it.
 */
import type { DownloadEvent, GpuInfo, WebMcpResult } from "../contract.ts";
import type { Position } from "../src/location.ts";

export type { DownloadEvent, GpuInfo, Position };

/** carlOS's frame permission names. */
export type Permission = "location" | "clipboard-read" | "notifications";

/** What launching the engine is given: the shell to open, the profile and origin folder, and carlOS's policy on it. */
export interface ShellStart {
  /** The page to open when the shell is not installed as an Isolated Web App. */
  url?: string;
  /** The loopback server the shell is installed from when it is a dev-mode Isolated Web App. */
  installUrl?: string;
  /** The Chromium profile folder. */
  userDataDir: string;
  /** carlOS's state folder, where the shell's installed origin is recorded. */
  stateDir: string;
  /** Where controlled frames' downloads land. */
  downloadsDir: string;
  /** The launcher executable (`chromium-launch`). */
  launcher: string;
  /** The browser executable. */
  chromium: string;
  /** Extra Chromium flags the launch is given. */
  flags?: string[];
  /** Leave the window where the compositor places it instead of asking for fullscreen. */
  windowed?: boolean;
  /** Gather the controlled frames' WebMCP tools; on unless false. */
  webmcp?: boolean;
  /** carlOS's policy on each controlled frame before its first document runs. */
  frameAttached?: (frame: Frame) => Promise<void>;
  /** carlOS's policy after the frame's first document may run. */
  frameRunning?: (frame: Frame) => Promise<void>;
  /** carlOS's policy when a frame's session went away. */
  frameGone?: (frame: Frame) => void;
  /** carlOS's download policy for the launch. */
  downloads?: DownloadPolicy;
  /** Called once the browser is launched and its connection ready, before the shell page attaches. */
  browserReady?: () => void;
}

/** What one site's processes hold in memory, as the engine reads it. */
export type SiteMemory = Record<string, unknown>;

/** The page's client hints, as the engine reports them for a frame's identity. */
export type ClientHints = Record<string, unknown>;

/** What the engine reads from the browser for a site-memory map: a short trace and the process ids. */
export interface MemoryDump {
  /** The trace's `dataCollected` events. */
  trace: Record<string, unknown>[];
  /** The browser's current process ids, or null when it cannot say. */
  pids: number[] | null;
}

/** The engine calls the process memory reads: the browser's processes and a short memory trace. */
export interface MemoryEngine {
  /** The browser's current process ids, or null when it cannot say. */
  processIds(timeoutMs?: number): Promise<number[] | null>;
  /** A short memory-infra trace of the browser and its current process ids, in plain data. */
  memoryDump(traceMs?: number, pidsTimeoutMs?: number): Promise<MemoryDump>;
}

/** One tool a frame's page registered, as the engine reports it. */
export interface FrameTool {
  frameId: string;
  name: string;
  title?: string;
  description?: string;
  inputSchema?: unknown;
  outputSchema?: unknown;
  annotations?: {
    readOnly?: boolean;
    consequential?: boolean;
    untrustedContent?: boolean;
  };
}

/** A tool's frame and name, for a tool the page unregistered. */
export interface FrameToolId {
  frameId: string;
  name: string;
}

/** One frame of a page's frame tree: its id and URL. */
export interface FrameUrl {
  id: string;
  url: string;
}

/** A controlled frame's frame tree: its main frame's id and each frame's URL. */
export interface FrameTree {
  main: string | null;
  urls: FrameUrl[];
}

/** One navigation of a frame inside a controlled frame's page. */
export interface FrameNavigation {
  frameId: string;
  url: string;
  /** True for the page's main frame, whose navigation replaces the whole session. */
  main: boolean;
}

/** What the engine offers a frame's page for WebMCP, where it has it. */
export interface FrameTools {
  /** Turn tool gathering on for the frame and answer its frame tree. */
  enable(): Promise<FrameTree>;
  /** Read the frame's current frame tree. */
  tree(): Promise<FrameTree>;
  /** Run one tool with its parsed input; answers the invocation id to match its response. */
  invoke(frameId: string, name: string, input: unknown): Promise<string>;
  /** Cancel an invocation still running. */
  cancel(invocationId: string): Promise<void>;
  /** Hear the tools a page registered. */
  onToolsAdded(listener: (tools: FrameTool[]) => void): void;
  /** Hear the tools a page unregistered. */
  onToolsRemoved(listener: (tools: FrameToolId[]) => void): void;
  /** Hear a tool's answer to an invocation. */
  onToolResponded(listener: (invocationId: string, result: WebMcpResult) => void): void;
  /** Hear a frame of the page navigate. */
  onFrameNavigated(listener: (frame: FrameNavigation) => void): void;
}

/** What the engine uses to name, reserve and report a download, as carlOS decides it. */
export interface DownloadPolicy {
  /** The directory downloads are saved into. */
  readonly into: string;
  /** A safe file name from a Content-Disposition header's value, or "" for none. */
  headerName(value: string): string;
  /** Answer the path for a download named `suggested`, reserved until `release`. */
  path(suggested: string): string;
  /** Release a path `path` answered. */
  release(file: string): void;
  /** Report one download's state change. */
  on(event: DownloadEvent): void;
}

/** The engine's calls apart from starting and stopping it: frames, permissions, data, input and readings. */
export interface EngineCalls {
  /** The frames of the current launch, or null before a launch and after a stop. */
  readonly frames: Frames | null;
  /** Deny the web permissions by default in one partition, or everywhere without one. */
  denyWebPermissions(partition?: string, timeoutMs?: number): Promise<void>;
  /** Grant the shell's origin camera and microphone in the browser context it lives in. */
  grantMediaPermissions(origin: string): Promise<void>;
  /** Set one origin's permission in the contexts frames live in, and keep it for later ones. */
  setPermission(origin: string, permission: Permission, state: "granted" | "denied" | "prompt", partition?: string): Promise<void>;
  /** Forget everything one origin stored. */
  clearOrigin(origin: string): Promise<void>;
  /** Clear everything in one partition, with `url` a frame the engine may load in it to clear it. */
  clearPartition(partition: string, url: string): Promise<void>;
  /** Typing from carlOS's own keyboard, into whatever has focus. */
  insertText(text: string): Promise<boolean>;
  /** Press one key by carlOS's keyboard's name for it, into whatever has focus; `modifiers` as the contract's `pressKey` gives them (Alt 1, Ctrl 2, Meta 4, Shift 8). */
  pressKey(key: string, modifiers: number): Promise<boolean>;
  /** The clipboard pasted into whatever has focus, by the engine itself. */
  paste(): Promise<boolean>;
  /** Follow downloads, saving each into the policy's directory and reporting every state change. */
  downloads(policy: DownloadPolicy): void;
  /** The browser's product and user agent. */
  version(): Promise<{ product: string; userAgent: string }>;
  /** What the browser reports about the GPU. */
  gpu(): Promise<GpuInfo>;
  /** The browser's current process ids, or null when it cannot say. */
  processIds(timeoutMs?: number): Promise<number[] | null>;
  /** A short memory-infra trace of the browser and its current process ids, in plain data. */
  memoryDump(traceMs?: number, pidsTimeoutMs?: number): Promise<MemoryDump>;
}

/** The browser and its control: the shell's window, frames, permissions, input and readings. */
export interface Engine extends EngineCalls {
  /** Launch the browser and open the shell in it; resolves once the page's channel is trusted. */
  start(shell: ShellStart): Promise<ShellPage>;
  /** Stop the browser and drop what the engine kept for the launch. */
  stop(): Promise<void>;
  /** What each open app's site holds in memory. */
  memory(): Promise<SiteMemory[]>;
}

/** The shell's page in the engine: its origin, its channel to the backend and what its frames' identity is built from. */
export interface ShellPage {
  readonly origin: string;
  /** Send one message to the page's port, given as JSON text. */
  send(data: string): void;
  /** Hear the messages the page sends over its port, as JSON text. */
  onMessage(listener: (data: string) => void): void;
  /** Hear when the page is up (`$ready`). */
  onReady(listener: () => void): void;
  /** Hear when the page goes away. */
  onClose(listener: () => void): void;
  /** Run one expression in the page and answer its value (a Promise's, once settled), for tests and tools. */
  evaluate(expression: string): Promise<unknown>;
  /** The browser's own user agent, or "" when it was not read. */
  readonly userAgent: string;
  /** The shell page's client hints once read, or null before or when none were read. */
  readonly hints: Promise<Record<string, unknown> | null> | null;
  /** The shell page's client hints as metadata, or null when they are still unknown. */
  readonly userAgentMetadata: Record<string, unknown> | null;
  /** The browser's product and user agent. */
  version(): Promise<{ product: string; userAgent: string }>;
}

/** The engine's frames as they attach and go away. */
export interface Frames {
  /** A frame is held before its first document runs until every listener has resolved. */
  onAttached(listener: (frame: Frame) => Promise<void>): void;
  /** After the frame's first document may run. */
  onRunning(listener: (frame: Frame) => Promise<void>): void;
  /** A frame's session went away. */
  onGone(listener: (frame: Frame) => void): void;
  /** Every frame the engine has now. */
  all(): Iterable<Frame>;
}

/** One frame the engine controls: its page's identity, scripts, bindings and position. */
export interface Frame {
  readonly id: string;
  /** The engine's id for the frame's storage (its browser context), or null for the default one. */
  readonly partition: string | null;
  /** The page's tag for the frame (`dataset.carlosFrame`), read when asked. */
  tag(): Promise<string | null>;
  /** The main frame's URL, or null when it cannot be read. */
  url(): Promise<string | null>;
  /** Add a main-world script at document start; answers its identifier. */
  addPageScript(source: string): Promise<string>;
  /** Remove a script added by `addPageScript`. */
  removePageScript(id: string): Promise<void>;
  /** Listen for a binding the page calls `name`. */
  binding(name: string, listener: (payload: string) => void): Promise<void>;
  /** Run one expression in the frame and answer its value. */
  evaluate(expression: string): Promise<unknown>;
  /** Run one expression, its value left out; asked of a paused frame, it runs before the first document. */
  run(expression: string): Promise<void>;
  /** Set the frame's user agent and client hints. */
  setIdentity(identity: { userAgent: string; hints?: ClientHints }): Promise<void>;
  /**
   * Run the frame as one in front though nobody sees it: a hidden page's timers are held to one a
   * second (one a minute after five), and its idle work and animation frames never run.
   */
  keepAwake(): Promise<void>;
  /** Give the frame this position, or clear it with null. */
  setPosition(position: Position | null): Promise<void>;
  /** Print the frame's page to PDF bytes. */
  print(): Promise<Uint8Array>;
  /** WebMCP, where the engine has it. */
  readonly tools: FrameTools | null;
}
