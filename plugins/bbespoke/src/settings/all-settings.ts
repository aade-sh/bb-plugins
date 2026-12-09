// Every setting the UI parts read, in one list. bb stores the values (so
// `bb plugin config bbespoke` still reads and writes them); the plugin's own
// settings page (SettingsPage.tsx) edits them through the settings.set RPC.
import { chatSettings } from "../chat/settings-def.ts";
import { sidebarSettings } from "../sidebar/settings-def.ts";
import { keysSettings } from "../keys/settings-def.ts";
import { previewSettings } from "../preview/settings-def.ts";
import { devSettings } from "../dev/settings-def.ts";

export const allSettings = { ...chatSettings, ...sidebarSettings, ...keysSettings, ...previewSettings, ...devSettings };

export type SettingKey = keyof typeof allSettings;
export type SettingValue = string | number | boolean;

export function isSettingKey(value: unknown): value is SettingKey {
  return typeof value === "string" && Object.hasOwn(allSettings, value);
}
