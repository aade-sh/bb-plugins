// No jumps: when the thread changes at its end (a message you send, a tool
// result, a reply, a streaming line, the Working or Thinking row) while you are at
// the end, the thread glides to its new place instead of jumping there, up or
// down. It measures what moved on screen: a row near the end that was already
// showing. Rows that load above the screen, as when a thread opens, do not move
// that row, so they never glide. Opening or closing a row also skips the glide.
// The browser animates the rows and bb's status lines under them, so the
// glide keeps moving while bb is busy and
// restyles nothing per frame. Your own scrolling never glides. The curve is an
// exponential settle over CHAT_MOTION_MS, the "smooth follow" the user picked in
// the prototype.

import { CHAT_MOTION_MS, mountChatElements } from "./motion.ts";

const ITEMS = '[data-timeline-row-list="top-level"] > [data-timeline-items]';
const ROW = "[data-timeline-row-id]";
const EXPANDED = "aria-expanded";
const VIEWPORT = "[data-page-scroll-viewport]";
const PINNED = "[data-scroll-attached]";
const GLIDING = "data-bbespoke-chat-gliding";
const STEPS = 16;
const REFERENCE_ROWS = 3;
// A thread that just opened is still loading rows and scrolling to its end.
const SETTLE_MS = 600;
// A change taller than most of the screen jumps; a glide that long reads as a scroll.
const MAX_SHARE_OF_SCREEN = 0.75;

/** Share of the glide done after `elapsed` ms: an exponential settle that ends exactly at CHAT_MOTION_MS. */
export function glideProgress(elapsed: number): number {
  if (elapsed <= 0) return 0;
  if (elapsed >= CHAT_MOTION_MS) return 1;
  return (1 - Math.exp((-4 * elapsed) / CHAT_MOTION_MS)) / (1 - Math.exp(-4));
}

/** The glide from `offset` px back to 0, sampled so a linear animation follows the settle curve. */
export function glideKeyframes(offset: number): Keyframe[] {
  return Array.from({ length: STEPS + 1 }, (_, step) => {
    const share = step / STEPS;
    const left = offset * (1 - glideProgress(share * CHAT_MOTION_MS));
    return { offset: share, transform: `translateY(${left}px)` };
  });
}

export type RowMove = { moved: number; pinned: boolean; settled: boolean; screen: number };

/** Whether rows that moved on screen should glide: at the end of the thread, after it settled, and not too far. */
export function glides({ moved, pinned, settled, screen }: RowMove): boolean {
  const distance = Math.abs(moved);
  return pinned && settled && distance >= 0.5 && distance <= screen * MAX_SHARE_OF_SCREEN;
}

function drawnOffset(items: HTMLElement, gliding: boolean): number {
  if (!gliding) return 0;
  const transform = getComputedStyle(items).transform;
  return transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42;
}

/** The last rows, newest first, with their tops as laid out (without the glide's offset). */
function layoutTops(items: HTMLElement, offset: number): Map<Element, number> {
  const rows = Array.from(items.children).slice(-REFERENCE_ROWS).reverse();
  return new Map(rows.map((row) => [row, row.getBoundingClientRect().top - offset]));
}

/** How far the newest remembered row that is still there moved, as laid out. */
function movedSince(before: Map<Element, number>, offset: number): number {
  for (const [row, top] of before) {
    if (row.isConnected) return row.getBoundingClientRect().top - offset - top;
  }
  return 0;
}

/** bb's status lines (Working, Thinking) under the row list: its siblings that bb fades by opacity. */
function statusLines(thread: Element): HTMLElement[] {
  return Array.from(thread.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement && child.style.opacity !== "",
  );
}

/** Detect a change in the row's expanded state. */
function rowToggled({ target, oldValue }: MutationRecord): boolean {
  if (!(target instanceof Element) || !target.closest(ROW) || target.hasAttribute("aria-haspopup")) return false;
  const expanded = target.getAttribute(EXPANDED);
  return oldValue !== null && expanded !== null && oldValue !== expanded;
}

function mountGlide(items: HTMLElement): () => void {
  const viewport = items.closest<HTMLElement>(VIEWPORT);
  // The thread: the row list sits two wrappers down, the status lines beside them.
  const thread = items.parentElement?.parentElement?.parentElement?.parentElement;
  if (viewport === null || !thread) return () => {};
  const mountedAt = performance.now();
  let glide: Animation[] = [];
  let tops = layoutTops(items, 0);
  let rowMotionUntil = 0;

  const stop = () => {
    for (const motion of glide) motion.cancel();
    glide = [];
    thread.removeAttribute(GLIDING);
  };

  const start = (from: number) => {
    stop();
    thread.setAttribute(GLIDING, "");
    const frames = glideKeyframes(from);
    const motions = [items, ...statusLines(thread)].map((part) => part.animate(frames, { duration: CHAT_MOTION_MS }));
    motions[0].onfinish = () => {
      if (glide === motions) stop();
    };
    glide = motions;
  };

  // The rows changed size. bb pins a thread at its end in its own resize pass;
  // pin here too, so the move and its glide land in the same frame either way.
  const onResize = () => {
    const pinned = items.closest(PINNED) !== null;
    if (pinned) viewport.scrollTop = viewport.scrollHeight;
    const offset = drawnOffset(items, glide.length > 0);
    const moved = movedSince(tops, offset);
    tops = layoutTops(items, offset);
    const now = performance.now();
    if (now < rowMotionUntil) return;
    const settled = now - mountedAt > SETTLE_MS;
    if (glides({ moved, pinned, settled, screen: viewport.clientHeight })) start(offset - moved);
  };

  // A scroll (yours, or bb keeping the end in view) only takes new positions.
  const onScroll = () => {
    tops = layoutTops(items, drawnOffset(items, glide.length > 0));
  };

  const observer = new ResizeObserver(onResize);
  for (const part of [items, ...statusLines(thread)]) observer.observe(part);
  const rowMotion = new MutationObserver((changes) => {
    if (changes.some(rowToggled)) rowMotionUntil = performance.now() + CHAT_MOTION_MS;
  });
  rowMotion.observe(items, { attributes: true, attributeFilter: [EXPANDED], attributeOldValue: true, subtree: true });
  viewport.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    observer.disconnect();
    rowMotion.disconnect();
    viewport.removeEventListener("scroll", onScroll);
    stop();
  };
}

export function mountThreadGlide(): () => void {
  return mountChatElements(ITEMS, mountGlide);
}
