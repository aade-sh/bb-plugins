// The RPC contract for page snapshots. The schemas follow Standard Schema v1
// (what bb's RPC boundary accepts) by hand, so the plugin keeps building without
// node_modules. Pure; the server registers it, the page imports only its type.

interface Issue {
  message: string;
  path?: PropertyKey[];
}

interface Schema<T> {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: "aadesh-ui";
    readonly validate: (value: unknown) => { value: T } | { issues: Issue[] };
    readonly types?: { readonly input: T; readonly output: T };
  };
}

function schema<T>(check: (value: unknown) => string | null): Schema<T> {
  return {
    "~standard": {
      version: 1,
      vendor: "aadesh-ui",
      validate: (value) => {
        const problem = check(value);
        return problem === null ? { value: value as T } : { issues: [{ message: problem }] };
      },
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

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

const anything = schema<unknown>(() => null);
const nothing = schema<null>((value) => (value === null || value === undefined ? null : "expected no input"));

export const snapshotContract = {
  "snapshot.request": { input: nothing, output: schema<{ requested: true }>(() => null) },
  "snapshot.save": {
    input: schema<{ gzipBase64: string; meta: SnapshotMeta }>(saveInputProblem),
    output: schema<{ id: number }>(() => null),
  },
  "snapshot.latest": { input: nothing, output: schema<SavedSnapshot | { id: null }>(() => null) },
  "snapshot.clear": { input: nothing, output: schema<{ deleted: number }>(() => null) },
  "snapshot.ping": { input: nothing, output: anything },
};

/** The realtime channel the server uses to ask open pages for a snapshot. */
export const SNAPSHOT_REQUEST_CHANNEL = "snapshot-request";
/** Snapshots kept; older ones are deleted on save. */
export const SNAPSHOTS_KEPT = 10;
