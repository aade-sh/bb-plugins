// Keys settings (from bbium): the keyboard overlay reads these through useSettings.
import type { BbPluginApi } from "@get-bb/plugin-sdk";

type SettingsDefinition = Parameters<BbPluginApi["settings"]["define"]>[0];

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
    description: "Keys bbium leaves to bb and other plugins, e.g. jk when the sidebar switches threads with j/k. Any of f i j k d u g G.",
    default: "",
  },
  hintCharacters: {
    type: "string",
    label: "Keys · Hint characters",
    description: "Letters used for labels, home row first. At least 2 unique letters a-z.",
    default: "sadfjklewcmpgh",
  },
  scrollStep: {
    type: "number",
    label: "Keys · Scroll step (px)",
    description: "Distance for j/k. d/u always scroll half a screen.",
    default: 70,
  },
  theme: {
    type: "select",
    label: "Keys · Hint theme",
    options: ["keycap", "vimium", "bb", "mono"],
    description: "keycap: bb-style key chips with the typed letters in the accent color. vimium: yellow labels. bb: the app accent color, follows light/dark. mono: text color on background.",
    default: "keycap",
  },
  customCss: {
    type: "string",
    label: "Keys · Custom CSS",
    description: "Applied after the theme. Set --bbium-* variables on [data-bbium-root] or style .bbium-hint directly. See the bbium skill for the full list.",
    experimental_multiline: true,
    default: "",
  },
} satisfies SettingsDefinition;
