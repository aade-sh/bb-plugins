// Search text shared by the top bar and the list. They render in different
// places in bb's sidebar, so they share this one module-level store.
// No React here, so `node --test` can run it; hooks.ts wraps it.

type Listener = () => void;

export interface SearchStore {
  getQuery(): string;
  setQuery(next: string): void;
  /** How many top bars are mounted; the list shows its own field only when none is. */
  getBarCount(): number;
  /** Registers a mounted top bar and returns the function that removes it. */
  addBar(): () => void;
  subscribe(listener: Listener): () => void;
}

export function createSearchStore(): SearchStore {
  let query = "";
  let barCount = 0;
  const listeners = new Set<Listener>();
  const notify = () => listeners.forEach((listener) => listener());
  return {
    getQuery: () => query,
    setQuery(next) {
      if (next === query) return;
      query = next;
      notify();
    },
    getBarCount: () => barCount,
    addBar() {
      barCount += 1;
      notify();
      return () => {
        barCount -= 1;
        notify();
      };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const searchStore = createSearchStore();
