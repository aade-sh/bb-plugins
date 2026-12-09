// Shared helpers for the chat's own motion. Each motion uses the curve tokens
// from app.css and mounts only while the reader allows motion. CHAT_MOTION_MS is
// the default duration; a motion with a duration the user picked names its own.

export const CHAT_MOTION_MS = 320;

export function chatMotionEase(curve: "out" | "in-out" | "settle"): string | undefined {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(`--bbespoke-chat-ease-${curve}`)
    .trim();
  return value || undefined;
}

/** Mounts while prefers-reduced-motion is off, and unmounts when it turns on. */
export function mountWhenMotionAllowed(mount: () => () => void): () => void {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  let dispose: (() => void) | undefined;

  const sync = () => {
    dispose?.();
    dispose = preference.matches ? undefined : mount();
  };

  sync();
  preference.addEventListener("change", sync);
  return () => {
    preference.removeEventListener("change", sync);
    dispose?.();
  };
}

function containsMatch(node: Node, selector: string): boolean {
  return node instanceof Element && (node.matches(selector) || node.querySelector(selector) !== null);
}

/** Mounts on each element that matches, including ones bb adds later, and disposes when bb removes it. */
export function mountChatElements(
  selector: string,
  mount: (element: HTMLElement) => () => void,
): () => void {
  const mounted = new Map<HTMLElement, () => void>();

  const attach = () => {
    document.querySelectorAll<HTMLElement>(selector).forEach((element) => {
      if (!mounted.has(element)) mounted.set(element, mount(element));
    });
  };

  const detach = (dispose: () => void, element: HTMLElement) => {
    if (element.isConnected) return;
    dispose();
    mounted.delete(element);
  };

  const observer = new MutationObserver((records) => {
    mounted.forEach(detach);
    if (records.some((record) => Array.from(record.addedNodes).some((node) => containsMatch(node, selector)))) {
      attach();
    }
  });

  attach();
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    mounted.forEach((dispose) => dispose());
  };
}
