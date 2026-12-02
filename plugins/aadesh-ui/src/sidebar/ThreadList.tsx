// The sidebar's scroll area: one card per thread, with sub-sessions under
// cards that are open. Search lives in the top bar (TopBar) when its navigation
// is active; otherwise the list shows its own search row. bb keeps the footer.
import { useMemo, useRef, type CSSProperties } from "react";
import {
  experimental_useProviders as useProviders,
  experimental_useSidebarThreads as useSidebarThreads,
  useSettings,
  type PluginThreadListProps,
} from "@get-bb/plugin-sdk/app";
import { buildRows, dividersAbove, type ListRow } from "./list-model.ts";
import { isExpanded } from "./expand-model.ts";
import { listMessage } from "./status-model.ts";
import { typeScale } from "./type-scale.ts";
import { cx, useExpandChoices, useHasTopBar, useNow, useSearchQuery, useSideInsets, useWorkingSince } from "./hooks.ts";
import { ListSearchRow } from "./SearchField.tsx";
import { ThreadRow } from "./ThreadRow.tsx";
import { ListContext, type ListContextValue, type Provider } from "./row-parts.tsx";

const AGE_REFRESH_MS = 30_000;

/** Equal space on both sides of the cards; useSideInsets sets the variables. */
const LIST_INSETS = {
  paddingLeft: "var(--aade-inset, 8px)",
  paddingRight: "var(--aade-inset-right, 8px)",
};

export function ThreadList({ activeThreadId, onNavigate }: PluginThreadListProps) {
  const { status, threads, projects } = useSidebarThreads();
  const { values } = useSettings();
  const [query, setQuery] = useSearchQuery();
  const [choices, toggle] = useExpandChoices();
  const hasTopBar = useHasTopBar();
  const listRef = useRef<HTMLDivElement>(null);
  useSideInsets(listRef);
  const context = useListContextValue(activeThreadId, onNavigate, threads, status);
  const rows = useMemo(() => buildRows(threads, projects, query), [threads, projects, query]);
  const message = listMessage({ status, isEmpty: rows.length === 0, hasQuery: query.trim() !== "" });

  return (
    <ListContext.Provider value={context}>
      <div
        ref={listRef}
        style={{ ...typeScale(values?.titleSize), ...LIST_INSETS } as CSSProperties}
        className={cx("flex flex-col pb-3", hasTopBar && "pt-1")}
      >
        {hasTopBar ? null : <ListSearchRow value={query} onChange={setQuery} />}
        {withLayout(rows, activeThreadId, choices).map(({ row, expanded, showDivider }) => (
          <ThreadRow
            key={row.thread.id}
            row={row}
            expanded={expanded}
            showDivider={showDivider}
            onToggleChildren={() => toggle(row.thread.id, expanded)}
          />
        ))}
        {message ? <p className="px-2.5 py-6 text-center text-[length:var(--aade-meta)] text-muted-foreground">{message}</p> : null}
      </div>
    </ListContext.Provider>
  );
}

/** Each row with whether its sub-sessions show and whether a divider sits above it. */
function withLayout(rows: readonly ListRow[], activeThreadId: string | null, choices: ReadonlyMap<string, boolean>) {
  const laidOut = rows.map((row) => ({ row, expanded: isExpanded(row, activeThreadId, choices.get(row.thread.id)) }));
  const dividers = dividersAbove(
    laidOut.map(({ row, expanded }) => ({
      threadId: row.thread.id,
      showsChildren: expanded && row.descendants.length > 0,
      lastChildId: row.descendants.at(-1)?.thread.id ?? null,
    })),
    activeThreadId,
  );
  return laidOut.map((entry, index) => ({ ...entry, showDivider: dividers[index] }));
}

function useListContextValue(
  activeThreadId: string | null,
  onNavigate: () => void,
  threads: Parameters<typeof useWorkingSince>[0],
  status: Parameters<typeof useWorkingSince>[1],
): ListContextValue {
  const { providers } = useProviders();
  const now = useNow(AGE_REFRESH_MS);
  const workingSince = useWorkingSince(threads, status);
  const providerById = useMemo(() => new Map<string, Provider>(providers.map((p) => [p.id, p])), [providers]);
  return useMemo(
    () => ({ activeThreadId, now, workingSince, providerById, onNavigate }),
    [activeThreadId, now, workingSince, providerById, onNavigate],
  );
}
