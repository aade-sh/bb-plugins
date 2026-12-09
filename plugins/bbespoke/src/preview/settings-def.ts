// Preview settings. The client checks the values again:
// a value out of range takes its default (layout.ts).
import type { SettingsDefinition } from "../settings/definition.ts";
import { PREVIEW_DEFAULTS } from "./layout.ts";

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
