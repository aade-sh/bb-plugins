// One thread as a card, after T3 Code's sidebar, with its sub-sessions under
// it as one-line rows while it is open. Three lines under Pinned:
//   [CA] campfire
//   Product cost visibility                       11m
//   ▭  ⎇ 2 ↳ 5                                      ✳
// Cards in a project folder omit the project line. The "Counts" setting can
// move ⎇ 2 ↳ 5 to the right, before ✳.
// (▭: the machine's icon from the Machine icons setting; others show 💻 Name.
//  A pulse line follows it while the thread is monitoring: see MonitorMark.
//  Then the counts, 12px after: ⎇ 2, the open and draft PRs in the thread's
//  work (src/prs/PrCount), and ↳ 5, its sub-sessions, 6px apart.)
// Two text sizes only: the title, and everything else 2px smaller.
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import {
  ThreadTitle,
  experimental_ThreadActionsContextMenu as ThreadActionsContextMenu,
  type PluginThreadStatus,
} from "@get-bb/plugin-sdk/app";
import type { ListRow } from "./list-model.ts";
import { ChildRows } from "./ChildRows.tsx";
import { LucideIcon, SubSessionArrow } from "./LucideIcon.tsx";
import {
  AgentIcon,
  META_LINE,
  MachineMark,
  MonitorMark,
  ProjectMark,
  RowTime,
  concealMenuItems,
  titleTone,
  useListContext,
  useOpenThread,
  useResolvedStatus,
  type Provider,
} from "./row-parts.tsx";
import { cx } from "./hooks.ts";
import { PrCount } from "../prs/PrCount.tsx";

export interface ThreadRowProps {
  row: ListRow;
  expanded: boolean;
  /** A hairline above this thread, inset to the text (see dividersAbove). */
  showDivider: boolean;
  /** The project line on top; off in a project folder, whose heading names it. */
  showProject: boolean;
  onToggleChildren: () => void;
}

export function ThreadRow({ row, expanded, showDivider, showProject, onToggleChildren }: ThreadRowProps) {
  const { thread } = row;
  const { activeThreadId, providerById, onSetConcealed } = useListContext();
  // While the sub-sessions are closed, their work and attention count toward this card.
  const closedChildren = expanded ? [] : row.descendants.map((entry) => entry.thread);
  const status = useResolvedStatus(thread, closedChildren);
  const open = useOpenThread(thread.id);
  const isActive = thread.id === activeThreadId;
  const { panel, moving, start } = useSubSessionMotion(expanded);
  const menuItems = concealMenuItems(thread.id, false, onSetConcealed);
  const toggleChildren = () => {
    start();
    onToggleChildren();
  };
  return (
    <div
      data-bbespoke-sub-session-motion={moving ? "" : undefined}
      className={cx(
        "relative flex flex-col",
        showDivider &&
          "before:pointer-events-none before:absolute before:inset-x-2.5 before:top-0 before:h-px before:bg-foreground/[0.09] has-[[data-bbespoke-card]:hover]:before:opacity-0",
      )}
    >
      {/* The whole thread, not { id }: bb hands this object to its actions as is,
          and Pin and Archive read pinnedAt and archivedAt from it (a missing
          field reads as pinned and archived). */}
      <ThreadActionsContextMenu thread={thread} inline={menuItems}>
        <a
          href={thread.href}
          onClick={open}
          aria-current={isActive ? "page" : undefined}
          data-sidebar-thread-shortcut-target=""
          data-sidebar-thread-id={thread.id}
          data-bbespoke-card=""
          className={cx(
            "flex cursor-pointer flex-col gap-1 rounded-[4px] px-2.5 py-2.5 outline-none transition-colors duration-150",
            // Inset: with a classic scroll bar the card reaches the scroll area's edge.
            "focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-sidebar-ring",
            isActive ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/50",
          )}
        >
          {showProject ? <TopLine projectName={row.projectName} /> : null}
          <div className="flex min-w-0 items-baseline gap-1.5">
            <span className={cx("min-w-0 flex-1 truncate text-[length:var(--bbespoke-title)] leading-5", titleTone(thread, status, isActive))}>
              <ThreadTitle threadId={thread.id} />
            </span>
            <span className="shrink-0 text-[length:var(--bbespoke-meta)] leading-4 text-muted-foreground">
              <RowTime thread={thread} status={status} />
            </span>
          </div>
          <BottomLine
            row={row}
            status={status}
            provider={providerById.get(thread.providerId) ?? null}
            expanded={expanded}
            onToggleChildren={toggleChildren}
          />
        </a>
      </ThreadActionsContextMenu>
      {row.descendants.length > 0 ? (
        <div ref={panel} data-bbespoke-sub-session-panel="" inert={!expanded}>
          <div>{expanded || moving ? <ChildRows entries={row.descendants} /> : null}</div>
        </div>
      ) : null}
    </div>
  );
}

