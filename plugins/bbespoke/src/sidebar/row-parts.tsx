// Pieces shared by thread cards and sub-session cards.
import { createContext, useContext, type MouseEvent, type ReactNode } from "react";
import {
  experimental_ProviderIcon as ProviderIcon,
  experimental_resolveThreadStatus as resolveThreadStatus,
  experimental_THREAD_ACTION_GROUPS as THREAD_ACTION_GROUPS,
  useBbNavigate,
  useSidebarThreadDraft,
  useSidebarThreadRowStatus,
  type PluginProvidersState,
  type PluginSidebarThread,
  type PluginThreadActionsInlineItem,
  type PluginThreadStatus,
} from "@get-bb/plugin-sdk/app";
import { LucideIcon, MachineIcon } from "./LucideIcon.tsx";
import { HoverTip } from "./HoverTip.tsx";
import { monogram } from "./monogram.ts";
import type { MachineIconName } from "./machine-icons.ts";
import { isActive, monitorTitle, type Monitor } from "../monitor/model.ts";
import type { PullRequestRow } from "../prs/pr-contract.ts";
import { DEFAULT_COUNTS_SIDE, type CountsSide } from "./counts-side.ts";
import { rowStatusTitle, rowStatusView, rowTime } from "./status-model.ts";
import { workingStart, type WorkingSince } from "./working-since.ts";

export type Provider = PluginProvidersState["providers"][number];

/** List-wide facts every row needs, handed down once instead of through each layer. */
export interface ListContextValue {
  activeThreadId: string | null;
  now: number;
  workingSince: WorkingSince;
  providerById: ReadonlyMap<string, Provider>;
  /** The "Machine icons" setting: lower-case machine name to its icon. */
  machineIcons: ReadonlyMap<string, MachineIconName>;
  /** Monitoring marks by thread id (src/monitor). */
  monitors: ReadonlyMap<string, Monitor>;
  /** bb's PR plugin rows by environment id, for the cards' PR counts (src/prs). */
  pullRequestRows: Readonly<Record<string, PullRequestRow>> | undefined;
  /** The "Counts" setting: where a card's counts sit on its small line. */
  countsSide: CountsSide;
  /** Puts a thread in Hidden or returns it to the list; absent in settings previews. */
  onSetConcealed?: (threadId: string, concealed: boolean) => void;
  onSetBackground?: (threadId: string, background: boolean) => void;
  onNavigate: () => void;
}

