/**
 * @file WebMCP: the tools a controlled frame's page registers, kept by frame over the engine's
 * FrameTools. The page lists them and calls one. The DevTools domain's wire lives in the engine
 * (`engine/chromium/webmcp.ts`), because the standard moves to `window.toolManager` in 2027
 * (docs/webmcp.md).
 *
 * The protocol is honest only about the page's own unregistration: a navigation or a removed frame
 * sends nothing, so the table is cleared on the frame navigating and on the frame going away.
 * Annotations arrive renamed (`readOnly`, `consequential`, `untrustedContent`).
 */
import type { Events, WebMcpOwner, WebMcpResult, WebMcpTool } from "../contract.ts";
import type { Frame, FrameNavigation, FrameTool, FrameToolId, FrameTools, FrameTree } from "../engine/engine.ts";
import { defineService, method, type Service } from "../host/service.ts";

export interface WebMcpOptions {
  /** Where an enablement failure goes; the console otherwise. */
  log?: (text: string) => void;
  /** Where a frame's tool list change goes; nothing when absent. */
  emit?: (event: Events["webmcp"]) => void;
}

/** A tool invocation waiting for its answer. */
interface PendingInvocation {
  frame: string;
  name: string;
  resolve: (result: WebMcpResult) => void;
  timer: ReturnType<typeof setTimeout>;
  tools: FrameTools;
}

/** The key a frame's tools are held under; opaque outside this module. */
const frameKey = (sessionId: string, frameId: string): string => sessionId + "|" + frameId;

/** The session and frame id in a key made by `frameKey`. */
const splitFrame = (frame: string): { sessionId: string; frameId: string } | null => {
  const at = frame.indexOf("|");
  if (at < 0) return null;
  return { sessionId: frame.slice(0, at), frameId: frame.slice(at + 1) };
};

/** Whether a frame key belongs to a session. */
const inSession = (frame: string, sessionId: string): boolean => frame.startsWith(sessionId + "|");

/**
 * Whom a tool belongs to, from the URL of the frame that registered it: a Light app served at
 * `http://<id>.apps.localhost:<port>/` is that app, anything else is a site at its origin.
 * @param url the frame's URL
 */
export const ownerFromUrl = (url: string): WebMcpTool["owner"] => {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { kind: "site", id: "", origin: "" };
  }
  const suffix = ".apps.localhost";
  const host = parsed.hostname;
  if (host.endsWith(suffix)) {
    const id = host.slice(0, host.length - suffix.length);
    if (id.length > 0 && !id.includes(".")) return { kind: "app", id, origin: parsed.origin };
  }
  const origin = parsed.origin === "null" ? "" : parsed.origin;
  return { kind: "site", id: "", origin };
};

/** How long an invocation may take: 1 to 120 seconds. */
const clampedTimeout = (ms: number): number => {
  if (!Number.isFinite(ms)) return 1000;
  return Math.min(120000, Math.max(1000, Math.round(ms)));
};

export class WebMcp {
  private log: (text: string) => void;
  private notify: (event: Events["webmcp"]) => void;
  /** The sessions of the controlled frames this module watches. */
  private sessions = new Set<string>();
  /** The controlled frames, by session id, for their tag and tools. */
  private frames = new Map<string, Frame>();
  /** Each watched frame's URL, by frame key, to name its owner. */
  private urls = new Map<string, string>();
  /** Each watched session's main frame id, from its frame tree. */
  private mainFrames = new Map<string, string>();
  /** The shell's marker on each frame's document, by frame key. */
  private tags = new Map<string, string | null>();
  /** The tools by frame key, then by name. */
  private table = new Map<string, Map<string, WebMcpTool>>();
  /** Invocations waiting for a response, by invocation id. */
  private pending = new Map<string, PendingInvocation>();
  /** A response that arrived before its invocation was registered (reply and event in one chunk). */
  private early = new Map<string, WebMcpResult>();
  /** One ordered sequence of tag reads and events per session. */
  private chains = new Map<string, Promise<void>>();
  /** Bumped on reset, so a late tag read does not emit for a connection that is gone. */
  private generation = 0;

  constructor(options: WebMcpOptions = {}) {
    this.log = options.log ?? ((text) => process.stderr.write("carlos-shell: " + text + "\n"));
    this.notify = options.emit ?? (() => undefined);
  }

