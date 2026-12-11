// A message you send grows into place from its lower right corner: the bubble
// and the label above it (such as "Steer") fade in and scale from 0.96 to full
// size over 320ms. bb first shows the message in a
// temporary row (id "optimistic-user-…") and, some 30-80ms later, adds a new row
// element for the confirmed message (id "…:user-seed:…" or "…:user:…"). A CSS
// animation would restart at that swap, so this starts the motion on the
// temporary row and carries it on to the new one from the same point. Rows that
// mount for any other reason (opening or scrolling a thread) never move. The
// curve is the --bbespoke-chat-ease-in-out token (app.css).

import { CHAT_MOTION_MS, chatMotionEase, mountChatElements } from "./motion.ts";

const ITEMS = '[data-timeline-row-list="top-level"] > [data-timeline-items]';
const ROW = "[data-timeline-row-id]";
// The whole message block: the label above the bubble, the bubble, and its action row.
const MESSAGE = ".group\\/message";
const KEYFRAMES: Keyframe[] = [
  { opacity: 0, transform: "scale(0.96)", transformOrigin: "100% 100%" },
  { opacity: 1, transform: "none", transformOrigin: "100% 100%" },
];

export function isPendingUserRow(rowId: string): boolean {
  return rowId.startsWith("optimistic-user-");
}

export function isUserRow(rowId: string): boolean {
  return /:user(?:-seed)?:/.test(rowId);
}

/**
 * How far into the motion a new row starts, in ms, or null when it does not
 * move. A temporary row starts at 0; the confirmed row that follows it goes on
 * from where the temporary row was, while the motion still runs.
 */
export function motionStart(rowId: string, now: number, sentAt: number | null): number | null {
  if (isPendingUserRow(rowId)) return 0;
  if (sentAt === null || !isUserRow(rowId)) return null;
  const elapsed = now - sentAt;
  return elapsed >= 0 && elapsed < CHAT_MOTION_MS ? elapsed : null;
}

function mountRows(items: HTMLElement): () => void {
  const motions = new Set<Animation>();
  let sentAt: number | null = null;

  const start = (row: Element) => {
    const id = row.getAttribute("data-timeline-row-id") ?? "";
    const now = performance.now();
    const offset = motionStart(id, now, sentAt);
    if (offset === null) return;
    // One confirmed row carries the motion on; a later row starts fresh.
    sentAt = isPendingUserRow(id) ? now : null;
    const message = row.querySelector(MESSAGE);
    if (message === null) return;
    const motion = message.animate(KEYFRAMES, { duration: CHAT_MOTION_MS, easing: chatMotionEase("in-out") });
    motion.currentTime = offset;
    motions.add(motion);
    motion.onfinish = () => motions.delete(motion);
  };

  // Rows are direct children of the list, so only its own children are watched.
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach((node) => {
        if (node instanceof Element && node.matches(ROW)) start(node);
      });
    }
  });
  observer.observe(items, { childList: true });
  // The first send can mount the list and its temporary row at the same time.
  items.querySelectorAll(':scope > [data-timeline-row-id^="optimistic-user-"]').forEach(start);
  return () => {
    observer.disconnect();
    motions.forEach((motion) => motion.cancel());
  };
}

export function mountSendMotion(): () => void {
  return mountChatElements(ITEMS, mountRows);
}
