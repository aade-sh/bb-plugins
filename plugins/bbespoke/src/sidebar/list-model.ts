// Pure list rules: which threads get a row, their order, child threads, and
// search. No React or SDK runtime here, so `node --test` can run it.
import type { PluginSidebarProject, PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import type { FolderSort } from "./folder-order.ts";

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

/** A thread's place in the list: higher comes first. */
export type OrderKey = (thread: PluginSidebarThread) => number;

/** Without a stable order (order-model.ts), the most recently updated first. */
const byUpdated: OrderKey = (thread) => thread.updatedAt;

export function buildRows(
  threads: readonly PluginSidebarThread[],
  projects: readonly PluginSidebarProject[],
  query: string,
  keyOf: OrderKey = byUpdated,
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
    .sort((a, b) => compareRows(a, b, keyOf));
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

/** Pinned rows first, in their manual pin order; then by place, highest first. */
export function compareRows(a: ListRow, b: ListRow, keyOf: OrderKey = byUpdated): number {
  return comparePinned(a.thread, b.thread) || keyOf(b.thread) - keyOf(a.thread);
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
  | { kind: "folder"; key: string; folderId: string; projectName: string | null; rows: ListRow[] };

type FolderGroup = Extract<ListGroup, { kind: "folder" }>;

/**
 * Splits rows (in compareRows order) into the pinned group, when any thread is
 * pinned, then one group per project folder; rows keep their order inside each
 * group. With no `sort`, folders come in the order their first rows arrive.
 * With one, they follow the "Folder order" setting (folder-order.ts).
 */
export function groupRows(rows: readonly ListRow[], sort?: FolderSort): ListGroup[] {
  const pinned: ListRow[] = [];
  const rest: ListRow[] = [];
  for (const row of rows) (row.thread.isPinned ? pinned : rest).push(row);
  const head: ListGroup[] = pinned.length > 0 ? [{ kind: "pinned", key: "pinned", rows: pinned }] : [];
  return [...head, ...groupByFolder(rest, sort)];
}

/** Groups every row by project folder, keeping pinned rows in their folder too. */
export function groupByFolder(rows: readonly ListRow[], sort?: FolderSort): FolderGroup[] {
  const folders = new Map<string, FolderGroup>();
  for (const row of rows) folderOf(folders, row).rows.push(row);
  const grouped = [...folders.values()];
  return sort ? sortFolders(grouped, sort) : grouped;
}

const newestStart = (folder: FolderGroup) => Math.max(...folder.rows.map((row) => row.thread.createdAt));
const byNewest = (a: FolderGroup, b: FolderGroup) => newestStart(b) - newestStart(a);

function sortFolders(folders: FolderGroup[], sort: FolderSort): FolderGroup[] {
  if (sort.order === "newest") return folders.sort(byNewest);
  if (sort.order === "custom") return folders.sort(byCustom(sort.custom));
  return folders.sort((a, b) => compareNames(a.projectName, b.projectName));
}

/** In the dragged order. A folder the order does not have yet (a new project) goes first, newest first. */
function byCustom(custom: readonly string[]) {
  const rank = new Map(custom.map((id, index) => [id, index]));
  const place = (folder: FolderGroup) => rank.get(folder.folderId) ?? -1;
  return (a: FolderGroup, b: FolderGroup) => place(a) - place(b) || byNewest(a, b);
}

/** By name, ignoring case; "No project" last. */
function compareNames(a: string | null, b: string | null): number {
  if (a === null || b === null) return a === b ? 0 : a === null ? 1 : -1;
  return a.localeCompare(b, undefined, { sensitivity: "base" });
}

function folderOf(folders: Map<string, FolderGroup>, row: ListRow): FolderGroup {
  const folderId = String(row.thread.projectId);
  const key = `folder:${folderId}`;
  const known = folders.get(key);
  if (known) return known;
  const folder: FolderGroup = { kind: "folder", key, folderId, projectName: row.projectName, rows: [] };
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
