// Icons for the machines threads run on. The "Sidebar · Machine icons" setting
// maps machine names to these keys. "laptop" is Lucide's (ISC License; see
// THIRD_PARTY_NOTICES.md); "mac-mini" and "raspberry-pi" are drawn for this
// plugin in Lucide's style: a 24x24 grid of round-capped strokes. Each value is
// fixed inner markup for StrokeIcon, never user input.
import { LUCIDE } from "./lucide-icons.ts";

export const MACHINE_ICONS = {
  laptop: LUCIDE.laptop,
  // A Mac mini seen from a little above: its top edge, the box, and the light.
  "mac-mini": '<path d="M4.5 9.5 7 6.5h10l2.5 3" /> <rect x="3" y="9.5" width="18" height="7" rx="2" /> <path d="M7 13h.01" />',
  // A raspberry: two leaves over six drupelets.
  "raspberry-pi":
    '<path d="M12 7.5c-.8-2.2-3-3.2-5-2.6 1 1.9 3 2.8 5 2.6zm0 0c.8-2.2 3-3.2 5-2.6-1 1.9-3 2.8-5 2.6z" /> <circle cx="9.6" cy="10.6" r="2.1" /> <circle cx="14.4" cy="10.6" r="2.1" /> <circle cx="7.9" cy="14.6" r="2.1" /> <circle cx="12" cy="14.2" r="2.1" /> <circle cx="16.1" cy="14.6" r="2.1" /> <circle cx="12" cy="18.4" r="2.1" />',
} as const;

export type MachineIconName = keyof typeof MACHINE_ICONS;

export function isMachineIcon(value: string | undefined): value is MachineIconName {
  return value !== undefined && Object.hasOwn(MACHINE_ICONS, value);
}

/**
 * Reads the setting's "name=icon" pairs (split by commas or new lines) into a
 * map from the lower-case machine name to its icon. A pair without "=", or
 * with an icon this plugin does not have, is skipped.
 */
export function parseMachineIcons(text: string | undefined): ReadonlyMap<string, MachineIconName> {
  const icons = new Map<string, MachineIconName>();
  for (const pair of (text ?? "").split(/[,\n]/)) {
    const [name, icon] = pair.split("=").map((part) => part.trim().toLowerCase());
    if (name && isMachineIcon(icon)) icons.set(name, icon);
  }
  return icons;
}
