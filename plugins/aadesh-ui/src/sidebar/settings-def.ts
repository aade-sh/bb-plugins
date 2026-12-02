// Sidebar settings: the text size of the thread list.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { DEFAULT_TITLE_SIZE, TITLE_SIZES } from "./type-scale.ts";

type SettingsDefinition = Parameters<BbPluginApi["settings"]["define"]>[0];

export const sidebarSettings = {
  titleSize: {
    type: "select",
    label: "Sidebar · Title size",
    description: "Size of thread titles in pixels. Every other line in the list is 2px smaller.",
    options: [...TITLE_SIZES],
    default: DEFAULT_TITLE_SIZE,
  },
} satisfies SettingsDefinition;
