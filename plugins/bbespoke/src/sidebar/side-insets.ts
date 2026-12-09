// Equal space on both sides of the cards. bb's sidebar scroll area keeps a
// strip for the scroll bar on the right (`scrollbar-gutter: stable`): 11px with
// classic scroll bars, 0 with overlay ones. The list measures that strip and
// pads its left side to match, so the cards sit in the middle.
// No React or DOM here, so `node --test` can run it; hooks.ts measures.

/** The space we want between the sidebar edge and a card, on each side. */
export const BASE_INSET_PX = 8;

export interface SideInsets {
  /** Space on each side of the cards, as you see it. */
  inset: number;
  /** The list's own right padding: the inset less the scroll bar strip. */
  paddingRight: number;
}

/** Strip widths arrive from layout and can be fractional, negative, or NaN. */
export function sideInsets(gutterPx: number): SideInsets {
  const gutter = Number.isFinite(gutterPx) ? Math.max(0, Math.round(gutterPx)) : 0;
  const inset = Math.max(BASE_INSET_PX, gutter);
  return { inset, paddingRight: inset - gutter };
}

/** The CSS variables the list and the top bar read. */
export function insetVariables(insets: SideInsets): Record<"--bbespoke-inset" | "--bbespoke-inset-right", string> {
  return { "--bbespoke-inset": `${insets.inset}px`, "--bbespoke-inset-right": `${insets.paddingRight}px` };
}
