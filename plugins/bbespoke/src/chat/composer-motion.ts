// The chat box glides to its new height when its text changes that height: a new
// line, a paste, or the box clearing on Send. Without this the box jumps in one
// frame. The glide runs on the text area, not on the whole box, so the row under
// it (model, microphone, send) rides on the box's bottom edge and is never cut
// off, and a new line shows as the text area opens. It goes 1px past the new
// height and settles back (a small bounce, at most a quarter of the change). bb
// animates the box itself when it opens or closes on focus and blur; a change
// while that runs stays bb's. The text never fades. The curves are the
// --bbespoke-chat-ease-settle and --bbespoke-chat-ease-in-out tokens (app.css).

import { chatMotionEase, mountChatElements } from "./motion.ts";

const TEXT_AREA = "[data-follow-up-composer] form[data-promptbox] [data-promptbox-editor-scroll]";
// The user picked these values in the prototype: 360ms, a 1px bounce reached at 60% of the glide.
const GLIDE_MS = 360;
const BOUNCE_PX = 1;
const PEAK_AT = 0.6;

export type TextResize = { delta: number; bbResizing: boolean };

/** Whether a change of the text area's height is ours to glide: big enough, and not during bb's own open or close. */
export function glidesResize({ delta, bbResizing }: TextResize): boolean {
  return Math.abs(delta) >= 0.5 && !bbResizing;
}

/** How far past its new height the text area goes before it settles: 1px, at most a quarter of the change. */
export function bounceOf(delta: number): number {
  return Math.sign(delta) * Math.min(BOUNCE_PX, Math.abs(delta) / 4);
}

/**
 * The glide from one height to the next, through the bounce. The min and max
 * heights open for the glide, so bb's own limits on the text area do not cut
 * the bounce off at the smallest or largest size.
 */
export function glideFrames(from: number, to: number, settle?: string, inOut?: string): Keyframe[] {
  const peak = to + bounceOf(to - from);
  const minHeight = `${Math.min(from, peak)}px`;
  const maxHeight = `${Math.max(from, peak)}px`;
  const at = (height: number): Keyframe => ({ height: `${height}px`, minHeight, maxHeight });
  return [
    { ...at(from), easing: settle },
    { ...at(peak), offset: PEAK_AT, easing: inOut },
    at(to),
  ];
}

function bbResizing(form: HTMLElement | null): boolean {
  if (form === null) return false;
  return form.getAnimations().some((motion) => motion instanceof CSSTransition && motion.transitionProperty === "height");
}

function mountTextArea(area: HTMLElement): () => void {
  const form = area.closest<HTMLElement>("form[data-promptbox]");
  const height = () => area.getBoundingClientRect().height;
  let resting = height();
  let glide: Animation | undefined;

  // The text changed. Glide from the height on screen (mid-glide if one runs) to the new one.
  const onText = () => {
    const from = glide ? height() : resting;
    glide?.cancel();
    glide = undefined;
    const to = height();
    resting = to;
    if (!glidesResize({ delta: to - from, bbResizing: bbResizing(form) })) return;

    const frames = glideFrames(from, to, chatMotionEase("settle"), chatMotionEase("in-out"));
    const motion = area.animate(frames, { duration: GLIDE_MS });
    motion.onfinish = () => {
      if (glide === motion) glide = undefined;
    };
    glide = motion;
  };

  // Keeps the resting height current when something else changes it, such as a narrower pane.
  const onResize = () => {
    if (!glide) resting = height();
  };

  const text = new MutationObserver(onText);
  text.observe(area, { childList: true, characterData: true, subtree: true });
  const size = new ResizeObserver(onResize);
  size.observe(area);
  return () => {
    text.disconnect();
    size.disconnect();
    glide?.cancel();
  };
}

export function mountComposerMotion(): () => void {
  return mountChatElements(TEXT_AREA, mountTextArea);
}
