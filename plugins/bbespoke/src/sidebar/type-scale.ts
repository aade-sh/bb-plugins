// The sidebar's own two text sizes. They are fixed pixels on purpose: BB's
// tokens grow with the interface text size, and this list should stay calm
// when the chat text is set large.
import { oneOf } from "../values.ts";

export const TITLE_SIZES = ["13", "14", "15", "16"] as const;
export type TitleSize = (typeof TITLE_SIZES)[number];
export const DEFAULT_TITLE_SIZE: TitleSize = "14";

/** Every line except the title is this much smaller. */
const META_STEP_PX = 2;

export interface TypeScale {
  "--bbespoke-title": string;
  "--bbespoke-meta": string;
}

/** Stored setting values are untrusted: anything unknown falls back to the default. */
export function parseTitleSize(value: unknown): TitleSize {
  return oneOf(TITLE_SIZES, value, DEFAULT_TITLE_SIZE);
}

export function typeScale(value: unknown): TypeScale {
  const title = Number(parseTitleSize(value));
  return { "--bbespoke-title": `${title}px`, "--bbespoke-meta": `${title - META_STEP_PX}px` };
}
