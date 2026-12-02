// Sub-sessions under a thread card: one line each, indented on a guide line,
// at the small text size so they read as part of the card above.
//   ✳ P2 ClickHouse on dev            ◌ Working 4m
//   ✳ P2 Cloud spend in Radar                   1d
import {
  ThreadTitle,
  experimental_ProviderIcon as ProviderIcon,
  experimental_ThreadActionsContextMenu as ThreadActionsContextMenu,
} from "@get-bb/plugin-sdk/app";
import type { ChildEntry } from "./list-model.ts";
import { AgentMark, RowTime, titleTone, useListContext, useOpenThread, useResolvedStatus } from "./row-parts.tsx";
import { cx } from "./hooks.ts";

/** Each level of nesting below a direct child moves in this far. */
const DEPTH_INDENT_PX = 12;
const NO_HIDDEN_THREADS: never[] = [];

export function ChildRows({ entries }: { entries: readonly ChildEntry[] }) {
  return (
    // 10px under the card, and 10px down to the divider above the next thread.
    <div className="mb-2.5 ml-[17px] mt-2.5 flex flex-col gap-px border-l border-border pl-1">
      {entries.map((entry) => (
        <ChildRow key={entry.thread.id} entry={entry} />
      ))}
    </div>
  );
}

function ChildRow({ entry }: { entry: ChildEntry }) {
  const { thread } = entry;
  const { activeThreadId, providerById } = useListContext();
  // A sub-session's own children show as rows too, so none are hidden behind it.
  const status = useResolvedStatus(thread, NO_HIDDEN_THREADS);
  const open = useOpenThread(thread.id);
  const isActive = thread.id === activeThreadId;
  const provider = providerById.get(thread.providerId) ?? null;
  return (
    <ThreadActionsContextMenu thread={{ id: thread.id }}>
      <a
        href={thread.href}
        onClick={open}
        aria-current={isActive ? "page" : undefined}
        data-sidebar-thread-shortcut-target=""
        data-sidebar-thread-id={thread.id}
        style={{ paddingLeft: 6 + entry.depth * DEPTH_INDENT_PX }}
        className={cx(
          "flex h-7 min-w-0 cursor-pointer items-center gap-1.5 rounded-[4px] pr-2 text-[length:var(--aade-meta)] leading-4 text-muted-foreground outline-none transition-colors duration-150",
          "focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-sidebar-ring",
          isActive ? "bg-sidebar-accent" : "hover:bg-sidebar-accent/50",
        )}
      >
        <AgentMark thread={thread} status={status} agentName={provider?.displayName ?? null}>
          {provider ? (
            <ProviderIcon providerKind="agent" provider={provider} aria-hidden className="size-3.5 shrink-0" />
          ) : (
          // mx-1: the 6px dot takes the provider icon's 14px, so titles line up.
            <span aria-hidden className="mx-1 my-1 size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
          )}
        </AgentMark>
        <span className={cx("min-w-0 flex-1 truncate", titleTone(thread, status, isActive))}>
          <ThreadTitle threadId={thread.id} />
        </span>
        <RowTime thread={thread} status={status} />
      </a>
    </ThreadActionsContextMenu>
  );
}
