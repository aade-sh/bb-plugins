// Where a HoverTip goes. Pure, so `node --test` can run it.

/** Space between the tooltip and its target, and the least space to the window's edges. */
const GAP = 4;
const EDGE = 8;

export interface Placement {
  left: number;
  top: number;
}

/** Centred above the target, kept inside the window; below it when there is no room above. */
export function placeTip(target: DOMRect, size: { width: number; height: number }, viewportWidth: number): Placement {
  const centred = target.left + target.width / 2 - size.width / 2;
  const left = Math.min(Math.max(EDGE, centred), viewportWidth - size.width - EDGE);
  const above = target.top - GAP - size.height;
  return { left, top: above >= EDGE ? above : target.bottom + GAP };
}
