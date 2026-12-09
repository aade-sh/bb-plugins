// The "Move to Inactive after" steps, in days; "0.5" is 12 hours and "never"
// turns the section off. The steps are close at the short end and wider later.
// No imports, so the server's settings list can load it too.

export const INACTIVE_AFTER = ["0.5", "1", "2", "3", "4", "5", "6", "7", "10", "14", "21", "30", "60", "90", "never"] as const;
export type InactiveAfter = (typeof INACTIVE_AFTER)[number];
export const DEFAULT_INACTIVE_AFTER: InactiveAfter = "5";

const NAMED: Partial<Record<InactiveAfter, string>> = {
  "0.5": "12 hours",
  "1": "1 day",
  "7": "1 week",
  "14": "2 weeks",
  "21": "3 weeks",
  "30": "1 month",
  "60": "2 months",
  "90": "3 months",
  never: "Never",
};

/** The step in words: "12 hours", "5 days", "2 weeks", "1 month", "Never". */
export function inactiveAfterLabel(after: InactiveAfter): string {
  return NAMED[after] ?? `${after} days`;
}

/** The short labels under the slider, for some of the steps. */
export const INACTIVE_TICKS: Partial<Record<InactiveAfter, string>> = {
  "0.5": "12h",
  "4": "4d",
  "7": "1w",
  "14": "2w",
  "30": "1mo",
  never: "Never",
};
