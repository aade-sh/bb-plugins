// Small rules the rail and the top bar share. Pure, so `node --test` can run it.

export type NavTarget = "current" | "split";

/** Cmd- or Ctrl-click opens the destination in a split; a plain click opens it here. */
export function targetOf(event: { metaKey: boolean; ctrlKey: boolean }): NavTarget {
  return event.metaKey || event.ctrlKey ? "split" : "current";
}

/** A button's tooltip: its label, then its shortcut in brackets when it has one. */
export function withShortcut(label: string, shortcut: { label: string } | null | undefined): string {
  return shortcut ? `${label} (${shortcut.label})` : label;
}
