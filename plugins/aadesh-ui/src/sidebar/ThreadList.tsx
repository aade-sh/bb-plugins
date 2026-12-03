// The sidebar's scroll area: one card per thread, with sub-sessions under
// cards that are open. Pinned threads lead under a "Pinned" heading (the pin
// lives in the heading, not the cards); the rest are grouped by project
// folder, each held by a grey bracket (sidebar.css), and their cards leave out
// the project line the folder heading already shows. Search lives in the top bar (TopBar) when its navigation
// is active; otherwise the list shows its own search row. bb keeps the footer.
import { useMemo, useRef, type CSSProperties } from "react";
import {
  experimental_useProviders as useProviders,
  experimental_useSidebarThreads as useSidebarThreads,
  useSettings,
  type PluginThreadListProps,
} from "@get-bb/plugin-sdk/app";
import { buildRows, dividersAbove, groupRows, type ListGroup, type ListRow } from "./list-model.ts";
import { isExpanded } from "./expand-model.ts";
import { listMessage } from "./status-model.ts";
import { typeScale } from "./type-scale.ts";
import { parseMachineIcons } from "./machine-icons.ts";
import { useExpandChoices, useHasTopBar, useNow, useSearchQuery, useSideInsets, useWorkingSince } from "./hooks.ts";
import { ListSearchRow } from "./SearchField.tsx";
import { LucideIcon } from "./LucideIcon.tsx";
import { ThreadRow } from "./ThreadRow.tsx";
import { ListContext, ProjectMark, type ListContextValue, type Provider } from "./row-parts.tsx";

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
  const machineIconsText = typeof values?.machineIcons === "string" ? values.machineIcons : undefined;
  const context = useListContextValue(activeThreadId, onNavigate, threads, status, machineIconsText);
  const rows = useMemo(() => buildRows(threads, projects, query), [threads, projects, query]);
  const message = listMessage({ status, isEmpty: rows.length === 0, hasQuery: query.trim() !== "" });

  return (
    <ListContext.Provider value={context}>
      <div
        ref={listRef}
        data-aade-list=""
        style={{ ...typeScale(values?.titleSize), ...LIST_INSETS } as CSSProperties}
        className="flex flex-col pb-3"
      >
        {hasTopBar ? null : <ListSearchRow value={query} onChange={setQuery} />}
        {groupRows(rows).map((group) => (
          <ThreadGroup key={group.key} group={group} activeThreadId={activeThreadId} choices={choices} onToggle={toggle} />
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

interface ThreadGroupProps {
  group: ListGroup;
  activeThreadId: string | null;
  choices: ReadonlyMap<string, boolean>;
  onToggle: (threadId: string, expanded: boolean) => void;
}

/**
 * One group's heading and cards. The heading separates the first card, so it
 * has no hairline (dividersAbove starts each group afresh). Pinned cards keep
 * their project line, as they come from different folders.
 */
function ThreadGroup({ group, activeThreadId, choices, onToggle }: ThreadGroupProps) {
  const isPinned = group.kind === "pinned";
  const cards = withLayout(group.rows, activeThreadId, choices).map(({ row, expanded, showDivider }) => (
    <ThreadRow
      key={row.thread.id}
      row={row}
      expanded={expanded}
      showDivider={showDivider}
      showProject={isPinned}
      onToggleChildren={() => onToggle(row.thread.id, expanded)}
    />
  ));
  if (isPinned) {
    return (
      <>
        <PinnedHeading count={group.rows.length} />
        {cards}
      </>
    );
  }
  return (
    <section data-aade-folder="" aria-label={group.projectName ?? "No project"} className="relative mt-3 flex flex-col pl-2.5 first:mt-1">
      <FolderHeading name={group.projectName} count={group.rows.length} />
      {cards}
    </section>
  );
}

/** The pinned group's heading at the meta size, lined up with the card text. */
function PinnedHeading({ count }: { count: number }) {
  return (
    <h2 className="m-0 flex items-center gap-1.5 px-2.5 pb-1.5 pt-3 text-[length:var(--aade-meta)] font-medium leading-4 text-muted-foreground first:pt-2">
      <LucideIcon name="pin" className="size-3 shrink-0 opacity-70" />
      Pinned
      <GroupCount count={count} />
    </h2>
  );
}

/** A folder's heading: its mark and name at the title size, where the bracket curls in. */
function FolderHeading({ name, count }: { name: string | null; count: number }) {
  return (
    <h2 className="m-0 flex items-center gap-1.5 px-2.5 pb-0.5 pt-1.5 text-[length:var(--aade-title)] font-semibold leading-5 text-foreground">
      <ProjectMark name={name} />
      <span className="min-w-0 truncate">{name ?? "No project"}</span>
      <GroupCount count={count} />
    </h2>
  );
}

function GroupCount({ count }: { count: number }) {
  return (
    <span
      className="ml-auto text-[length:var(--aade-meta)] font-normal leading-4 tabular-nums text-muted-foreground"
      aria-label={`${count} threads`}
    >
      {count}
    </span>
  );
}

function useListContextValue(
  activeThreadId: string | null,
  onNavigate: () => void,
  threads: Parameters<typeof useWorkingSince>[0],
  status: Parameters<typeof useWorkingSince>[1],
  machineIconsText: string | undefined,
): ListContextValue {
  const { providers } = useProviders();
  const now = useNow(AGE_REFRESH_MS);
  const workingSince = useWorkingSince(threads, status);
  const providerById = useMemo(() => new Map<string, Provider>(providers.map((p) => [p.id, p])), [providers]);
  const machineIcons = useMemo(() => parseMachineIcons(machineIconsText), [machineIconsText]);
  return useMemo(
    () => ({ activeThreadId, now, workingSince, providerById, machineIcons, onNavigate }),
    [activeThreadId, now, workingSince, providerById, machineIcons, onNavigate],
  );
}
