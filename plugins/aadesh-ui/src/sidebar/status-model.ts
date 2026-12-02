// Pure status and time rules for a row. The state shows on the agent icon (a
// ring while working, a corner badge when it needs you, failed, or is done);
// the right end of the row shows only a time. The word stays in a tooltip.
import type { PluginSidebarThreadIndicator } from "@get-bb/plugin-sdk/app";

export type StatusTone = "working" | "success" | "attention" | "error" | "muted";

/** What the agent icon wears: a spinning ring, a dashed ring, or a corner badge. */
export type AgentMark = "working" | "queued" | "attention" | "error" | "success" | "draft";

export interface StatusView {
  label: string;
  tone: StatusTone;
  /** Add how long the thread has been in this state ("Working 11m"). */
  showDuration: boolean;
  /** The mark on the agent icon; null for none. */
  mark: AgentMark | null;
}

const WORKING: StatusView = { label: "Working", tone: "working", showDuration: true, mark: "working" };

const STATUS_BY_INDICATOR: Partial<Record<PluginSidebarThreadIndicator, StatusView>> = {
  runtime: WORKING,
  "working-draft": WORKING,
  "background-agent": WORKING,
  "background-command": WORKING,
  workflow: WORKING,
  "plan-mode": { label: "Planning", tone: "working", showDuration: true, mark: "working" },
  "waiting-for-input": { label: "Needs input", tone: "attention", showDuration: false, mark: "attention" },
  "unread-success": { label: "Done", tone: "success", showDuration: false, mark: "success" },
  "unread-error": { label: "Failed", tone: "error", showDuration: false, mark: "error" },
  "queued-waiting": { label: "Queued", tone: "muted", showDuration: false, mark: "queued" },
  "queued-failed": { label: "Send failed", tone: "error", showDuration: false, mark: "error" },
  draft: { label: "Draft", tone: "muted", showDuration: false, mark: "draft" },
};

/** Null means "show the thread's age instead". Unknown indicators count as none. */
export function statusView(indicator: string): StatusView | null {
  return STATUS_BY_INDICATOR[indicator as PluginSidebarThreadIndicator] ?? null;
}

/**
 * What a row shows, from bb's resolved status. A status another plugin set on
 * the row replaces the indicator's word (bb resolves which one wins).
 */
export function rowStatusView(resolved: {
  indicator: string;
  rowStatus: { label: string } | null;
}): StatusView | null {
  if (resolved.rowStatus) return { label: resolved.rowStatus.label, tone: "muted", showDuration: false, mark: null };
  return statusView(resolved.indicator);
}

/** List-level messages; null when rows are showing. */
export function listMessage(state: {
  status: "error" | "loading" | "ready";
  isEmpty: boolean;
  hasQuery: boolean;
}): string | null {
  if (state.status === "error") return "Could not load threads.";
  if (!state.isEmpty) return null;
  if (state.status === "loading") return "Loading threads…";
  return state.hasQuery ? "No threads match." : "No threads yet.";
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Largest unit first; the first one the span reaches names it. */
const UNITS: readonly { size: number; suffix: string }[] = [
  { size: 365 * DAY, suffix: "y" },
  { size: 30 * DAY, suffix: "mo" },
  { size: 7 * DAY, suffix: "w" },
  { size: DAY, suffix: "d" },
  { size: HOUR, suffix: "h" },
  { size: MINUTE, suffix: "m" },
];

/** "now", "5m", "3h", "2d", "3w", "4mo", "1y". */
export function shortSpan(fromMs: number, nowMs: number): string {
  const span = Math.max(0, nowMs - fromMs);
  const unit = UNITS.find((candidate) => span >= candidate.size);
  return unit ? `${Math.floor(span / unit.size)}${unit.suffix}` : "now";
}

/** Older hosts send 0 (or nothing) for the status time; then there is no duration. */
export function statusDuration(statusChangedAt: number | undefined, nowMs: number): string | null {
  if (!statusChangedAt) return null;
  return shortSpan(statusChangedAt, nowMs);
}

/**
 * The time at the right end of a row. A working thread shows how long it has
 * worked ("12m", or "<1m" in its first minute); every other thread shows how
 * long ago it last changed ("3h"), which for one waiting on you is how long it
 * has waited.
 */
export function rowTime(view: StatusView | null, updatedAt: number, workingStart: number | undefined, nowMs: number): string {
  if (view?.showDuration && workingStart) {
    const span = shortSpan(workingStart, nowMs);
    return span === "now" ? "<1m" : span;
  }
  return shortSpan(updatedAt, nowMs);
}

/** The tooltip and accessible name: "Working · 12m", "Needs input · 4m", "3h". */
export function rowStatusTitle(view: StatusView | null, time: string): string {
  return view ? `${view.label} · ${time}` : time;
}
