// Pieces shared by thread cards and sub-session rows.
import { createContext, useContext, type MouseEvent } from "react";
import {
  experimental_ThreadStatusGlyph as ThreadStatusGlyph,
  experimental_resolveThreadStatus as resolveThreadStatus,
  useBbNavigate,
  useSidebarThreadDraft,
  useSidebarThreadRowStatus,
  type PluginProvidersState,
  type PluginSidebarThread,
  type PluginThreadStatus,
} from "@get-bb/plugin-sdk/app";
import { rowStatusView, shortSpan, statusDuration, type StatusTone } from "./status-model.ts";
import { workingStart, type WorkingSince } from "./working-since.ts";
import { cx } from "./hooks.ts";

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

const TONE_CLASS: Record<StatusTone, string> = {
  working: "text-[color:var(--timeline-accent,var(--primary))]",
  success: "text-[color:var(--success)]",
  attention: "text-[color:var(--attention)]",
  error: "text-[color:var(--destructive-text)]",
  muted: "text-muted-foreground",
};

/** A status word while something is happening ("Working 11m", "Done"); otherwise the age ("3h"). */
export function StatusOrAge({ thread, status }: { thread: PluginSidebarThread; status: PluginThreadStatus }) {
  const { now, workingSince } = useListContext();
  const view = rowStatusView(status);
  if (!view) return <span className="shrink-0 tabular-nums">{shortSpan(thread.updatedAt, now)}</span>;
  const duration = view.showDuration ? statusDuration(workingStart(thread, workingSince), now) : null;
  return (
    <span className={cx("flex shrink-0 items-center gap-1", TONE_CLASS[view.tone])} aria-label={status.label ?? view.label}>
      <ThreadStatusGlyph indicator={status.indicator} rowStatus={status.rowStatus} size="compact" />
      <span aria-hidden>{view.label}</span>
      {duration ? (
        <span aria-hidden className="tabular-nums">
          {duration}
        </span>
      ) : null}
    </span>
  );
}
