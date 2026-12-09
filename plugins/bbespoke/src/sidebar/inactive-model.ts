// The Inactive section's rules: which rows leave their folder for the closed
// section at the bottom of the list. Pure, so `node --test` can run it.
import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { groupRows, type ListGroup, type ListRow } from "./list-model.ts";
import { childWantsLook } from "./expand-model.ts";
import { DEFAULT_INACTIVE_AFTER, INACTIVE_AFTER, type InactiveAfter } from "./inactive-after.ts";
import type { FolderSort } from "./folder-order.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

/** The open/closed choice is kept with the sub-session choices, under this id. */
export const INACTIVE_CHOICE_ID = "section:inactive";

export function parseInactiveAfter(value: unknown): InactiveAfter {
  return INACTIVE_AFTER.find((option) => option === value) ?? DEFAULT_INACTIVE_AFTER;
}

/** How long a thread must sit unchanged before it moves; null when the section is off. */
export function inactiveCutoffMs(value: unknown): number | null {
  const after = parseInactiveAfter(value);
  return after === "never" ? null : Number(after) * DAY_MS;
}

export interface InactiveRules {
  now: number;
  cutoffMs: number | null;
  activeThreadId: string | null;
  isMonitoring: (threadId: string) => boolean;
}

/** A thread that still needs to be seen: open, working, waiting on you, unread, queued, or monitoring. */
function keepsInFolder(thread: PluginSidebarThread, rules: InactiveRules): boolean {
  return thread.id === rules.activeThreadId || childWantsLook(thread) || thread.queuedWork !== "none" || rules.isMonitoring(thread.id);
}

/**
 * A row moves when it and all its sub-sessions have sat unchanged for the
 * cutoff, none of them still needs to be seen, and it is not pinned.
 */
export function isInactiveRow(row: ListRow, rules: InactiveRules): boolean {
  if (rules.cutoffMs === null || row.thread.isPinned) return false;
  const threads = [row.thread, ...row.descendants.map((entry) => entry.thread)];
  if (threads.some((thread) => keepsInFolder(thread, rules))) return false;
  const lastChange = Math.max(...threads.map((thread) => thread.updatedAt));
  return rules.now - lastChange >= rules.cutoffMs;
}

export interface SplitRows {
  active: ListRow[];
  /** One group per project folder, in the folder order (groupRows). */
  inactive: Extract<ListGroup, { kind: "folder" }>[];
  inactiveCount: number;
}

/** Rows keep their order on both sides of the split; Inactive's folders follow `sort`. */
export function splitInactive(rows: readonly ListRow[], rules: InactiveRules, sort?: FolderSort): SplitRows {
  const active: ListRow[] = [];
  const old: ListRow[] = [];
  for (const row of rows) (isInactiveRow(row, rules) ? old : active).push(row);
  const inactive = groupRows(old, sort).filter((group): group is Extract<ListGroup, { kind: "folder" }> => group.kind === "folder");
  return { active, inactive, inactiveCount: old.length };
}
