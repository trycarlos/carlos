/**
 * @file The host's real agent factory: a turn's agent, model and tools become a Claude Code or
 * opencode session from `@lightstart/agents`, with the phone's tools served to it over the
 * package's local MCP server. opencode's free default model never answers, so a model is always
 * named for it.
 */
import { startAcp, startClaude, type AgentSession } from "@lightstart/agents";
import type { AgentRequest } from "./sessions.ts";

/** The MCP server's name; tool names come back to the host with this prefix. */
export const SERVER_NAME = "phone";

/** opencode's free default model does not answer, so the host names this one unless asked otherwise. */
export const DEFAULT_OPENCODE_MODEL = "opencode-go/deepseek-v4.1-flash";

/** Start the agent a turn asked for, with only the phone's tools available to it. */
export const startHostAgent = (request: AgentRequest): AgentSession => {
  if (request.agent === "claude") {
    return startClaude({
      model: request.model,
      tools: request.tools,
      callTool: request.callTool,
      systemPrompt: request.systemPrompt,
      serverName: SERVER_NAME,
    });
  }
  return startAcp({
    model: request.model !== undefined && request.model.length > 0 ? request.model : DEFAULT_OPENCODE_MODEL,
    tools: request.tools,
    callTool: request.callTool,
    systemPrompt: request.systemPrompt,
    serverName: SERVER_NAME,
  });
};
