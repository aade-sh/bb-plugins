// Which Lucide icon each rail destination gets. Pure, so `node --test` can run it.
// A destination missing here (say, a plugin installed later) keeps bb's own icon.
import type { ExperimentalSidebarNavigationItem } from "@get-bb/plugin-sdk/app";
import type { LucideName } from "./lucide-icons.ts";

const BY_ACTION: Partial<Record<ExperimentalSidebarNavigationItem["action"]["kind"], LucideName>> = {
  "new-thread": "square-pen",
  "search-threads": "search",
  "open-extensions": "plug",
  "open-skills": "zap",
};

const BY_ITEM_ID: Readonly<Record<string, LucideName>> = {
  "__bb__/automations": "repeat-2",
};

/** Plugin panels, by the plugin that owns them. */
const BY_PLUGIN_ID: Readonly<Record<string, LucideName>> = {
  automations: "repeat-2",
  "bb--storage-retention": "database",
  burn: "flame",
  github: "git-pull-request",
  "theme-preview": "palette",
  tasks: "list-checks",
  workflows: "workflow",
};

export function railIcon(item: Pick<ExperimentalSidebarNavigationItem, "id" | "action" | "pluginId">): LucideName | null {
  return BY_ITEM_ID[item.id] ?? BY_ACTION[item.action.kind] ?? pluginIcon(item.pluginId);
}

function pluginIcon(pluginId: string | null): LucideName | null {
  return pluginId === null ? null : (BY_PLUGIN_ID[pluginId] ?? null);
}

/** "9+" past nine, as bb's rail draws counts. */
export function badgeCountText(count: number | undefined): string | null {
  if (!count || count < 1) return null;
  return count > 9 ? "9+" : String(count);
}
