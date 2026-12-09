// The "Counts" setting: where a card's PR and sub-session counts sit on its
// small line. No imports, so the server's settings list can load it too.
//   left:  after the machine icon (and the monitoring pulse)
//   right: before the agent icon
export const COUNTS_SIDES = ["left", "right"] as const;
export type CountsSide = (typeof COUNTS_SIDES)[number];
export const DEFAULT_COUNTS_SIDE: CountsSide = "left";

/** Stored setting values are untrusted: anything unknown falls back to the default. */
export function parseCountsSide(value: unknown): CountsSide {
  return COUNTS_SIDES.find((side) => side === value) ?? DEFAULT_COUNTS_SIDE;
}