/** Keep the rows in place until a manual close finishes. Other state changes
 * open or close the list at once.
 */
function useSubSessionMotion(expanded: boolean) {
  const panel = useRef<HTMLDivElement>(null);
  const [request, setRequest] = useState<{ open: boolean } | null>(null);
  const moving = request?.open === expanded;

  useLayoutEffect(() => {
    if (!request) return;
    const clear = () => setRequest((current) => current === request ? null : current);
    const animation = panel.current?.getAnimations()[0];
    if (animation) {
      void animation.finished.then(clear, clear);
    } else {
      clear();
    }
  }, [request, moving]);

  return { panel, moving, start: () => setRequest({ open: !expanded }) };
}

function TopLine({ projectName }: { projectName: string | null }) {
  return (
    <div className={cx(META_LINE, "gap-1.5")}>
      <ProjectMark name={projectName} />
      <span className="min-w-0 truncate">{projectName ?? "No project"}</span>
    </div>
  );
}

function BottomLine({
  row,
  status,
  provider,
  expanded,
  onToggleChildren,
}: {
  row: ListRow;
  status: PluginThreadStatus;
  provider: Provider | null;
  expanded: boolean;
  onToggleChildren: () => void;
}) {
  const { countsSide } = useListContext();
  const counts = <Counts row={row} expanded={expanded} onToggleChildren={onToggleChildren} />;
  return (
    // 8px between the icons and icon sets of this line.
    <div className={cx(META_LINE, "gap-2")}>
      {/* No row metadata (bb's slot, today only the pull request number):
          PrCount counts the PRs of the thread and its sub-sessions instead. */}
      <MachineMark thread={row.thread} />
      <MonitorMark thread={row.thread} />
      {countsSide === "left" ? counts : null}
      <span className="flex-1" />
      {countsSide === "right" ? counts : null}
      <AgentIcon thread={row.thread} status={status} provider={provider} />
    </div>
  );
}

/**
 * The PR count and the sub-session count, 6px apart. On the left they start
 * 12px after the machine: the line's 8px gap plus 4px.
 */
function Counts({ row, expanded, onToggleChildren }: { row: ListRow; expanded: boolean; onToggleChildren: () => void }) {
  const { pullRequestRows, countsSide } = useListContext();
  return (
    <span className={cx("flex shrink-0 items-center gap-1.5", countsSide === "left" && "not-first:ml-1")}>
      <PrCount thread={row.thread} descendants={row.descendants.map((entry) => entry.thread)} rows={pullRequestRows} />
      {row.descendants.length > 0 ? (
        <ChildToggle count={row.descendants.length} expanded={expanded} onToggle={onToggleChildren} onCard />
      ) : null}
    </span>
  );
}

/**
 * Shows or hides sub-sessions. Cards use one curved arrow. Inactive rows
 * show a separate chevron. The hover box adds no height
 * and takes up no extra width on cards.
 * The card is a link, so the toggle has a button role and handles its own events.
 */
export function ChildToggle({
  count,
  expanded,
  onToggle,
  onCard = false,
}: {
  count: number;
  expanded: boolean;
  onToggle: () => void;
  onCard?: boolean;
}) {
  const label = `${expanded ? "Hide" : "Show"} ${count} sub-session${count === 1 ? "" : "s"}`;
  const activate = (event: MouseEvent | KeyboardEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onToggle();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") activate(event);
  };
  return (
    <span
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      aria-label={label}
      title={label}
      onClick={activate}
      onKeyDown={onKeyDown}
      className={cx(
        "-my-0.5 flex shrink-0 cursor-pointer items-center gap-0.5 rounded-[4px] px-1 py-0.5 tabular-nums outline-none transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-sidebar-ring",
        onCard && "-mx-1",
      )}
    >
      {onCard ? <SubSessionArrow className="size-3.5" /> : <LucideIcon name="corner-down-right" className="size-3.5" />}
      <span data-bbespoke-meta-number="">{count}</span>
      {onCard ? null : <LucideIcon name={expanded ? "chevron-up" : "chevron-down"} className="size-3" />}
    </span>
  );
}