  /** Forget every session, tool and invocation (a new connection, or the browser gone). */
  reset(): void {
    this.generation += 1;
    this.chains.clear();
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
      pending.resolve({ status: "gone", output: "", error: "the browser is gone" });
    }
    this.pending.clear();
    this.early.clear();
    this.sessions.clear();
    this.frames.clear();
    this.urls.clear();
    this.mainFrames.clear();
    this.tags.clear();
    this.table.clear();
  }

  /**
   * Watch one controlled frame: learn its frame tree, then turn the tools on so the page's earlier
   * tools are replayed and later ones announced.
   * @param frame the controlled frame
   */
  async attach(frame: Frame): Promise<void> {
    const tools = frame.tools;
    if (tools === null) return;
    const sessionId = frame.id;
    this.sessions.add(sessionId);
    this.frames.set(sessionId, frame);
    tools.onFrameNavigated((nav) => this.onFrameNavigated(sessionId, nav));
    tools.onToolsAdded((list) => this.onToolsAdded(sessionId, list));
    tools.onToolsRemoved((list) => this.onToolsRemoved(sessionId, list));
    tools.onToolResponded((id, result) => this.onToolResponded(id, result));
    try {
      const tree = await tools.enable();
      if (this.sessions.has(sessionId)) this.applyTree(sessionId, tree);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.log("a frame's WebMCP tools could not be gathered: " + message);
    }
  }

  /** Stop watching a frame and forget its tools; a detached frame sends nothing itself. */
  detach(frame: Frame): void {
    const sessionId = frame.id;
    if (!this.sessions.has(sessionId)) return;
    this.sessions.delete(sessionId);
    const cleared = this.clearSession(sessionId);
    for (const entry of cleared) this.queueEvent(sessionId, entry.key, entry.owner, 0);
  }

  /** Re-read a frame's shell marker on demand, store it and answer it. */
  async tag(frame: string): Promise<string | null> {
    const where = splitFrame(frame);
    if (where === null || !this.sessions.has(where.sessionId)) return null;
    const tag = await this.readTag(where.sessionId);
    this.storeTag(frame, tag);
    return tag;
  }

  /** The tools as they stand now. */
  tools(): WebMcpTool[] {
    const all: WebMcpTool[] = [];
    for (const table of this.table.values()) all.push(...table.values());
    return all;
  }

  /**
   * Run one tool. The input is handed on as given (Carlos checks it against the schema, not the
   * backend); the answer comes from the matching response, a timeout cancels it, and a tool the
   * table no longer holds is gone.
   * @param frame the tool's opaque frame key
   * @param name the tool's name
   * @param input the input as a JSON string
   * @param timeoutMs 1 to 120 seconds
   */
  async call(frame: string, name: string, input: string, timeoutMs: number): Promise<WebMcpResult> {
    const where = splitFrame(frame);
    const tools = where === null ? null : this.frames.get(where.sessionId)?.tools ?? null;
    if (where === null || tools === null || !this.sessions.has(where.sessionId)) return { status: "gone", output: "", error: "the frame is gone" };
    const table = this.table.get(frame);
    if (table === undefined || !table.has(name)) return { status: "gone", output: "", error: "the tool is gone" };
    let parsed: unknown;
    try {
      parsed = JSON.parse(input) as unknown;
    } catch {
      return { status: "error", output: "", error: "the input is not JSON" };
    }
    let invocationId = "";
    try {
      invocationId = await tools.invoke(where.frameId, name, parsed);
    } catch (error) {
      if (!this.sessions.has(where.sessionId) || this.table.get(frame)?.has(name) !== true) return { status: "gone", output: "", error: "the frame is gone" };
      return { status: "error", output: "", error: error instanceof Error ? error.message : String(error) };
    }
    // The frame or tool may have gone while the invocation was being acknowledged.
    if (!this.sessions.has(where.sessionId) || this.table.get(frame)?.has(name) !== true) return { status: "gone", output: "", error: "the frame is gone" };
    const early = this.early.get(invocationId);
    if (early !== undefined) {
      this.early.delete(invocationId);
      return early;
    }
    const limit = clampedTimeout(timeoutMs);
    return new Promise<WebMcpResult>((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(invocationId);
        tools.cancel(invocationId).catch(() => undefined);
        resolve({ status: "timeout", output: "", error: "the tool did not answer within " + String(limit / 1000) + " s" });
      }, limit);
      this.pending.set(invocationId, { frame, name, resolve, timer, tools });
    });
  }

  /** Put a frame tree's main id and URLs under a session. */
  private applyTree(sessionId: string, tree: FrameTree): void {
    if (tree.main !== null) this.mainFrames.set(sessionId, tree.main);
    for (const entry of tree.urls) this.urls.set(frameKey(sessionId, entry.id), entry.url);
  }

  /** Learn a session's frame URLs (a frame may have navigated before the tools were on). */
  private async refresh(sessionId: string): Promise<void> {
    const tools = this.frames.get(sessionId)?.tools ?? null;
    if (tools === null) return;
    try {
      const tree = await tools.tree();
      this.applyTree(sessionId, tree);
    } catch {
      // Without the tree a tool has no owner yet; the next navigation fills it in.
    }
  }

  /** @param sessionId @param nav the frame that navigated */
  private onFrameNavigated(sessionId: string, nav: FrameNavigation): void {
    if (!this.sessions.has(sessionId)) return;
    const key = frameKey(sessionId, nav.frameId);
    if (nav.main) {
      // The main frame's navigation replaces every document in the session.
      const cleared = this.clearSession(sessionId);
      this.mainFrames.set(sessionId, nav.frameId);
      this.urls.set(key, nav.url);
      const owner = ownerFromUrl(nav.url);
      for (const entry of cleared) this.queueEvent(sessionId, entry.key, entry.key === key ? owner : entry.owner, 0);
    } else {
      const had = this.clearFrame(key);
      this.urls.set(key, nav.url);
      if (had) this.queueEvent(sessionId, key, ownerFromUrl(nav.url), 0);
    }
  }

  /** @param sessionId @param tools the tools a page added */
  private onToolsAdded(sessionId: string, tools: FrameTool[]): void {
    if (!this.sessions.has(sessionId)) return;
    const add = (): void => {
      const changed = new Set<string>();
      for (const tool of tools) {
        const key = frameKey(sessionId, tool.frameId);
        if (this.addTool(sessionId, tool)) changed.add(key);
      }
      for (const key of changed) {
        const count = this.table.get(key)?.size ?? 0;
        this.queueEvent(sessionId, key, this.ownerOf(key), count);
      }
    };
    const missing = tools.some((tool) => !this.urls.has(frameKey(sessionId, tool.frameId)));
    if (missing) void this.refresh(sessionId).then(add);
    else add();
  }

  /** @param sessionId @param tools the tools a page removed */
  private onToolsRemoved(sessionId: string, tools: FrameToolId[]): void {
    if (!this.sessions.has(sessionId)) return;
    const changed = new Set<string>();
    for (const tool of tools) {
      const key = frameKey(sessionId, tool.frameId);
      const table = this.table.get(key);
      if (table === undefined || !table.has(tool.name)) continue;
      table.delete(tool.name);
      if (table.size === 0) this.table.delete(key);
      this.settleFrame(key);
      changed.add(key);
    }
    for (const key of changed) {
      const count = this.table.get(key)?.size ?? 0;
      this.queueEvent(sessionId, key, this.ownerOf(key), count);
    }
  }

  /** @param invocationId @param result the tool's answer */
  private onToolResponded(invocationId: string, result: WebMcpResult): void {
    const pending = this.pending.get(invocationId);
    if (pending === undefined) {
      // The response can share a chunk with the reply that named it.
      this.early.set(invocationId, result);
      if (this.early.size > 100) {
        const oldest = this.early.keys().next();
        if (oldest.done !== true) this.early.delete(oldest.value);
      }
      return;
    }
    this.pending.delete(invocationId);
    clearTimeout(pending.timer);
    pending.resolve(result);
  }

  /** @param sessionId @param tool a tool from toolsAdded */
  private addTool(sessionId: string, tool: FrameTool): boolean {
    const name = tool.name;
    if (name.length === 0) return false;
    const key = frameKey(sessionId, tool.frameId);
    const annotations = tool.annotations ?? {};
    const entry: WebMcpTool = {
      frame: key,
      tag: this.tags.get(key) ?? null,
      owner: ownerFromUrl(this.urls.get(key) ?? ""),
      name,
      title: typeof tool.title === "string" ? tool.title : name,
      description: typeof tool.description === "string" ? tool.description : "",
      inputSchema: tool.inputSchema ?? null,
      outputSchema: tool.outputSchema === undefined ? null : tool.outputSchema,
      annotations: {
        readOnly: annotations.readOnly === true,
        consequential: annotations.consequential === true,
        untrustedContent: annotations.untrustedContent === true,
      },
    };
    const table = this.table.get(key);
    const previous = table?.get(name);
    if (previous !== undefined && JSON.stringify(previous) === JSON.stringify(entry)) return false;
    if (table === undefined) this.table.set(key, new Map([[name, entry]]));
    else table.set(name, entry);
    return true;
  }

  /** A frame's owner from its URL, now. */
  private ownerOf(key: string): WebMcpOwner {
    return ownerFromUrl(this.urls.get(key) ?? "");
  }

  /** Read the shell's marker on a session's main document; anything invalid or failed is null. */
  private async readTag(sessionId: string): Promise<string | null> {
    const frame = this.frames.get(sessionId);
    if (frame === undefined) return null;
    try {
      return await frame.tag();
    } catch {
      return null;
    }
  }

  /** Keep a frame's marker and put it on the tools it holds. */
  private storeTag(key: string, tag: string | null): void {
    this.tags.set(key, tag);
    const table = this.table.get(key);
    if (table === undefined) return;
    for (const entry of table.values()) entry.tag = tag;
  }

  /** Re-read a frame's marker in order, then tell the page its tools changed. */
  private queueEvent(sessionId: string, key: string, owner: WebMcpOwner, count: number): void {
    const generation = this.generation;
    const previous = this.chains.get(sessionId) ?? Promise.resolve();
    const next = previous
      .then(async () => {
        if (generation !== this.generation) return;
        const tag = await this.readTag(sessionId);
        if (generation !== this.generation) return;
        this.storeTag(key, tag);
        this.notify({ frame: key, tag, owner, count });
      })
      .catch(() => undefined);
    this.chains.set(sessionId, next);
    void next.then(() => {
      if (this.chains.get(sessionId) === next) this.chains.delete(sessionId);
    });
  }

  /** Forget a frame's tools and answer its pending invocations as gone; true when it had tools. */
  private clearFrame(key: string): boolean {
    const table = this.table.get(key);
    const had = table !== undefined && table.size > 0;
    this.table.delete(key);
    this.tags.delete(key);
    this.settleFrame(key);
    return had;
  }

  /** Forget a session's frames, URLs and tools, and answer its pending invocations as gone; answers the frames that had tools. */
  private clearSession(sessionId: string): { key: string; owner: WebMcpOwner }[] {
    const cleared: { key: string; owner: WebMcpOwner }[] = [];
    for (const [key, table] of [...this.table]) {
      if (!inSession(key, sessionId)) continue;
      if (table.size > 0) cleared.push({ key, owner: this.ownerOf(key) });
      this.table.delete(key);
    }
    for (const key of [...this.urls.keys()]) if (inSession(key, sessionId)) this.urls.delete(key);
    for (const key of [...this.tags.keys()]) if (inSession(key, sessionId)) this.tags.delete(key);
    this.mainFrames.delete(sessionId);
    for (const [id, pending] of [...this.pending]) {
      if (!inSession(pending.frame, sessionId)) continue;
      this.pending.delete(id);
      clearTimeout(pending.timer);
      pending.resolve({ status: "gone", output: "", error: "the frame is gone" });
    }
    return cleared;
  }

  /** Answer the pending invocations for one frame as gone. */
  private settleFrame(key: string): void {
    for (const [id, pending] of [...this.pending]) {
      if (pending.frame !== key) continue;
      this.pending.delete(id);
      clearTimeout(pending.timer);
      pending.resolve({ status: "gone", output: "", error: "the tool is gone" });
    }
  }
}

export const webmcpService = (webmcp: WebMcp): Service =>
  defineService({
    name: "webmcp",
    methods: [
      method("webmcpTools", [], () => {
        const value: unknown = webmcp.tools();
        return Promise.resolve(value);
      }),
      method("webmcpCall", ["string", "string", "string", "number"], (args) =>
        webmcp.call(args.str(0), args.str(1), args.str(2), args.num(3)),
      ),
      method("webmcpTag", ["string"], (args) => webmcp.tag(args.str(0))),
    ],
    events: ["webmcp"],
  });
