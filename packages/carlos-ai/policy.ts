/**
 * @file The phone's rule for a tool, kept out of the model's hands: behind the lock a personal
 * tool refuses, a tool that cannot be undone needs the person's tap, and the rest runs.
 */
import type { Tool } from "./tools.ts";

/** What the phone does with a proposed tool call. */
export type Gate = "run" | "confirm" | "refuse";

/** The rule, from the tool's risk and whether the phone is locked. */
export const gate = (tool: Pick<Tool, "risk" | "personal">, options: { locked: boolean }): Gate => {
  if (options.locked && tool.personal) return "refuse";
  if (tool.risk === "confirm") return "confirm";
  return "run";
};
