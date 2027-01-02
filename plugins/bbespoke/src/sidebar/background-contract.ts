// The RPC contract for background sidebar threads. The list lives on the bb
// server so every browser and device sees the same set.
import { isRecord, nothing, schema } from "../rpc-schema.ts";

export interface SetBackgroundInput {
  threadId: string;
  background: boolean;
}

export function setBackgroundProblem(value: unknown): string | null {
  if (!isRecord(value)) return "input must be an object";
  if (typeof value.threadId !== "string" || value.threadId.trim() === "") return "threadId must be a thread id";
  if (typeof value.background !== "boolean") return "background must be a boolean";
  return null;
}

export const backgroundContract = {
  "background.list": { input: nothing, output: schema<{ threadIds: string[] }>(() => null) },
  "background.set": {
    input: schema<SetBackgroundInput>(setBackgroundProblem),
    output: schema<{ threadIds: string[] }>(() => null),
  },
};

/** Realtime channel the server publishes when the background set changes. */
export const BACKGROUND_CHANNEL = "background-changed";
