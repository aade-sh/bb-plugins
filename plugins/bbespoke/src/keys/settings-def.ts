// Keys settings: the keyboard overlay reads these through
// useSettings, and config.ts parses them with the same defaults.
import type { SettingsDefinition } from "../settings/definition.ts";
import { DEFAULT_CHARS, DEFAULT_SCROLL_STEP, DEFAULT_THEME, THEMES } from "./config.ts";

export const keysSettings = {
  vimKeys: {
    type: "boolean",
    label: "Keys · Vim keys",
    description: "f hints, j/k and d/u scroll, gg/G top and bottom, i composer. Active when focus is outside a text field (press Esc in the composer).",
    default: true,
  },
  disabledKeys: {
    type: "string",
    label: "Keys · Disabled keys",
    description: "Keys BBespoke leaves to bb and other plugins, e.g. jk when the sidebar switches threads with j/k. Any of f i j k d u g G.",
    default: "",
  },
  hintCharacters: {
    type: "string",
    label: "Keys · Hint characters",
    description: "Letters used for labels, home row first. At least 2 unique letters a-z.",
    default: DEFAULT_CHARS,
  },
  scrollStep: {
    type: "number",
    label: "Keys · Scroll step (px)",
    description: "Distance for j/k. d/u always scroll half a screen.",
    default: DEFAULT_SCROLL_STEP,
  },
  theme: {
    type: "select",
    label: "Keys · Hint theme",
    options: [...THEMES],
    description: "keycap: bb-style key chips with the typed letters in the accent color. vimium: yellow labels. bb: the app accent color, follows light/dark. mono: text color on background.",
    default: DEFAULT_THEME,
  },
  customCss: {
    type: "string",
    label: "Keys · Custom CSS",
    description: "Applied after the theme. Set --bbespoke-keys-* variables on [data-bbespoke-keys-root] or style .bbespoke-keys-hint directly. See the bbespoke-keys skill for the full list.",
    experimental_multiline: true,
    default: "",
  },
} satisfies SettingsDefinition;
