/**
 * @file Chromium's WebMCP wire: the `WebMCP` and `Page` calls and events behind a frame's
 * FrameTools. The standard moves to `window.toolManager` in 2027 (docs/webmcp.md), so the
 * DevTools domain lives here and nowhere else in the backend.
 */
import type { WebMcpResult } from "../../contract.ts";
import type { FrameNavigation, FrameTool, FrameToolId, FrameTools, FrameTree } from "../engine.ts";
import type { Cdp } from "./cdp.ts";

/** An object-shaped value as a record, or an empty record for anything else. */
const recordOf = (value: unknown): Record<string, unknown> => {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
};

/** A `toolResponded` event as carlOS's page sees it. */
const resultOf = (params: Record<string, unknown>): WebMcpResult => {
  const status = params["status"];
  if (status === "Completed") {
    const output = params["output"];
    const text = typeof output === "string" ? output : output === undefined || output === null ? "" : JSON.stringify(output);
    return { status: "completed", output: text, error: "" };
  }
  if (status === "Canceled") return { status: "error", output: "", error: "the tool was cancelled" };
  const errorText = params["errorText"];
  if (typeof errorText === "string" && errorText.length > 0) return { status: "error", output: "", error: errorText };
  const description = recordOf(params["exception"])["description"];
  return { status: "error", output: "", error: typeof description === "string" && description.length > 0 ? description : "the tool failed" };
};

/** A tool from `toolsAdded` as the engine reports it, or null when it has no frame or name. */
const toolOf = (value: unknown): FrameTool | null => {
  const record = recordOf(value);
  const frameId = record["frameId"];
  const name = record["name"];
  if (typeof frameId !== "string" || typeof name !== "string" || name.length === 0) return null;
  const annotations = recordOf(record["annotations"]);
  const title = record["title"];
  const description = record["description"];
  return {
    frameId,
    name,
    title: typeof title === "string" ? title : undefined,
    description: typeof description === "string" ? description : undefined,
    inputSchema: record["inputSchema"] ?? null,
    outputSchema: record["outputSchema"],
    annotations: {
      readOnly: annotations["readOnly"] === true,
      consequential: annotations["consequential"] === true,
      untrustedContent: annotations["untrustedContent"] === true,
    },
  };
};

/** A tool from `toolsRemoved`, or null when it has no frame or name. */
const removedToolOf = (value: unknown): FrameToolId | null => {
  const record = recordOf(value);
  const frameId = record["frameId"];
  const name = record["name"];
  if (typeof frameId !== "string" || typeof name !== "string") return null;
  return { frameId, name };
};

/** Each frame's URL in a frame-tree node, by its id. */
const walkFrames = (node: unknown, into: Map<string, string>): void => {
  const record = recordOf(node);
  const frame = recordOf(record["frame"]);
  const id = frame["id"];
  const url = frame["url"];
  if (typeof id === "string" && typeof url === "string") into.set(id, url);
  const children = record["childFrames"];
  if (!Array.isArray(children)) return;
  for (const child of children) walkFrames(child, into);
};

/** A `frameTree` reply as plain data: the main frame's id and each frame's URL. */
const treeOf = (reply: Record<string, unknown>): FrameTree => {
  const root = recordOf(reply["frameTree"]);
  const mainFrame = recordOf(root["frame"]);
  const mainId = mainFrame["id"];
  const found = new Map<string, string>();
  walkFrames(root, found);
  return {
    main: typeof mainId === "string" ? mainId : null,
    urls: [...found].map(([id, url]) => ({ id, url })),
  };
};

/** One controlled frame's WebMCP wire over its DevTools session. */
export class ChromiumTools implements FrameTools {
  private cdp: Cdp;
  private sessionId: string;
  private addedListeners: ((tools: FrameTool[]) => void)[] = [];
  private removedListeners: ((tools: FrameToolId[]) => void)[] = [];
  private respondedListeners: ((invocationId: string, result: WebMcpResult) => void)[] = [];
  private navigatedListeners: ((frame: FrameNavigation) => void)[] = [];
  private onNavigated: (params: Record<string, unknown>, sessionId: string | undefined) => void;
  private onAdded: (params: Record<string, unknown>, sessionId: string | undefined) => void;
  private onRemoved: (params: Record<string, unknown>, sessionId: string | undefined) => void;
  private onResponded: (params: Record<string, unknown>, sessionId: string | undefined) => void;

