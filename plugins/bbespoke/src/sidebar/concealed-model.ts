// Pure rules for the Hidden section: which rows move there, how they return,
// sub-sessions moving with their parent, and whether the heading shows the
// amber dot. No React here, so `node --test` can run it.
import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import type { FolderSort } from "./folder-order.ts";
import { groupByFolder, type ListGroup, type ListRow } from "./list-model.ts";
import { statusView } from "./status-model.ts";

/** The open/closed choice is kept with the sub-session choices, under this id. */
export const CONCEALED_CHOICE_ID = "section:concealed";

/** Adds or removes one thread id in a fresh set, for instant local updates. */
export function withConcealed(ids: ReadonlySet<string>, threadId: string, concealed: boolean): Set<string> {
  const next = new Set(ids);
  if (concealed) next.add(threadId);
  else next.delete(threadId);
  return next;
}

/** True when a thread's status calls for the user: attention or error. */
export function threadNeedsYou(thread: PluginSidebarThread): boolean {
  const tone = statusView(thread.indicator)?.tone;
  return tone === "attention" || tone === "error" || thread.hasPendingInteraction;
}

/** True when a row or any of its sub-sessions calls for the user. */
export function rowNeedsYou(row: ListRow): boolean {
  return threadNeedsYou(row.thread) || row.descendants.some((entry) => threadNeedsYou(entry.thread));
}

export interface SplitConcealed {
  shown: ListRow[];
  /** One group per project folder, in the folder order (groupByFolder). */
  concealed: Extract<ListGroup, { kind: "folder" }>[];
  concealedCount: number;
  needsYouCount: number;
}

/**
 * Splits rows into those that stay in the list and those in Hidden. Sub-sessions
 * stay attached to their parent row, and rows keep their order on both sides.
 */
export function splitConcealed(
  rows: readonly ListRow[],
  concealedIds: ReadonlySet<string>,
  sort?: FolderSort,
): SplitConcealed {
  const shown: ListRow[] = [];
  const tucked: ListRow[] = [];
  for (const row of rows) (concealedIds.has(row.thread.id) ? tucked : shown).push(row);
  const needsYouCount = tucked.filter(rowNeedsYou).length;
  return {
    shown,
    concealed: groupByFolder(tucked, sort),
    concealedCount: tucked.length,
    needsYouCount,
  };
}
