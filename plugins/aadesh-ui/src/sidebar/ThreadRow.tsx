// One thread as a three-line card, after T3 Code's sidebar, with its
// sub-sessions listed under it while it is open:
//   [CA] 📌 cardboard                     Working 11m
//   Product cost visibility
//   💻 Yavin                     #3983  ⑂ 5 ▴  ✳
//      │ ✳ P2 ClickHouse on dev                  1d
// Two text sizes only: the title, and everything else 2px smaller.
import type { KeyboardEvent, MouseEvent } from "react";
import {
  ThreadTitle,
  experimental_ProviderIcon as ProviderIcon,
  experimental_ThreadActionsContextMenu as ThreadActionsContextMenu,
  experimental_ThreadRowMetadata as ThreadRowMetadata,
  type PluginThreadStatus,
} from "@get-bb/plugin-sdk/app";
import type { ListRow } from "./list-model.ts";
import { monogram } from "./monogram.ts";
import { ChildRows } from "./ChildRows.tsx";
import { LucideIcon } from "./LucideIcon.tsx";
import { AgentMark, RowTime, titleTone, useListContext, useOpenThread, useResolvedStatus, type Provider } from "./row-parts.tsx";
import { cx } from "./hooks.ts";

export interface ThreadRowProps {
  row: ListRow;
  expanded: boolean;
  /** A hairline above this thread, inset to the text (see dividersAbove). */
  showDivider: boolean;
  onToggleChildren: () => void;
}

const LINE = "flex min-w-0 items-center gap-1.5 text-[length:var(--aade-meta)] leading-4 text-muted-foreground";

export function ThreadRow({ row, expanded, showDivider, onToggleChildren }: ThreadRowProps) {
  const { thread } = row;
  const { activeThreadId, providerById } = useListContext();
  // While the sub-sessions are hidden, their work and attention count toward this card.
  const hidden = expanded ? [] : row.descendants.map((entry) => entry.thread);
  const status = useResolvedStatus(thread, hidden);
  const open = useOpenThread(thread.id);
  const isActive = thread.id === activeThreadId;
  return (
    <div
      className={cx(
        "relative flex flex-col",
        showDivider &&
          "before:pointer-events-none before:absolute before:inset-x-2.5 before:top-0 before:h-px before:bg-foreground/[0.09] has-[[data-aade-card]:hover]:before:opacity-0",
      )}
    >
      <ThreadActionsContextMenu thread={{ id: thread.id }}>
        <a
          href={thread.href}
          onClick={open}
          aria-current={isActive ? "page" : undefined}
          data-sidebar-thread-shortcut-target=""
          data-sidebar-thread-id={thread.id}
          data-aade-card=""
          className={cx(
            "flex cursor-pointer flex-col gap-1 rounded-[4px] px-2.5 py-2.5 outline-none transition-colors duration-150",
            // Inset: with a classic scroll bar the card reaches the scroll area's edge.
            "focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-sidebar-ring",
            isActive ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/50",
          )}
        >
          <TopLine row={row} status={status} />
          <div className={cx("min-w-0 truncate text-[length:var(--aade-title)] leading-5", titleTone(thread, status, isActive))}>
            <ThreadTitle threadId={thread.id} />
          </div>
          <BottomLine
            row={row}
            status={status}
            provider={providerById.get(thread.providerId) ?? null}
            expanded={expanded}
            onToggleChildren={onToggleChildren}
          />
        </a>
      </ThreadActionsContextMenu>
      {expanded && row.descendants.length > 0 ? <ChildRows entries={row.descendants} /> : null}
    </div>
  );
}

function TopLine({ row, status }: { row: ListRow; status: PluginThreadStatus }) {
  return (
    <div className={LINE}>
      <span
        aria-hidden
        className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-[4px] bg-muted px-[3px] text-[length:calc(var(--aade-meta)*0.75)] font-semibold tracking-wide text-foreground/75"
      >
        {monogram(row.projectName)}
      </span>
      {row.thread.isPinned ? <LucideIcon name="pin" aria-label="Pinned" className="size-3 shrink-0 opacity-70" /> : null}
      <span className="min-w-0 truncate">{row.projectName ?? "No project"}</span>
      <span className="flex-1" />
      <RowTime thread={row.thread} status={status} />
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
  const place = row.thread.host?.name ?? row.thread.environment?.name ?? null;
  return (
    <div className={LINE}>
      {place ? <LucideIcon name="laptop" className="size-3.5 shrink-0 opacity-70" /> : null}
      <span className="min-w-0 flex-1 truncate">{place}</span>
      {/* bb's badges size their text from bb's own tokens, which grow with the
          interface text size; hold them to this line's size. */}
      <span className="flex min-w-0 shrink items-center overflow-hidden [&_*]:!text-[length:var(--aade-meta)] [&_*]:!leading-4">
        <ThreadRowMetadata thread={row.thread} />
      </span>
      {row.descendants.length > 0 ? (
        <ChildToggle count={row.descendants.length} expanded={expanded} onToggle={onToggleChildren} />
      ) : null}
      <AgentMark thread={row.thread} status={status} agentName={provider?.displayName ?? null}>
        {provider ? (
          <ProviderIcon providerKind="agent" provider={provider} aria-hidden className="size-3.5 shrink-0" />
        ) : (
          <span aria-hidden className="m-1 size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
        )}
      </AgentMark>
    </div>
  );
}

/**
 * Shows or hides the sub-sessions. It sits inside the card's link, so it stops
 * the click from also opening the thread. A span with a button role, because a
 * real <button> may not sit inside an <a>.
 */
function ChildToggle({ count, expanded, onToggle }: { count: number; expanded: boolean; onToggle: () => void }) {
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
      className="-my-0.5 flex shrink-0 cursor-pointer items-center gap-0.5 rounded-[4px] px-1 py-0.5 tabular-nums outline-none transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-sidebar-ring"
    >
      <LucideIcon name="list-tree" className="size-3.5" />
      {count}
      <LucideIcon name={expanded ? "chevron-up" : "chevron-down"} className="size-3" />
    </span>
  );
}