  constructor(cdp: Cdp, sessionId: string) {
    this.cdp = cdp;
    this.sessionId = sessionId;
    this.onNavigated = (params, from) => {
      if (from !== sessionId) return;
      const frame = recordOf(params["frame"]);
      const id = frame["id"];
      const url = frame["url"];
      if (typeof id !== "string" || typeof url !== "string") return;
      const main = typeof frame["parentId"] !== "string";
      for (const listener of this.navigatedListeners.slice()) listener({ frameId: id, url, main });
    };
    this.onAdded = (params, from) => {
      if (from !== sessionId) return;
      const tools = params["tools"];
      if (!Array.isArray(tools)) return;
      const list: FrameTool[] = [];
      for (const value of tools) {
        const tool = toolOf(value);
        if (tool !== null) list.push(tool);
      }
      for (const listener of this.addedListeners.slice()) listener(list);
    };
    this.onRemoved = (params, from) => {
      if (from !== sessionId) return;
      const tools = params["tools"];
      if (!Array.isArray(tools)) return;
      const list: FrameToolId[] = [];
      for (const value of tools) {
        const tool = removedToolOf(value);
        if (tool !== null) list.push(tool);
      }
      for (const listener of this.removedListeners.slice()) listener(list);
    };
    this.onResponded = (params, from) => {
      if (from !== undefined && from !== sessionId) return;
      const id = params["invocationId"];
      if (typeof id !== "string") return;
      const result = resultOf(params);
      for (const listener of this.respondedListeners.slice()) listener(id, result);
    };
    cdp.on("Page.frameNavigated", this.onNavigated);
    cdp.on("WebMCP.toolsAdded", this.onAdded);
    cdp.on("WebMCP.toolsRemoved", this.onRemoved);
    cdp.on("WebMCP.toolResponded", this.onResponded);
  }

  async enable(): Promise<FrameTree> {
    await this.cdp.send("Page.enable", {}, this.sessionId);
    const tree = await this.tree();
    await this.cdp.send("WebMCP.enable", {}, this.sessionId);
    return tree;
  }

  async tree(): Promise<FrameTree> {
    try {
      const reply = await this.cdp.send("Page.getFrameTree", {}, this.sessionId);
      return treeOf(reply);
    } catch {
      return { main: null, urls: [] };
    }
  }

  async invoke(frameId: string, name: string, input: unknown): Promise<string> {
    const reply = await this.cdp.send("WebMCP.invokeTool", { frameId, toolName: name, input }, this.sessionId);
    const id = reply["invocationId"];
    if (typeof id !== "string") throw new Error("the tool invocation was not acknowledged");
    return id;
  }

  async cancel(invocationId: string): Promise<void> {
    await this.cdp.send("WebMCP.cancelInvocation", { invocationId }, this.sessionId);
  }

  onToolsAdded(listener: (tools: FrameTool[]) => void): void {
    this.addedListeners.push(listener);
  }

  onToolsRemoved(listener: (tools: FrameToolId[]) => void): void {
    this.removedListeners.push(listener);
  }

  onToolResponded(listener: (invocationId: string, result: WebMcpResult) => void): void {
    this.respondedListeners.push(listener);
  }

  onFrameNavigated(listener: (frame: FrameNavigation) => void): void {
    this.navigatedListeners.push(listener);
  }

  /** Stop listening to the connection when the frame goes away. */
  dispose(): void {
    this.cdp.off("Page.frameNavigated", this.onNavigated);
    this.cdp.off("WebMCP.toolsAdded", this.onAdded);
    this.cdp.off("WebMCP.toolsRemoved", this.onRemoved);
    this.cdp.off("WebMCP.toolResponded", this.onResponded);
  }
}
