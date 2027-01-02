// Pure rules for dragging a folder by its grip (ThreadList.tsx FolderDrag):
// where the folder lands, and the custom order that is saved after the drop.
// No React here, so `node --test` can run it.

/** `ids` with `id` moved to `index` among the others. */
export function moveId(ids: readonly string[], id: string, index: number): string[] {
  const others = ids.filter((other) => other !== id);
  const at = Math.max(0, Math.min(index, others.length));
  return [...others.slice(0, at), id, ...others.slice(at)];
}

/** The place among the other folders for a pointer at `y`: one past each folder whose middle is above it. */
export function slotAt(middles: readonly number[], y: number): number {
  return middles.filter((middle) => y > middle).length;
}

/** The order one step up (-1) or down (+1) from where `id` is now. */
export function stepId(ids: readonly string[], id: string, step: -1 | 1): string[] {
  return moveId(ids, id, ids.indexOf(id) + step);
}

/**
 * The custom order to save: the folders in the list in their new order, then
 * the folders with deferred threads, then what the old order had that is not
 * shown now. Folders keep a place while all their threads are deferred.
 */
export function customAfterMove(
  shown: readonly string[],
  deferred: readonly string[],
  previous: readonly string[],
): string[] {
  const order = [...shown];
  for (const id of [...deferred, ...previous]) if (!order.includes(id)) order.push(id);
  return order;
}

/** The groups with the folders in `order` while a drag is on; Pinned stays first. */
export function inDragOrder<T extends { kind: string; folderId?: string }>(groups: readonly T[], order: readonly string[] | null): T[] {
  if (!order) return [...groups];
  const rank = new Map(order.map((id, index) => [id, index]));
  const place = (group: T) => (group.folderId === undefined ? -2 : (rank.get(group.folderId) ?? -1));
  return [...groups].sort((a, b) => place(a) - place(b));
}

export function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}
