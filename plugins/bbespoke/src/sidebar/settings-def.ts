// Sidebar settings: the text size of the thread list, machine icons, where the
// counts sit, the folder order, and when threads move to the Inactive section.
import type { SettingsDefinition } from "../settings/definition.ts";
import { DEFAULT_TITLE_SIZE, TITLE_SIZES } from "./type-scale.ts";
import { DEFAULT_INACTIVE_AFTER, INACTIVE_AFTER } from "./inactive-after.ts";
import { DEFAULT_FOLDER_ORDER, FOLDER_ORDERS } from "./folder-order.ts";
import { COUNTS_SIDES, DEFAULT_COUNTS_SIDE } from "./counts-side.ts";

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
      "Show these machines as an icon instead of their name (the name stays in the tooltip). Pairs of machine name and icon, split by commas, e.g. macbook=laptop, studio=mac-mini, pi=raspberry-pi. Icons: laptop, mac-mini, raspberry-pi. Other machines keep a laptop and their name.",
    default: "",
  },
  countsSide: {
    type: "select",
    label: "Sidebar · Counts",
    description:
      "Where a card's PR and sub-session counts sit on its small line. left: after the machine icon; right: before the agent icon.",
    options: [...COUNTS_SIDES],
    default: DEFAULT_COUNTS_SIDE,
  },
  folderOrder: {
    type: "select",
    label: "Sidebar · Folder order",
    description:
      "az: folders by name, so they never move on their own; newest: the folder where you last started a thread comes first; custom: the order you drag folders into by their grip. Dragging a folder sets custom. Inside a folder, a thread moves up only when it finishes or needs you.",
    options: [...FOLDER_ORDERS],
    default: DEFAULT_FOLDER_ORDER,
  },
  folderCustomOrder: {
    type: "string",
    label: "Sidebar · Custom folder order",
    description:
      "The project IDs of the custom folder order, split by commas. Dragging a folder in the sidebar writes it. A project that is not in it goes to the top.",
    default: "",
  },
  inactiveAfter: {
    type: "select",
    label: "Sidebar · Move to Inactive after",
    description:
      "Days a thread sits unchanged before it moves to the closed Inactive section at the bottom of the list: 0.5 (12 hours), 1 to 7, 10, 14, 21, 30, 60, or 90. Threads that are pinned, open, working, waiting on you, unread, queued, or monitoring stay. never turns the section off.",
    options: [...INACTIVE_AFTER],
    default: DEFAULT_INACTIVE_AFTER,
  },
} satisfies SettingsDefinition;
