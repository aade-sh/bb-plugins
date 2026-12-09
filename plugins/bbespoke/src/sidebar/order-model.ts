// Where each thread sits in its folder. "Last updated" changes on every agent
// update (and on reads and renames), so sorting by it reshuffles the list all
// the time. A thread's place is instead its last finish or call for you; while
// it works, it keeps the place it had when the work started. Pure, so
// `node --test` can run it.
import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { isWorking } from "./working-since.ts";

export type HeldKeys = ReadonlyMap<string, number>;

/** An idle thread's place: the later of its last call for you and its last status change. */
export function settledKey(thread: PluginSidebarThread): number {
  return Math.max(thread.latestAttentionAt ?? 0, thread.experimental_statusChangedAt ?? 0, thread.createdAt);
}

/**
 * Each thread's place, and the places to hold next time. A working thread
 * keeps the place it held before it started; one first seen working (the page
 * just loaded) takes its last call for you.
 */
export function orderKeys(
  threads: readonly PluginSidebarThread[],
  held: HeldKeys,
): { keys: Map<string, number>; held: Map<string, number> } {
  const keys = new Map<string, number>();
  for (const thread of threads) {
    const key = isWorking(thread) ? (held.get(thread.id) ?? Math.max(thread.latestAttentionAt ?? 0, thread.createdAt)) : settledKey(thread);
    keys.set(thread.id, key);
  }
  return { keys, held: keys };
}
