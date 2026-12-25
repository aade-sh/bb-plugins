// Pure rules for per-thread Key docs: path checks, ordering, missing-file
// filtering, and row labels. No React or SDK runtime here, so node --test runs it.

export interface KeyDoc {
  /** Normalized relative path inside the thread's storage, `/`-separated. */
  path: string;
  /** Epoch milliseconds when marked; rows sort newest first. */
  addedAt: number;
}

export interface DocPathParts {
  name: string;
  folder: string | undefined;
}

const MAX_PATH_LENGTH = 512;
const MAX_KEY_DOCS = 200;
const DRIVE_PREFIX = /^[A-Za-z]:/;

const TEXT_DOC_EXTENSIONS = new Set([
  "md",
  "markdown",
  "mdx",
  "txt",
  "rst",
  "adoc",
  "org",
  "rtf",
]);

function hasBadSegment(segments: readonly string[]): boolean {
  return segments.some((segment) => segment === "" || segment === "." || segment === "..");
}

/**
 * Validates and normalizes a path relative to the thread's storage root.
 * Rejects empty strings, absolute paths, home paths, drive prefixes, trailing
 * slashes, and `..` segments.
 */
export function normalizeDocPath(raw: unknown): string | { error: string } {
  if (typeof raw !== "string") return { error: "path must be a string" };
  const trimmed = raw.trim().replaceAll("\\", "/");
  if (trimmed === "" || trimmed.includes("\0")) return { error: "path must be a relative file path" };
  if (trimmed.length > MAX_PATH_LENGTH) return { error: "path is too long" };
  if (trimmed.startsWith("/") || trimmed.startsWith("~") || DRIVE_PREFIX.test(trimmed)) {
    return { error: "path must be relative to thread storage" };
  }
  if (trimmed.endsWith("/")) return { error: "path must name a file, not a folder" };
  const cleaned = trimmed.replace(/^(?:\.\/)+/, "").replace(/\/+/g, "/");
  const segments = cleaned.split("/");
  if (cleaned === "" || hasBadSegment(segments)) {
    return { error: "path must stay inside thread storage" };
  }
  return cleaned;
}

/** Sorts key docs newest added first, with path as a deterministic tie-breaker. */
export function sortKeyDocs(docs: readonly KeyDoc[]): KeyDoc[] {
  return [...docs].sort((a, b) => (b.addedAt !== a.addedAt ? b.addedAt - a.addedAt : a.path.localeCompare(b.path)));
}

/** Adds a path (or refreshes its timestamp if already marked), newest first. */
export function addKeyDoc(docs: readonly KeyDoc[], path: string, now: number): KeyDoc[] {
  const rest = docs.filter((doc) => doc.path !== path);
  return sortKeyDocs([{ path, addedAt: now }, ...rest]).slice(0, MAX_KEY_DOCS);
}

/** Removes one path from the list, keeping the rest in order. */
export function removeKeyDoc(docs: readonly KeyDoc[], path: string): KeyDoc[] {
  return docs.filter((doc) => doc.path !== path);
}

/**
 * Returns the docs to show, newest first. When storage files are loaded, drops
 * any doc whose file is no longer in thread storage.
 */
export function visibleKeyDocs(
  docs: readonly KeyDoc[],
  storageFiles: readonly { path: string }[] | null,
): KeyDoc[] {
  if (docs.length === 0) return [];
  const sorted = sortKeyDocs(docs);
  if (storageFiles === null) return sorted;
  const present = new Set(storageFiles.map((file) => file.path));
  return sorted.filter((doc) => present.has(doc.path));
}

/** Splits a relative storage path into its file name and optional folder context. */
export function splitDocPath(path: string): DocPathParts {
  const slash = path.lastIndexOf("/");
  if (slash < 0) return { name: path, folder: undefined };
  return { name: path.slice(slash + 1), folder: path.slice(0, slash) };
}

/** Picks the leading icon kind for a doc row, matching the Info tab style. */
export function docIconKind(name: string): "file-text" | "file" {
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return "file";
  const ext = name.slice(dot + 1).toLowerCase();
  return TEXT_DOC_EXTENSIONS.has(ext) ? "file-text" : "file";
}

function parseStoredDoc(value: unknown): KeyDoc | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const normalized = normalizeDocPath(record.path);
  if (typeof normalized !== "string") return null;
  if (typeof record.addedAt !== "number" || !Number.isFinite(record.addedAt)) return null;
  return { path: normalized, addedAt: record.addedAt };
}

/** Defensively parses persisted KV data into a clean, deduplicated, sorted list. */
export function cleanStoredDocs(raw: unknown): KeyDoc[] {
  if (!Array.isArray(raw)) return [];
  const byPath = new Map<string, KeyDoc>();
  for (const item of raw) {
    const doc = parseStoredDoc(item);
    if (!doc) continue;
    const prev = byPath.get(doc.path);
    if (!prev || doc.addedAt > prev.addedAt) byPath.set(doc.path, doc);
  }
  return sortKeyDocs([...byPath.values()]).slice(0, MAX_KEY_DOCS);
}
