// RPC contract for per-thread Key docs. The server stores one list per thread
// and broadcasts on change so every open Info tab stays in sync.
import { isRecord, schema } from "../rpc-schema.ts";
import { normalizeDocPath, type KeyDoc } from "./model.ts";

export interface ThreadDocsInput {
  threadId: string;
}

export interface KeyDocPathInput {
  threadId: string;
  path: string;
}

export interface KeyDocsOutput {
  docs: KeyDoc[];
}

function threadIdProblem(value: Record<string, unknown>): string | null {
  return typeof value.threadId === "string" && value.threadId.trim() !== "" ? null : "threadId must be a thread id";
}

export function listKeyDocsProblem(value: unknown): string | null {
  return isRecord(value) ? threadIdProblem(value) : "input must be an object";
}

export function mutateKeyDocProblem(value: unknown): string | null {
  if (!isRecord(value)) return "input must be an object";
  const idIssue = threadIdProblem(value);
  if (idIssue !== null) return idIssue;
  const normalized = normalizeDocPath(value.path);
  return typeof normalized === "string" ? null : normalized.error;
}

export const keyDocsContract = {
  "keydocs.list": {
    input: schema<ThreadDocsInput>(listKeyDocsProblem),
    output: schema<KeyDocsOutput>(() => null),
  },
  "keydocs.add": {
    input: schema<KeyDocPathInput>(mutateKeyDocProblem),
    output: schema<KeyDocsOutput>(() => null),
  },
  "keydocs.remove": {
    input: schema<KeyDocPathInput>(mutateKeyDocProblem),
    output: schema<KeyDocsOutput>(() => null),
  },
};

/** Realtime channel published whenever a thread's key docs change. */
export const KEY_DOCS_CHANNEL = "keydocs-changed";

/** True when a realtime payload applies to the given thread (or carries no threadId). */
export function isChangeForThread(payload: unknown, threadId: string): boolean {
  if (!isRecord(payload) || typeof payload.threadId !== "string") return true;
  return payload.threadId === threadId;
}
