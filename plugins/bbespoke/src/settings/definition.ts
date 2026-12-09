// The shape bb.settings.define takes. Each part declares its settings in its
// own settings-def.ts with `satisfies SettingsDefinition`; all-settings.ts
// joins them into the one list the server declares.
import type { BbPluginApi } from "@get-bb/plugin-sdk";

export type SettingsDefinition = Parameters<BbPluginApi["settings"]["define"]>[0];
