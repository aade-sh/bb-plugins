// The sidebar's scroll area: one card per thread, with sub-sessions under
// cards that are open. Pinned threads lead under a "Pinned" heading (the pin
// lives in the heading, not the cards); the rest are grouped by project
// folder, each with a name and a thin line to its right. Their cards leave out
// the project name the folder heading already shows. Folders follow the
// "Folder order" setting, and a thread moves up in its folder only when it
// finishes or needs you (order-model.ts). Threads that sat unchanged
// past the "Move to Inactive after" setting go to the closed Inactive section
// at the bottom (InactiveSection). Search lives in the top bar (TopBar) when its
// navigation is active; otherwise the list shows its own search row. bb keeps
// the footer. A folder's grip drags it to a new place (FolderDrag.tsx).
import { useCallback, useMemo, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import {
  experimental_useProviders as useProviders,
  experimental_useSidebarThreads as useSidebarThreads,
  type PluginThreadListProps,
} from "@get-bb/plugin-sdk/app";
import { buildRows, dividersAbove, groupByFolder, groupRows, type ListGroup, type ListRow, type OrderKey } from "./list-model.ts";
import { orderKeys, type HeldKeys } from "./order-model.ts";
import { folderSortOf, formatCustomOrder, type FolderSort } from "./folder-order.ts";
import { customAfterMove, inDragOrder } from "./folder-drag.ts";
import { FolderGhost, FolderGrip, useFolderDrag, type GripHandlers } from "./FolderDrag.tsx";
import { usePluginSettings, type PluginSettings } from "../settings/use-plugin-settings.ts";
import { isExpanded } from "./expand-model.ts";
import { listMessage } from "./status-model.ts";
import { typeScale } from "./type-scale.ts";
import { parseMachineIcons } from "./machine-icons.ts";
import { useMonitors } from "../monitor/use-monitors.ts";
import { usePullRequestRows } from "../prs/use-session-prs.ts";
import { parseCountsSide } from "./counts-side.ts";
import { isActive } from "../monitor/model.ts";
import { INACTIVE_CHOICE_ID, inactiveCutoffMs, splitInactive } from "./inactive-model.ts";
import { InactiveSection } from "./InactiveSection.tsx";
import { useExpandChoices, useHasTopBar, useNow, useSearchQuery, useSideInsets, useWorkingSince } from "./hooks.ts";
import { ListSearchRow } from "./SearchField.tsx";
import { LucideIcon } from "./LucideIcon.tsx";
import { ThreadRow } from "./ThreadRow.tsx";
import { GroupCount, ListContext, ProjectMark, type ListContextValue, type Provider } from "./row-parts.tsx";
import { CONCEALED_CHOICE_ID, splitConcealed } from "./concealed-model.ts";
import { ConcealedSection } from "./ConcealedSection.tsx";
import { useConcealedThreads } from "./use-concealed.ts";
import { BACKGROUND_CHOICE_ID, isBackgroundOpen, splitBackground } from "./background-model.ts";
import { BackgroundSection } from "./BackgroundSection.tsx";
import { useBackgroundThreads } from "./use-background.ts";

const AGE_REFRESH_MS = 30_000;

/** Equal space on both sides of the cards; useSideInsets sets the variables. */
const LIST_INSETS = {
  paddingLeft: "var(--bbespoke-inset, 8px)",
  paddingRight: "var(--bbespoke-inset-right, 8px)",
};

export function ThreadList({ activeThreadId, onNavigate }: PluginThreadListProps) {
  const { status, threads, projects } = useSidebarThreads();
  const settings = usePluginSettings();
  const { values } = settings;
  const [query, setQuery] = useSearchQuery();
  const [choices, toggle] = useExpandChoices();
  const hasTopBar = useHasTopBar();
  const listRef = useRef<HTMLDivElement>(null);
  useSideInsets(listRef);
  const machineIconsText = typeof values.machineIcons === "string" ? values.machineIcons : undefined;
  const context = useListContextValue(activeThreadId, onNavigate, threads, status, machineIconsText, values.countsSide);
  const keyOf = useStableOrder(threads);
  const sort = useMemo(
    () => folderSortOf({ folderOrder: values.folderOrder, folderCustomOrder: values.folderCustomOrder }),
    [values.folderOrder, values.folderCustomOrder],
  );
  const concealed = useConcealedThreads();
  const backgroundThreads = useBackgroundThreads();
  const listContext = useMemo(
    () => ({ ...context, onSetConcealed: concealed.setConcealed, onSetBackground: backgroundThreads.setBackground }),
    [context, concealed.setConcealed, backgroundThreads.setBackground],
  );
  const rows = useMemo(() => buildRows(threads, projects, query, keyOf), [threads, projects, query, keyOf]);
  const tucked = useMemo(() => splitConcealed(rows, concealed.ids, sort), [rows, concealed.ids, sort]);
  const background = useMemo(
    () => splitBackground(tucked.shown, backgroundThreads.ids),
    [tucked.shown, backgroundThreads.ids],
  );
  const split = useInactiveSplit(background.shown, context, activeThreadId, values.inactiveAfter, sort);
  const searching = query.trim() !== "";
  const groups = useMemo(() => groupRows(split.active, sort), [split.active, sort]);
  // Keep a place in the drag order even if all of a project's rows are deferred.
  const deferredFolders = useMemo(
    () => [...groupByFolder(background.rows, sort), ...split.inactive, ...tucked.concealed],
    [background.rows, split.inactive, tucked.concealed, sort],
  );
  const dragging = useFolderMoves(listRef, groups, deferredFolders, sort, settings);
  const style = typeScale(values.titleSize) as CSSProperties;
  const message = listMessage({ status, isEmpty: rows.length === 0, hasQuery: searching });
  const inactiveOpen = choices.get(INACTIVE_CHOICE_ID) === true;
  const concealedOpen = choices.get(CONCEALED_CHOICE_ID) === true;

  return (
    <ListContext.Provider value={listContext}>
      <div
        ref={listRef}
        data-bbespoke-list=""
        data-bbespoke-dragging={dragging.drag ? "" : undefined}
        style={{ ...style, ...LIST_INSETS }}
        className="flex flex-col pb-3"
      >
        {hasTopBar ? null : <ListSearchRow value={query} onChange={setQuery} />}
        {inDragOrder(groups, dragging.drag?.order ?? null).map((group) => (
          <ThreadGroup
            key={group.key}
            group={group}
            activeThreadId={activeThreadId}
            choices={choices}
            onToggle={toggle}
            lifted={group.kind === "folder" && dragging.drag?.id === group.folderId}
            grip={searching || group.kind !== "folder" ? undefined : dragging.gripProps(group.folderId)}
          />
        ))}
        {dragging.drag ? (
          <FolderGhost drag={dragging.drag} ghostRef={dragging.ghost} style={style}>
            <DraggedHeading groups={groups} id={dragging.drag.id} />
          </FolderGhost>
        ) : null}
        <BackgroundSection
          rows={background.rows}
          count={background.count}
          signal={background.signal}
          open={isBackgroundOpen(choices, searching)}
          onToggle={() => toggle(BACKGROUND_CHOICE_ID, choices.get(BACKGROUND_CHOICE_ID) === true)}
          activeThreadId={activeThreadId}
          choices={choices}
          onToggleChildren={toggle}
        />
        {/* A search opens the compact sections so matches show. */}
        <InactiveSection
          folders={split.inactive}
          count={split.inactiveCount}
          open={inactiveOpen || searching}
          onToggle={() => toggle(INACTIVE_CHOICE_ID, inactiveOpen)}
          activeThreadId={activeThreadId}
          choices={choices}
          onToggleChildren={toggle}
        />
        <ConcealedSection
          folders={tucked.concealed}
          count={tucked.concealedCount}
          needsYouCount={tucked.needsYouCount}
          open={concealedOpen || searching}
          onToggle={() => toggle(CONCEALED_CHOICE_ID, concealedOpen)}
          activeThreadId={activeThreadId}
          choices={choices}
          onToggleChildren={toggle}
        />
        {message ? <p className="px-2.5 py-6 text-center text-[length:var(--bbespoke-meta)] text-muted-foreground">{message}</p> : null}
      </div>
    </ListContext.Provider>
  );
}

/** The rows that stay in their folders, and the old ones for the Inactive section. */
function useInactiveSplit(
  rows: readonly ListRow[],
  context: ListContextValue,
  activeThreadId: string | null,
  inactiveAfter: unknown,
  sort: FolderSort,
) {
  const { now, monitors } = context;
  const cutoffMs = inactiveCutoffMs(inactiveAfter);
  return useMemo(() => {
    const isMonitoring = (threadId: string) => {
      const monitor = monitors.get(threadId);
      return monitor !== undefined && isActive(monitor, now);
    };
    return splitInactive(rows, { now, cutoffMs, activeThreadId, isMonitoring }, sort);
  }, [rows, now, monitors, cutoffMs, activeThreadId, sort]);
}

type FolderGroup = Extract<ListGroup, { kind: "folder" }>;

/**
 * Folder drags in the list. A drop saves the new order as the custom order
 * and turns the custom order on; the list shows the new order at once, while
 * the save is on its way (usePluginSettings).
 */
function useFolderMoves(
  listRef: RefObject<HTMLDivElement | null>,
  groups: readonly ListGroup[],
  deferredFolders: readonly FolderGroup[],
  sort: FolderSort,
  settings: PluginSettings,
) {
  const shown = useMemo(() => groups.flatMap((group) => (group.kind === "folder" ? [group.folderId] : [])), [groups]);
  const onDrop = useCallback(
    (order: string[]) => {
      const custom = customAfterMove(order, deferredFolders.map((folder) => folder.folderId), sort.custom);
      settings.setMany({ folderCustomOrder: formatCustomOrder(custom), folderOrder: "custom" });
    },
    [deferredFolders, sort.custom, settings.setMany],
  );
  return useFolderDrag(listRef, shown, onDrop);
}

/** The heading the pointer carries during a drag. */
function DraggedHeading({ groups, id }: { groups: readonly ListGroup[]; id: string }) {
  const folder = groups.find((group): group is FolderGroup => group.kind === "folder" && group.folderId === id);
  return folder ? <FolderHeading name={folder.projectName} count={folder.rows.length} /> : null;
}

/**
 * Each thread's place (order-model.ts): its last finish or call for you, held
 * while it works, so agent updates do not reshuffle the list.
 */
function useStableOrder(threads: Parameters<typeof orderKeys>[0]): OrderKey {
  const held = useRef<HeldKeys>(new Map());
  return useMemo(() => {
    const { keys, held: next } = orderKeys(threads, held.current);
    held.current = next;
    return (thread) => keys.get(thread.id) ?? thread.updatedAt;
  }, [threads]);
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
  /** The folder is being dragged: it folds to an empty slot of its heading's size. */
  lifted: boolean;
  grip: GripHandlers | undefined;
}

/**
 * One group's heading and cards. The heading separates the first card, so it
 * has no hairline (dividersAbove starts each group afresh). Pinned cards keep
 * their project line, as they come from different folders.
 */
function ThreadGroup({ group, activeThreadId, choices, onToggle, lifted, grip }: ThreadGroupProps) {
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
  const name = group.projectName ?? "No project";
  return (
    <section
      data-bbespoke-folder=""
      data-bbespoke-folder-id={group.folderId}
      data-bbespoke-folder-lifted={lifted ? "" : undefined}
      aria-label={name}
      className="relative mt-3 flex flex-col first:mt-1"
    >
      <FolderHeading
        name={group.projectName}
        count={group.rows.length}
        grip={grip ? <FolderGrip name={name} handlers={grip} /> : undefined}
      />
      {lifted ? null : cards}
    </section>
  );
}

/** The pinned group's heading at the meta size, lined up with the card text. */
function PinnedHeading({ count }: { count: number }) {
  return (
    <h2 className="group/heading m-0 flex items-center gap-1.5 px-2.5 pb-1.5 pt-3 text-[length:var(--bbespoke-meta)] font-medium leading-4 text-muted-foreground first:pt-2">
      <LucideIcon name="pin" className="size-3 shrink-0 opacity-70" />
      Pinned
      <GroupCount count={count} />
    </h2>
  );
}

/** The folder name and divider. The count and grip show at the end of the divider. */
function FolderHeading({ name, count, grip }: { name: string | null; count: number; grip?: ReactNode }) {
  return (
    <h2 data-bbespoke-folder-heading="" className="group/heading m-0 flex items-center gap-1.5 px-2.5 pb-0.5 pt-1.5 text-[length:var(--bbespoke-meta)] font-medium leading-4 text-muted-foreground">
      <ProjectMark name={name} />
      <span className="min-w-0 truncate">{name ?? "No project"}</span>
      <span data-bbespoke-folder-divider="">
        <span data-bbespoke-folder-actions="" className="flex items-center gap-1.5 pl-1.5">
          <GroupCount count={count} />
          {grip}
        </span>
      </span>
    </h2>
  );
}


export function useListContextValue(
  activeThreadId: string | null,
  onNavigate: () => void,
  threads: Parameters<typeof useWorkingSince>[0],
  status: Parameters<typeof useWorkingSince>[1],
  machineIconsText: string | undefined,
  countsSideValue: unknown,
): ListContextValue {
  const { providers } = useProviders();
  const now = useNow(AGE_REFRESH_MS);
  const workingSince = useWorkingSince(threads, status);
  const providerById = useMemo(() => new Map<string, Provider>(providers.map((p) => [p.id, p])), [providers]);
  const machineIcons = useMemo(() => parseMachineIcons(machineIconsText), [machineIconsText]);
  const monitors = useMonitors();
  const pullRequestRows = usePullRequestRows(threads);
  const countsSide = parseCountsSide(countsSideValue);
  return useMemo(
    () => ({ activeThreadId, now, workingSince, providerById, machineIcons, monitors, pullRequestRows, countsSide, onNavigate }),
    [activeThreadId, now, workingSince, providerById, machineIcons, monitors, pullRequestRows, countsSide, onNavigate],
  );
}
