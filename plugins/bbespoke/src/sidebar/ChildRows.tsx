// Sub-sessions under a thread card, one line each on a guide line: the
// machine's icon, the title at the card's title size, the time, and the agent
// icon at the right edge, where the card above has its own. No project: a
// sub-session is always in its parent's project.
//   │ ▭  P2 ClickHouse on dev                 4m  ✳
import { ThreadTitle, experimental_ThreadActionsContextMenu as ThreadActionsContextMenu } from "@get-bb/plugin-sdk/app";
import type { ReactNode } from "react";
import type { ChildEntry } from "./list-model.ts";
import {
  AgentIcon,
  MachineMark,
  RowTime,
  concealMenuItems,
  titleTone,
  useListContext,
  useOpenThread,
  useResolvedStatus,
  type ConcealAction,
} from "./row-parts.tsx";
import { cx } from "./hooks.ts";

/** The row's left padding (the main card's), then this much more per level of nesting. */
const CARD_PADDING_PX = 10;
const DEPTH_INDENT_PX = 12;
const NO_HIDDEN_THREADS: never[] = [];

export function ChildRows({ entries }: { entries: readonly ChildEntry[] }) {
  return (
    // 4px under the card (its own 10px padding already parts them), and 10px
    // down to the divider above the next thread.
    <div className="mb-2.5 ml-[17px] mt-1 flex flex-col gap-0.5 border-l border-border pl-1">
      {entries.map((entry) => (
        <ChildRow key={entry.thread.id} entry={entry} />
      ))}
    </div>
  );
}

/** One thread on one line; the Inactive and Hidden sections use it too, at depth 0. */
export function ChildRow({ entry, toggle, concealAction }: { entry: ChildEntry; toggle?: ReactNode; concealAction?: ConcealAction }) {
  const { thread } = entry;
  const { activeThreadId, providerById, onSetConcealed } = useListContext();
  // A sub-session's own children show as rows too, so none are closed behind it.
  const status = useResolvedStatus(thread, NO_HIDDEN_THREADS);
  const open = useOpenThread(thread.id);
  const isActive = thread.id === activeThreadId;
  const menuItems = concealAction ? concealMenuItems(thread.id, concealAction === "show", onSetConcealed) : undefined;
  // The whole thread, not { id }: bb hands this object to its actions as is,
  // and Pin and Archive read pinnedAt and archivedAt from it (a missing field
  // reads as pinned and archived).
  return (
    <ThreadActionsContextMenu thread={thread} inline={menuItems}>
      <a
        href={thread.href}
        onClick={open}
        aria-current={isActive ? "page" : undefined}
        data-sidebar-thread-shortcut-target=""
        data-sidebar-thread-id={thread.id}
        style={{ paddingLeft: CARD_PADDING_PX + entry.depth * DEPTH_INDENT_PX }}
        className={cx(
          "flex h-7 min-w-0 cursor-pointer items-center gap-1.5 rounded-[4px] pr-2.5 text-[length:var(--bbespoke-meta)] leading-4 text-muted-foreground outline-none transition-colors duration-150",
          "focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-sidebar-ring",
          isActive ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/50",
        )}
      >
        {/* The machine leads, in a column along the guide line; 2px more than the
            row's gap keeps it apart from the title. */}
        <span className="mr-0.5 flex shrink-0 items-center gap-1.5">
          <MachineMark thread={thread} />
        </span>
        <span className={cx("min-w-0 flex-1 truncate text-[length:var(--bbespoke-title)] leading-5", titleTone(thread, status, isActive))}>
          <ThreadTitle threadId={thread.id} />
        </span>
        {toggle}
        <span className="shrink-0">
          <RowTime thread={thread} status={status} />
        </span>
        <AgentIcon thread={thread} status={status} provider={providerById.get(thread.providerId) ?? null} />
      </a>
    </ThreadActionsContextMenu>
  );
}
