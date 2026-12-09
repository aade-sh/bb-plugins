// The RPC contract for monitoring marks. Agents set them through the
// mark_monitoring tool (server.ts); these calls serve the sidebar and the CLI:
//   bb plugin rpc call bbespoke monitor.set --input-file mark.json
// with {"threadId": "thr_…", "until": "24h", "note": "Hourly memory check"}.
import { isRecord, nothing, schema } from "../rpc-schema.ts";
import type { Monitor } from "./model.ts";

export interface SetMonitorInput {
  threadId: string;
  until: string | number;
  note?: string;
}

function threadIdProblem(value: Record<string, unknown>): string | null {
  return typeof value.threadId === "string" && value.threadId.trim() !== "" ? null : "threadId must be a thread id";
}

export function setMonitorProblem(value: unknown): string | null {
  if (!isRecord(value)) return "input must be an object";
  if (typeof value.until !== "string" && typeof value.until !== "number") return "until must be a time or a span";
  if (value.note !== undefined && typeof value.note !== "string") return "note must be text";
  return threadIdProblem(value);
}

export function clearMonitorProblem(value: unknown): string | null {
  return isRecord(value) ? threadIdProblem(value) : "input must be an object";
}

export const monitorContract = {
  "monitor.set": {
    input: schema<SetMonitorInput>(setMonitorProblem),
    output: schema<{ monitor: Monitor }>(() => null),
  },
  "monitor.clear": {
    input: schema<{ threadId: string }>(clearMonitorProblem),
    output: schema<{ cleared: boolean }>(() => null),
  },
  "monitor.list": { input: nothing, output: schema<{ monitors: Monitor[] }>(() => null) },
};

/** The realtime channel the server uses to tell open pages that marks changed. */
export const MONITORS_CHANNEL = "monitors-changed";
