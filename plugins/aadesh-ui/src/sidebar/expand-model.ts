// Whether a row shows its sub-sessions, and the remembered open/closed choices.
// No React here, so `node --test` can run it; hooks.ts wraps the store.
import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import type { ListRow } from "./list-model.ts";
import { isWorking } from "./working-since.ts";

/** A sub-session that should not stay hidden: working, waiting for you, or unread. */
export function childWantsLook(thread: PluginSidebarThread): boolean {
  return thread.isUnread || thread.hasPendingInteraction || isWorking(thread) || thread.indicator === "waiting-for-input";
}

/**
 * The open child always shows. Otherwise your own choice wins; without one,
 * the row opens for a search match or a child that wants a look.
 */
export function isExpanded(row: ListRow, activeThreadId: string | null, choice: boolean | undefined): boolean {
  if (row.descendants.some((entry) => entry.thread.id === activeThreadId)) return true;
  if (choice !== undefined) return choice;
  return row.childMatchesQuery || row.descendants.some((entry) => childWantsLook(entry.thread));
}

/** Choices kept per browser; the oldest go first past this many. */
const MAX_CHOICES = 300;

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ExpandStore {
  getChoices(): ReadonlyMap<string, boolean>;
  /** Flips what the row shows now, and remembers it. */
  toggle(threadId: string, expandedNow: boolean): void;
  subscribe(listener: () => void): () => void;
}

export function createExpandStore(storage: KeyValueStorage | null, key: string): ExpandStore {
  let choices: ReadonlyMap<string, boolean> = readChoices(storage, key);
  const listeners = new Set<() => void>();
  return {
    getChoices: () => choices,
    toggle(threadId, expandedNow) {
      const next = new Map(choices);
      next.delete(threadId);
      next.set(threadId, !expandedNow);
      choices = trimOldest(next);
      writeChoices(storage, key, choices);
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function trimOldest(choices: Map<string, boolean>): Map<string, boolean> {
  const extra = choices.size - MAX_CHOICES;
  if (extra <= 0) return choices;
  return new Map([...choices].slice(extra));
}

/** Stored data is untrusted: anything that is not a list of [id, boolean] pairs reads as empty. */
export function parseChoices(raw: string | null): Map<string, boolean> {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return new Map();
    return new Map(parsed.filter(isChoicePair));
  } catch {
    return new Map();
  }
}

function isChoicePair(value: unknown): value is [string, boolean] {
  return Array.isArray(value) && typeof value[0] === "string" && typeof value[1] === "boolean";
}

function readChoices(storage: KeyValueStorage | null, key: string): Map<string, boolean> {
  try {
    return parseChoices(storage?.getItem(key) ?? null);
  } catch {
    return new Map();
  }
}

function writeChoices(storage: KeyValueStorage | null, key: string, choices: ReadonlyMap<string, boolean>): void {
  try {
    storage?.setItem(key, JSON.stringify([...choices]));
  } catch {
    // Storage can be full or blocked; the choice still holds until reload.
  }
}
