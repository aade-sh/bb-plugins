// The keys part's settings, read safely: defaults, limits, and the parser that
// the keyboard overlay and the settings page share. Stored values are
// untrusted, so anything invalid takes its default. Pure, so `node --test`
// can run it.
import { oneOf } from "../values.ts";
export const THEMES = ["keycap", "vimium", "bb", "mono"] as const;
export type Theme = (typeof THEMES)[number];
export const DEFAULT_THEME: Theme = "keycap";

export const DEFAULT_CHARS = "sadfjklewcmpgh";
export const DEFAULT_SCROLL_STEP = 70;
export const MAX_SCROLL_STEP = 2000;

/** Every normal-mode key, in the order the settings page shows them; case matters (g vs G). */
export const NORMAL_KEYS = ["f", "i", "j", "k", "d", "u", "g", "G"] as const;

export type Config = {
  enabled: boolean;
  chars: string;
  scrollStep: number;
  theme: Theme;
  customCss: string;
  /** Normal-mode keys this plugin leaves alone, e.g. "jk" so another plugin can use them. */
  disabledKeys: string;
};

export function parseTheme(raw: unknown): Theme {
  return oneOf(THEMES, raw, DEFAULT_THEME);
}

function isNormalKey(char: string): boolean {
  return (NORMAL_KEYS as readonly string[]).includes(char);
}

/** Unique normal-mode keys from the setting; anything else is dropped. */
export function parseDisabledKeys(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return [...new Set(raw)].filter(isNormalKey).join("");
}

/** Lowercase, unique a-z characters; falls back to the default below 2. */
export function parseChars(raw: unknown): string {
  if (typeof raw !== "string") return DEFAULT_CHARS;
  const unique = [...new Set(raw.toLowerCase().replace(/[^a-z]/g, ""))].join("");
  return unique.length >= 2 ? unique : DEFAULT_CHARS;
}

/** Whole pixels from 1 to MAX_SCROLL_STEP; zero, negative, or not a number takes the default. */
function parseScrollStep(raw: unknown): number {
  const step = Number(raw);
  return Number.isFinite(step) && step > 0 ? Math.min(Math.max(1, Math.round(step)), MAX_SCROLL_STEP) : DEFAULT_SCROLL_STEP;
}

/** Normalize raw plugin settings; bad values fall back to defaults. */
export function parseSettings(values: Readonly<Record<string, unknown>> | undefined): Config {
  return {
    enabled: values?.vimKeys !== false,
    chars: parseChars(values?.hintCharacters),
    scrollStep: parseScrollStep(values?.scrollStep),
    theme: parseTheme(values?.theme),
    customCss: typeof values?.customCss === "string" ? values.customCss : "",
    disabledKeys: parseDisabledKeys(values?.disabledKeys),
  };
}
