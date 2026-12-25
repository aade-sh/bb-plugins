// The RPC contract for concealed sidebar threads. The list lives on the bb
// server so every browser and device sees the same set.
import { isRecord, nothing, schema } from "../rpc-schema.ts";

export interface SetConcealedInput {
  threadId: string;
  concealed: boolean;
}

export function setConcealedProblem(value: unknown): string | null {
  if (!isRecord(value)) return "input must be an object";
  if (typeof value.threadId !== "string" || value.threadId.trim() === "") return "threadId must be a thread id";
  if (typeof value.concealed !== "boolean") return "concealed must be a boolean";
  return null;
}

export const concealedContract = {
  "concealed.list": { input: nothing, output: schema<{ threadIds: string[] }>(() => null) },
  "concealed.set": {
    input: schema<SetConcealedInput>(setConcealedProblem),
    output: schema<{ threadIds: string[] }>(() => null),
  },
};

/** Realtime channel the server publishes when the concealed set changes. */
export const CONCEALED_CHANNEL = "concealed-changed";
