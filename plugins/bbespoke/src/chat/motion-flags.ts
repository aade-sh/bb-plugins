// TEMPORARY: test switches for the chat motions, drawn as icons in the rail so
// each motion can be turned off and on while we compare. The state lives in
// this window's local storage, so a switch changes no plugin setting. Remove
// this file and its two users once the motions are settled.
import { useSyncExternalStore } from "react";

export const MOTION_FLAGS = [
  { id: "glide", label: "Box glide", icon: "keyboard" },
  { id: "bubble", label: "Send bubble", icon: "message-square" },
  { id: "anchor", label: "Start at the bottom", icon: "chevron-down" },
  { id: "flow", label: "No jumps", icon: "activity" },
  { id: "gaps", label: "Working… between steps", icon: "ellipsis" },
] as const;
export type MotionFlag = (typeof MOTION_FLAGS)[number]["id"];

const KEY = "bbespoke-motion-off";
const EVENT = "bbespoke-motion-flags";

/** The list of motions that are off after one switch is flipped. */
export function flipped(off: readonly string[], flag: string): string[] {
  return off.includes(flag) ? off.filter((id) => id !== flag) : [...off, flag];
}

function readOff(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function toggleMotion(flag: MotionFlag): void {
  localStorage.setItem(KEY, JSON.stringify(flipped(readOff(), flag)));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useMotionOn(flag: MotionFlag): boolean {
  return useSyncExternalStore(subscribe, () => !readOff().includes(flag));
}
