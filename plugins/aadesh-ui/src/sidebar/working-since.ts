// When each thread started its current run of work, for "Working 11m".
// Newer bb hosts send `experimental_statusChangedAt`; older ones (0.50) do not,
// so the list also notes the first time it sees a thread working.
import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { statusView } from "./status-model.ts";

export type WorkingSince = ReadonlyMap<string, number>;

export function isWorking(thread: PluginSidebarThread): boolean {
  return statusView(thread.indicator)?.showDuration === true;
}

/** Keeps known start times, adds new working threads at `nowMs`, drops stopped ones. */
export function reconcileWorkingSince(
  previous: WorkingSince,
  threads: readonly PluginSidebarThread[],
  nowMs: number,
): WorkingSince {
  const next = new Map<string, number>();
  for (const thread of threads) {
    if (!isWorking(thread)) continue;
    next.set(thread.id, previous.get(thread.id) ?? nowMs);
  }
  return sameEntries(previous, next) ? previous : next;
}

/** The host's status time wins; the list's own note is the fallback. */
export function workingStart(thread: PluginSidebarThread, since: WorkingSince): number | undefined {
  const fromHost = thread.experimental_statusChangedAt;
  return fromHost ? fromHost : since.get(thread.id);
}

function sameEntries(a: WorkingSince, b: WorkingSince): boolean {
  if (a.size !== b.size) return false;
  for (const [id, start] of b) {
    if (a.get(id) !== start) return false;
  }
  return true;
}
