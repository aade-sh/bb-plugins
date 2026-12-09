// Monitoring marks: a thread whose agent left checks that continue after its turn
// (timers, loops, scheduled prompts) carries one until the last check. bb
// cannot see those checks, so the agent sets the mark through the plugin. Pure,
// so `node --test` can run it.

export interface Monitor {
  threadId: string;
  /** When the last check runs (epoch ms); the mark ends by itself then. */
  until: number;
  /** What the checks watch, in a few words; may be empty. */
  note: string;
  setAt: number;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** A mark can reach at most this far ahead. */
export const MAX_SPAN_MS = 30 * DAY;
export const NOTE_MAX = 120;

const SPAN_UNITS: Record<string, number> = { m: MINUTE, h: 60 * MINUTE, d: DAY };

/** "90m", "24h", "2d", or several in a row ("1d12h"). Null when the text is not a span. */
function parseSpan(text: string): number | null {
  const parts = [...text.matchAll(/(\d+)\s*([mhd])/g)];
  const whole = parts.map((part) => part[0]).join("");
  if (parts.length === 0 || whole.replace(/\s/g, "") !== text.replace(/\s/g, "")) return null;
  return parts.reduce((sum, part) => sum + Number(part[1]) * SPAN_UNITS[part[2]!]!, 0);
}

/**
 * When the mark ends, from an ISO 8601 time, epoch milliseconds, or a span
 * from now. Returns the time, or a message that says what is wrong.
 */
export function parseUntil(value: unknown, now: number): number | string {
  let until = Number.NaN;
  if (typeof value === "number") until = value;
  else if (typeof value === "string") {
    const span = parseSpan(value.trim().toLowerCase());
    until = span === null ? Date.parse(value) : now + span;
  }
  if (!Number.isFinite(until)) return "until must be an ISO 8601 time (2026-12-09T13:09:00+05:30) or a span such as 90m, 24h or 2d";
  if (until <= now) return "until must be in the future";
  if (until - now > MAX_SPAN_MS) return "until must be at most 30 days ahead";
  return until;
}

export function cleanNote(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, NOTE_MAX) : "";
}

export function isActive(monitor: Monitor, now: number): boolean {
  return monitor.until > now;
}

const TIME: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

/** "13:09" today, "Fri 13:09" within the week, "12 Dec 13:09" after that. */
export function untilLabel(until: number, now: number, locale?: string): string {
  const end = new Date(until);
  const time = end.toLocaleTimeString(locale, TIME);
  if (end.toDateString() === new Date(now).toDateString()) return time;
  if (until - now < 6 * DAY) return `${end.toLocaleDateString(locale, { weekday: "short" })} ${time}`;
  return `${end.toLocaleDateString(locale, { day: "numeric", month: "short" })} ${time}`;
}

/** The icon's tooltip: "Monitoring until Fri 13:09 · Hourly memory check". */
export function monitorTitle(monitor: Monitor, now: number, locale?: string): string {
  const until = `Monitoring until ${untilLabel(monitor.until, now, locale)}`;
  return monitor.note ? `${until} · ${monitor.note}` : until;
}
