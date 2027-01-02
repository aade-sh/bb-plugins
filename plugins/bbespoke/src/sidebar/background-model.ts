// Pure placement and status rules for the Background section.
import { rowNeedsYou } from "./concealed-model.ts";
import { isExpanded } from "./expand-model.ts";
import type { FolderSort } from "./folder-order.ts";
import { groupByFolder, type ListRow } from "./list-model.ts";
import { statusView } from "./status-model.ts";

export const BACKGROUND_CHOICE_ID = "section:background";

export type BackgroundSignal = "attention" | "unread" | null;

export function withBackground(ids: ReadonlySet<string>, threadId: string, background: boolean): Set<string> {
  const next = new Set(ids);
  if (background) next.add(threadId);
  else next.delete(threadId);
  return next;
}

export function isBackgroundOpen(choices: ReadonlyMap<string, boolean>, searching: boolean): boolean {
  return searching || choices.get(BACKGROUND_CHOICE_ID) === true;
}

export function isBackgroundRowExpanded(row: ListRow, activeThreadId: string | null, choice: boolean | undefined): boolean {
  return row.childMatchesQuery || isExpanded(row, activeThreadId, choice);
}

function rowHasUnreadResult({ thread, descendants }: ListRow): boolean {
  return statusView(thread.indicator)?.tone === "success"
    || descendants.some((entry) => statusView(entry.thread.indicator)?.tone === "success");
}

function backgroundSignal(rows: readonly ListRow[]): BackgroundSignal {
  if (rows.some(rowNeedsYou)) return "attention";
  if (rows.some(rowHasUnreadResult)) return "unread";
  return null;
}

/** Split after Hidden and before Inactive. Each row keeps its sub-sessions and order. */
export function splitBackground(rows: readonly ListRow[], backgroundIds: ReadonlySet<string>, sort?: FolderSort) {
  const shown: ListRow[] = [];
  const background: ListRow[] = [];
  for (const row of rows) (backgroundIds.has(row.thread.id) ? background : shown).push(row);
  return {
    shown,
    folders: groupByFolder(background, sort),
    count: background.length,
    signal: backgroundSignal(background),
  };
}
