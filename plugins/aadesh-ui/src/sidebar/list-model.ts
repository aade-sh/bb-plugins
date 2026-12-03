// Pure list rules: which threads get a row, their order, child threads, and
// search. No React or SDK runtime here, so `node --test` can run it.
import type { PluginSidebarProject, PluginSidebarThread } from "@get-bb/plugin-sdk/app";

/** A sub-session under a row. Depth 0 is a direct child, 1 a grandchild, and so on. */
export interface ChildEntry {
  thread: PluginSidebarThread;
  depth: number;
}

export interface ListRow {
  thread: PluginSidebarThread;
  projectName: string | null;
  /** Every visible descendant, in tree order (each child, then its own children). */
  descendants: ChildEntry[];
  /** A search matched one of the descendants, so the row opens to show it. */
  childMatchesQuery: boolean;
}

type ChildMap = ReadonlyMap<string, readonly PluginSidebarThread[]>;

export function buildRows(
  threads: readonly PluginSidebarThread[],
  projects: readonly PluginSidebarProject[],
  query: string,
): ListRow[] {
  const visible = threads.filter(isVisible);
  const visibleIds = new Set(visible.map((thread) => thread.id));
  const childrenByParent = groupChildren(visible, visibleIds);
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  const needle = normalize(query);
  return visible
    .filter((thread) => !hasVisibleParent(thread, visibleIds))
    .map((thread) => toRow(thread, projectNames.get(thread.projectId) ?? null, childrenByParent, needle))
    .filter((row) => row.childMatchesQuery || threadMatches(row.thread, row.projectName, needle))
    .sort(compareRows);
}

function toRow(thread: PluginSidebarThread, projectName: string | null, children: ChildMap, needle: string): ListRow {
  const descendants = collectDescendants(thread.id, children, 0, new Set([thread.id]));
  // A child's own fields only: a project-name match says nothing about which child to show.
  const childMatchesQuery = needle !== "" && descendants.some((entry) => threadMatches(entry.thread, null, needle));
  return { thread, projectName, descendants, childMatchesQuery };
}

function isVisible(thread: PluginSidebarThread): boolean {
  return !thread.isArchived && !thread.isHidden;
}

/** A child whose parent is archived or hidden keeps a row of its own. */
function hasVisibleParent(thread: PluginSidebarThread, visibleIds: ReadonlySet<string>): boolean {
  return thread.parentThreadId !== null && visibleIds.has(thread.parentThreadId);
}

/** Children per parent, oldest first, so a parent's sub-sessions keep the order they were started in. */
function groupChildren(visible: readonly PluginSidebarThread[], visibleIds: ReadonlySet<string>): ChildMap {
  const groups = new Map<string, PluginSidebarThread[]>();
  for (const thread of visible) {
    if (!hasVisibleParent(thread, visibleIds)) continue;
    const parentId = thread.parentThreadId as string;
    groups.set(parentId, [...(groups.get(parentId) ?? []), thread]);
  }
  for (const children of groups.values()) children.sort((a, b) => a.createdAt - b.createdAt);
  return groups;
}

/** `seen` stops a parent loop in bad data from recursing forever. */
function collectDescendants(parentId: string, children: ChildMap, depth: number, seen: Set<string>): ChildEntry[] {
  const entries: ChildEntry[] = [];
  for (const child of children.get(parentId) ?? []) {
    if (seen.has(child.id)) continue;
    seen.add(child.id);
    entries.push({ thread: child, depth }, ...collectDescendants(child.id, children, depth + 1, seen));
  }
  return entries;
}

function normalize(text: string): string {
  return text.trim().toLowerCase();
}

/** Search looks at the title, project, branch, and machine. */
function threadMatches(thread: PluginSidebarThread, projectName: string | null, needle: string): boolean {
  if (needle === "") return true;
  const haystack = [thread.displayTitle, projectName, thread.environment?.branchName, thread.host?.name];
  return haystack.some((value) => typeof value === "string" && value.toLowerCase().includes(needle));
}

/** Pinned rows first, in their manual pin order; then the most recently updated. */
export function compareRows(a: ListRow, b: ListRow): number {
  return comparePinned(a.thread, b.thread) || b.thread.updatedAt - a.thread.updatedAt;
}

function comparePinned(a: PluginSidebarThread, b: PluginSidebarThread): number {
  if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
  if (!a.isPinned) return 0;
  return compareText(a.pinSortKey ?? "", b.pinSortKey ?? "");
}

function compareText(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** A run of the list under one heading: the pinned threads, or one project folder's. */
export type ListGroup =
  | { kind: "pinned"; key: string; rows: ListRow[] }
  | { kind: "folder"; key: string; projectName: string | null; rows: ListRow[] };

type FolderGroup = Extract<ListGroup, { kind: "folder" }>;

/**
 * Splits rows (in compareRows order) into the pinned group, when any thread is
 * pinned, then one group per project folder. Unpinned rows arrive newest
 * first, so folders come in the order of their most recently updated thread;
 * rows keep their order inside each group.
 */
export function groupRows(rows: readonly ListRow[]): ListGroup[] {
  const pinned: ListRow[] = [];
  const folders = new Map<string, FolderGroup>();
  for (const row of rows) {
    if (row.thread.isPinned) pinned.push(row);
    else folderOf(folders, row).rows.push(row);
  }
  const head: ListGroup[] = pinned.length > 0 ? [{ kind: "pinned", key: "pinned", rows: pinned }] : [];
  return [...head, ...folders.values()];
}

function folderOf(folders: Map<string, FolderGroup>, row: ListRow): FolderGroup {
  const key = `folder:${row.thread.projectId}`;
  const known = folders.get(key);
  if (known) return known;
  const folder: FolderGroup = { kind: "folder", key, projectName: row.projectName, rows: [] };
  folders.set(key, folder);
  return folder;
}

/** What the divider rule needs to know about each row, in list order. */
export interface RowLayout {
  threadId: string;
  /** The row's sub-sessions are open under it, so its bottom edge is its last sub-session. */
  showsChildren: boolean;
  lastChildId: string | null;
}

/**
 * Whether each row gets a hairline above it: every row but the first, except
 * where the line would touch the highlighted (open) thread, which already has
 * its own edge.
 */
export function dividersAbove(layouts: readonly RowLayout[], activeThreadId: string | null): boolean[] {
  return layouts.map(
    (layout, index) => index > 0 && layout.threadId !== activeThreadId && !bottomIsActive(layouts[index - 1], activeThreadId),
  );
}

function bottomIsActive(layout: RowLayout, activeThreadId: string | null): boolean {
  const bottomId = layout.showsChildren ? layout.lastChildId : layout.threadId;
  return bottomId !== null && bottomId === activeThreadId;
}
