// React glue for the sidebar: the shared stores (expanded rows, search, top
// bar), the measured side insets, a ticking clock, working start times, and
// cx() for class names.
import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type RefObject } from "react";
import { insetVariables, sideInsets } from "./side-insets.ts";
import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { reconcileWorkingSince, type WorkingSince } from "./working-since.ts";
import { searchStore } from "./search-store.ts";
import { createExpandStore } from "./expand-model.ts";

const expandStore = createExpandStore(browserStorage(), "bbespoke:sidebar-expanded");

/** localStorage, or null where it is blocked. */
function browserStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Your remembered open/closed choice per thread, and the function that flips one. */
export function useExpandChoices(): [ReadonlyMap<string, boolean>, (threadId: string, expandedNow: boolean) => void] {
  const choices = useSyncExternalStore(expandStore.subscribe, expandStore.getChoices);
  return [choices, expandStore.toggle];
}

/** The shared search text and its setter. */
export function useSearchQuery(): [string, (next: string) => void] {
  const query = useSyncExternalStore(searchStore.subscribe, searchStore.getQuery);
  return [query, searchStore.setQuery];
}

/** True while the top bar (with its search field) is on screen. */
export function useHasTopBar(): boolean {
  return useSyncExternalStore(searchStore.subscribe, searchStore.getBarCount) > 0;
}

/** Call from the top bar so the list hides its own search field. */
export function useRegisterTopBar(): void {
  useEffect(() => searchStore.addBar(), []);
}

/** Width of the scroll bar strip bb keeps on the right of a scroll area. */
function gutterWidth(scroller: HTMLElement): number {
  const style = getComputedStyle(scroller);
  const borders = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
  return scroller.offsetWidth - scroller.clientWidth - borders;
}

/**
 * Measures the scroll bar strip around the list and puts the matching side
 * insets on <html> as --bbespoke-inset and --bbespoke-inset-right, which the list and
 * the top bar read. Without a list on screen both fall back to 8px.
 */
export function useSideInsets(list: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const scroller = list.current?.closest<HTMLElement>('[data-sidebar="content"]');
    if (!scroller) return;
    const root = document.documentElement;
    const apply = () => {
      for (const [name, value] of Object.entries(insetVariables(sideInsets(gutterWidth(scroller))))) {
        root.style.setProperty(name, value);
      }
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(scroller);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--bbespoke-inset");
      root.style.removeProperty("--bbespoke-inset-right");
    };
  }, [list]);
}

/** Joins the truthy class names. */
export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}

/** The current time, refreshed every `intervalMs`, for ages like "3h". */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

const NO_WORK: WorkingSince = new Map();

/**
 * Start times of working threads. Only a loaded list counts as evidence: while
 * bb loads, the list is empty, and reconciling then would reset every timer.
 */
export function useWorkingSince(
  threads: readonly PluginSidebarThread[],
  status: "error" | "loading" | "ready",
): WorkingSince {
  const [since, setSince] = useState<WorkingSince>(NO_WORK);
  useEffect(() => {
    if (status !== "ready") return;
    setSince((previous) => reconcileWorkingSince(previous, threads, Date.now()));
  }, [threads, status]);
  return since;
}
