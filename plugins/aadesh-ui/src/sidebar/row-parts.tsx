// Pieces shared by thread cards and sub-session rows.
import { createContext, useContext, type MouseEvent, type ReactNode } from "react";
import {
  experimental_resolveThreadStatus as resolveThreadStatus,
  useBbNavigate,
  useSidebarThreadDraft,
  useSidebarThreadRowStatus,
  type PluginProvidersState,
  type PluginSidebarThread,
  type PluginThreadStatus,
} from "@get-bb/plugin-sdk/app";
import { rowStatusTitle, rowStatusView, rowTime } from "./status-model.ts";
import { workingStart, type WorkingSince } from "./working-since.ts";

export type Provider = PluginProvidersState["providers"][number];

/** List-wide facts every row needs, handed down once instead of through each layer. */
export interface ListContextValue {
  activeThreadId: string | null;
  now: number;
  workingSince: WorkingSince;
  providerById: ReadonlyMap<string, Provider>;
  onNavigate: () => void;
}

export const ListContext = createContext<ListContextValue>({
  activeThreadId: null,
  now: 0,
  workingSince: new Map(),
  providerById: new Map(),
  onNavigate: () => {},
});

export function useListContext(): ListContextValue {
  return useContext(ListContext);
}

/** bb's own status rule, with the row's draft, its hidden sub-sessions, and any plugin row status. */
export function useResolvedStatus(
  thread: PluginSidebarThread,
  hiddenThreads: readonly PluginSidebarThread[],
): PluginThreadStatus {
  const { hasUnsubmittedDraft } = useSidebarThreadDraft(thread.id);
  const rowStatus = useSidebarThreadRowStatus(thread.id);
  return resolveThreadStatus({ thread, hiddenThreads, hasUnsubmittedDraft, rowStatus });
}

/** Plain click opens the thread; Cmd/Ctrl-click opens it in a split. Other clicks stay with the browser. */
export function useOpenThread(threadId: string) {
  const navigate = useBbNavigate();
  const { onNavigate } = useListContext();
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.altKey || event.shiftKey) return;
    event.preventDefault();
    navigate.toThread(threadId, { split: event.metaKey || event.ctrlKey });
    onNavigate();
  };
}

/**
 * Every title uses the full text color; threads that want a look are medium
 * weight. Dimming the others (by opacity, or by a mix toward the metadata gray)
 * left too little contrast in low-contrast themes such as Solarized dark, where
 * the text color itself is close to the gray of the metadata lines.
 */
export function titleTone(thread: PluginSidebarThread, status: PluginThreadStatus, isActive: boolean): string {
  const wantsLook = isActive || thread.isUnread || status.isWorking || status.indicator === "waiting-for-input";
  return wantsLook ? "font-medium text-foreground" : "text-foreground";
}

/** The row's time and its status word, worked out once for a row. */
export function useRowTime(thread: PluginSidebarThread, status: PluginThreadStatus) {
  const { now, workingSince } = useListContext();
  const view = rowStatusView(status);
  const time = rowTime(view, thread.updatedAt, workingStart(thread, workingSince), now);
  return { view, time, title: rowStatusTitle(view, time) };
}

/**
 * The right end of a row: only a time ("12m", "3h"). A status another plugin set
 * on the row (bb resolves which one wins) shows as its own words instead.
 */
export function RowTime({ thread, status }: { thread: PluginSidebarThread; status: PluginThreadStatus }) {
  const { time, title } = useRowTime(thread, status);
  if (status.rowStatus) return <span className="shrink-0 truncate">{status.rowStatus.label}</span>;
  return (
    <span className="shrink-0 tabular-nums" title={title}>
      {time}
    </span>
  );
}

/**
 * The agent icon wears the thread's state: a spinning ring while it works, a
 * dashed ring while queued, a corner badge when it needs you (amber), failed
 * (red), finished unread (green), or holds a draft. The word is in the tooltip
 * and the accessible name. sidebar.css draws the marks.
 */
export function AgentMark({
  thread,
  status,
  agentName,
  children,
}: {
  thread: PluginSidebarThread;
  status: PluginThreadStatus;
  agentName: string | null;
  children: ReactNode;
}) {
  const { view, title } = useRowTime(thread, status);
  const label = agentName ? `${agentName} · ${title}` : title;
  return (
    <span data-aade-mark={view?.mark ?? undefined} title={label} aria-label={label} role="img" className="relative inline-flex shrink-0">
      {children}
    </span>
  );
}