export const ListContext = createContext<ListContextValue>({
  activeThreadId: null,
  now: 0,
  workingSince: new Map(),
  providerById: new Map(),
  machineIcons: new Map(),
  monitors: new Map(),
  pullRequestRows: undefined,
  countsSide: DEFAULT_COUNTS_SIDE,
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

export type ThreadPlacement = "listed" | "background" | "hidden";

/** Placement actions apply to top-level rows and move their sub-sessions with them. */
export function usePlacementMenuItems(threadId: string, placement?: ThreadPlacement): PluginThreadActionsInlineItem[] | undefined {
  const { onSetConcealed, onSetBackground } = useListContext();
  if (!placement) return undefined;
  const items: PluginThreadActionsInlineItem[] = [];
  const hidden = placement === "hidden";
  const background = placement === "background";
  if (!hidden && onSetBackground) {
    items.push({
      key: "bbespoke/background",
      group: THREAD_ACTION_GROUPS.organize,
      action: {
        label: background ? "Remove from Background" : "Move to Background",
        icon: "bbespoke/layers-2",
        run: () => onSetBackground(threadId, !background),
      },
    });
  }
  if (onSetConcealed) {
    items.push({
      key: "bbespoke/conceal",
      group: THREAD_ACTION_GROUPS.organize,
      action: {
        label: hidden ? "Show" : "Hide",
        icon: hidden ? "bbespoke/eye" : "bbespoke/eye-off",
        run: () => onSetConcealed(threadId, !hidden),
      },
    });
  }
  return items;
}

/**
 * The agent icon wears the thread's state: a glowing arc that turns while it
 * works (its own child, so the glow can sit outside the arc's mask), a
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
    <HoverTip text={label} data-bbespoke-agent="" data-bbespoke-mark={view?.mark ?? undefined} role="img" className="relative inline-flex shrink-0">
      {children}
      {view?.mark === "working" ? <span data-bbespoke-mark-ring aria-hidden="true" /> : null}
    </HoverTip>
  );
}

/**
 * A card's small grey lines: project and time on top, machine, counts and
 * agent below. Each line sets its own gap. At least 16px high, so a line keeps
 * its height when its numbers are cut to the digits' height
 * (data-bbespoke-meta-number in sidebar.css).
 */
export const META_LINE = "flex min-h-4 min-w-0 items-center text-[length:var(--bbespoke-meta)] leading-4 text-muted-foreground";

/**
 * The machine the thread runs on (else its environment). A machine the
 * "Machine icons" setting names shows as its icon alone, with the name in the
 * tooltip; any other place keeps a laptop and its name.
 */
export function MachineMark({ thread }: { thread: PluginSidebarThread }) {
  const { machineIcons } = useListContext();
  const place = thread.host?.name ?? thread.environment?.name ?? null;
  if (!place) return null;
  const icon = machineIcons.get(place.toLowerCase());
  if (icon) {
    return (
      <HoverTip text={place} role="img" className="inline-flex shrink-0">
        <MachineIcon name={icon} className="size-3.5" />
      </HoverTip>
    );
  }
  return (
    <>
      <LucideIcon name="laptop" className="size-3.5 shrink-0" />
      <span className="min-w-0 max-w-28 truncate">{place}</span>
    </>
  );
}

/**
 * A pulse line after the machine while the thread's agent has checks that continue
 * after its turn (a monitoring mark). When they stop is in the tooltip.
 */
export function MonitorMark({ thread }: { thread: PluginSidebarThread }) {
  const { monitors, now } = useListContext();
  const monitor = monitors.get(thread.id);
  if (!monitor || !isActive(monitor, now)) return null;
  return (
    <HoverTip text={monitorTitle(monitor, now)} data-bbespoke-monitor="" role="img" className="inline-flex shrink-0">
      <LucideIcon name="activity" className="size-3" />
    </HoverTip>
  );
}

/** The agent's icon wearing the thread's state; a grey dot when the agent is unknown. */
export function AgentIcon({
  thread,
  status,
  provider,
}: {
  thread: PluginSidebarThread;
  status: PluginThreadStatus;
  provider: Provider | null;
}) {
  return (
    <AgentMark thread={thread} status={status} agentName={provider?.displayName ?? null}>
      {provider ? (
        <ProviderIcon providerKind="agent" provider={provider} aria-hidden className="size-3.5 shrink-0" />
      ) : (
        // m-1: the 6px dot takes the provider icon's 14px.
        <span aria-hidden className="m-1 size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
      )}
    </AgentMark>
  );
}

/** The project's two-letter mark, as on a card's top line and a folder's heading. */
export function ProjectMark({ name }: { name: string | null }) {
  return (
    <span
      aria-hidden
      className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-[4px] bg-muted px-[3px] text-[length:calc(var(--bbespoke-meta)*0.75)] font-semibold leading-4 tracking-wide text-foreground/75"
    >
      {monogram(name)}
    </span>
  );
}

/** The group's size: hidden until the pointer is on its heading (screen readers always get it). */
export function GroupCount({ count }: { count: number }) {
  return (
    <span
      className="ml-auto text-[length:var(--bbespoke-meta)] font-normal leading-4 tabular-nums text-muted-foreground opacity-0 transition-opacity duration-150 group-hover/heading:opacity-100"
      aria-label={`${count} threads`}
    >
      {count}
    </span>
  );
}
