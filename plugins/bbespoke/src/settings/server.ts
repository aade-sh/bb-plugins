// Server side of the settings page: declares every setting with bb, and saves
// values for the page and the sidebar, one or several in one write. The write goes through bb's own settings
// store, so open pages see it at once, the same as `bb plugin config set`.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { allSettings, type SettingValue } from "./all-settings.ts";
import { settingsContract, type SetInput, type SetManyInput } from "./contract.ts";

export function registerSettings(bb: BbPluginApi) {
  const settings = bb.settings.define(allSettings);
  bb.rpc.register(settingsContract, {
    async "settings.set"({ key, value }: SetInput) {
      const values = await settings.experimental_set({ [key]: value });
      return { values: values as Record<string, SettingValue> };
    },
    async "settings.setMany"({ values }: SetManyInput) {
      // The contract checked the keys and plain value types; bb checks each
      // value against its setting when it stores it.
      const stored = await settings.experimental_set(values as Parameters<typeof settings.experimental_set>[0]);
      return { values: stored as Record<string, SettingValue> };
    },
  });
}
