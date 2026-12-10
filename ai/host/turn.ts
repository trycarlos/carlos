/**
 * @file One turn request, parsed from the JSON body the v1 and v2 protocols share: the agent, its
 * model, the text, the phone's tools and an optional system prompt, plus the session a v1 request
 * names. v2 leaves the session out; its own session id is the conversation.
 */
import { recordOf, str } from "@lightstart/lib/json.ts";
import type { AgentKind, TurnSpec } from "./sessions.ts";

/** One parsed turn request: its spec, the text, and the session it names. */
export interface TurnRequest {
  spec: TurnSpec;
  text: string;
  session?: string;
}

/** Parse a turn body, or say in one line why it is not one. */
export const parseTurn = (body: Record<string, unknown>): TurnRequest | string => {
  const agent = str(body["agent"]);
  if (agent !== "claude" && agent !== "opencode") return 'agent must be "claude" or "opencode"';
  if (typeof body["text"] !== "string") return "text must be a string";
  const rawTools = body["tools"];
  if (!Array.isArray(rawTools)) return "tools must be a list";
  const tools: TurnSpec["tools"] = [];
  for (const item of rawTools) {
    const tool = recordOf(item);
    if (tool === null) return "a tool must be an object";
    const name = str(tool["name"]);
    if (name.length === 0) return "a tool needs a name";
    const description = str(tool["description"]);
    const inputSchema = recordOf(tool["inputSchema"]);
    tools.push({ name, description, inputSchema: inputSchema ?? { type: "object", properties: {} } });
  }
  const model = typeof body["model"] === "string" && body["model"].length > 0 ? body["model"] : undefined;
  const systemPrompt = typeof body["system"] === "string" && body["system"].length > 0 ? body["system"] : undefined;
  const session = typeof body["session"] === "string" && body["session"].length > 0 ? body["session"] : undefined;
  const spec: TurnSpec = { agent: agent as AgentKind, model, tools, systemPrompt };
  return { spec, text: body["text"], session };
};
