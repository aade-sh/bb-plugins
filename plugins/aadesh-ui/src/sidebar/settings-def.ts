// Sidebar settings: the text size of the thread list, and machine icons.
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
  machineIcons: {
    type: "string",
    label: "Sidebar · Machine icons",
    description:
      "Show these machines as an icon instead of their name (the name stays in the tooltip). Pairs of machine name and icon, split by commas, e.g. coruscant=laptop, yavin=mac-mini, endor=raspberry-pi. Icons: laptop, mac-mini, raspberry-pi. Other machines keep a laptop and their name.",
    default: "",
  },
} satisfies SettingsDefinition;
