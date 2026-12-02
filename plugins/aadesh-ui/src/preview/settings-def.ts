// Preview settings (from Preview Layout). The client clamps the values too:
// see layout.ts.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { PREVIEW_DEFAULTS } from "./layout.ts";

type SettingsDefinition = Parameters<BbPluginApi["settings"]["define"]>[0];

export const previewSettings = {
  previewWidth: {
    type: "number",
    label: "Preview · Width (characters)",
    description: "Maximum width of Markdown file previews, in characters: a whole number from 20 to 200.",
    default: PREVIEW_DEFAULTS.width,
  },
  previewCentered: {
    type: "boolean",
    label: "Preview · Center",
    description: "Center Markdown file previews in their panel.",
    default: PREVIEW_DEFAULTS.centered,
  },
  previewTopSpace: {
    type: "number",
    label: "Preview · Top space (px)",
    description: "Space above Markdown file previews, in pixels: a whole number from 0 to 256.",
    default: PREVIEW_DEFAULTS.topSpace,
  },
} satisfies SettingsDefinition;
