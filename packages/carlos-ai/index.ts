/**
 * @file Carlos's pure parts, exported in one place: the tools and their environment, the gate,
 * the models, the loop and the system prompt.
 */
export { TOOLS, runTool, schemaProblem, toolNamed, validateInput } from "./tools.ts";
export type { Environment, Tool, ToolInputSchema, ToolOutcome, ToolProperty, ToolRisk } from "./tools.ts";
export { gate } from "./policy.ts";
export type { Gate } from "./policy.ts";
export { SYSTEM_PROMPT, chatModel, hostModel, pairedHostModel } from "./models.ts";
export type { ChatModelOptions, Fetch, HostModelOptions, Model, ModelEvent, PairedHostModelOptions, RunTool } from "./models.ts";
export { pairWithHost, pairWithLink } from "./pairing.ts";
export type { PairWithHostOptions, PairWithLinkOptions, PairedHost, Pairing } from "./pairing.ts";
export { runTurn } from "./loop.ts";
export type { RunTurnOptions, TurnEvent } from "./loop.ts";
export { brazilianAccent, brazilianWord, phonemeIds } from "./voice.ts";
export type { PhonemeIdMap } from "./voice.ts";
