// The RPC contract for page snapshots (schemas: ../rpc-schema.ts). Pure; the
// server registers it, the page imports only its type.

import { anything, isRecord, nothing, schema } from "../rpc-schema.ts";

/** A snapshot travels gzip-compressed and base64-encoded; 30MB of text at most. */
export const MAX_SNAPSHOT_CHARS = 30_000_000;

export interface SnapshotMeta {
  width: number;
  height: number;
  pixelRatio: number;
  takenAt: number;
}

function metaProblem(value: unknown): string | null {
  if (!isRecord(value)) return "meta must be an object";
  const numbers = ["width", "height", "pixelRatio", "takenAt"] as const;
  const bad = numbers.find((key) => typeof value[key] !== "number" || !Number.isFinite(value[key]));
  return bad ? `meta.${bad} must be a finite number` : null;
}

export function saveInputProblem(value: unknown): string | null {
  if (!isRecord(value)) return "input must be an object";
  const data = value.gzipBase64;
  if (typeof data !== "string" || data.length === 0) return "gzipBase64 must be a non-empty string";
  if (data.length > MAX_SNAPSHOT_CHARS) return "snapshot is too large";
  if (!/^[A-Za-z0-9+/]+=*$/.test(data)) return "gzipBase64 must be base64";
  return metaProblem(value.meta);
}

export interface SavedSnapshot {
  id: number;
  meta: SnapshotMeta;
  gzipBase64: string;
}

export interface SnapshotListItem {
  id: number;
  meta: SnapshotMeta;
  /** Size of the stored base64 data in bytes. */
  size: number;
}

export type SnapshotResult = SavedSnapshot | { id: null };

const snapshotResult = schema<SnapshotResult>(() => null);

function getInputProblem(value: unknown): string | null {
  if (!isRecord(value)) return "input must be an object";
  const { id } = value;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) return "id must be a positive integer";
  return null;
}

export const snapshotContract = {
  "snapshot.request": { input: nothing, output: schema<{ requested: true }>(() => null) },
  "snapshot.save": {
    input: schema<{ gzipBase64: string; meta: SnapshotMeta }>(saveInputProblem),
    output: schema<{ id: number }>(() => null),
  },
  "snapshot.latest": { input: nothing, output: snapshotResult },
  "snapshot.list": { input: nothing, output: schema<SnapshotListItem[]>(() => null) },
  "snapshot.get": { input: schema<{ id: number }>(getInputProblem), output: snapshotResult },
  "snapshot.clear": { input: nothing, output: schema<{ deleted: number }>(() => null) },
  "snapshot.ping": { input: nothing, output: anything },
};

/** The realtime channel the server uses to ask open pages for a snapshot. */
export const SNAPSHOT_REQUEST_CHANNEL = "snapshot-request";
/** Snapshots kept; older ones are deleted on save. */
export const SNAPSHOTS_KEPT = 10;
