// Pure status and time text for the right end of a row's top line.
// A row shows a status word while something is happening; otherwise its age.
import type { PluginSidebarThreadIndicator } from "@get-bb/plugin-sdk/app";

export type StatusTone = "working" | "success" | "attention" | "error" | "muted";

export interface StatusView {
  label: string;
  tone: StatusTone;
  /** Add how long the thread has been in this state ("Working 11m"). */
  showDuration: boolean;
}

const WORKING: StatusView = { label: "Working", tone: "working", showDuration: true };

const STATUS_BY_INDICATOR: Partial<Record<PluginSidebarThreadIndicator, StatusView>> = {
  runtime: WORKING,
  "working-draft": WORKING,
  "background-agent": WORKING,
  "background-command": WORKING,
  workflow: WORKING,
  "plan-mode": { label: "Planning", tone: "working", showDuration: true },
  "waiting-for-input": { label: "Needs input", tone: "attention", showDuration: false },
  "unread-success": { label: "Done", tone: "success", showDuration: false },
  "unread-error": { label: "Failed", tone: "error", showDuration: false },
  "queued-waiting": { label: "Queued", tone: "muted", showDuration: false },
  "queued-failed": { label: "Send failed", tone: "error", showDuration: false },
  draft: { label: "Draft", tone: "muted", showDuration: false },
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
  if (resolved.rowStatus) return { label: resolved.rowStatus.label, tone: "muted", showDuration: false };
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
