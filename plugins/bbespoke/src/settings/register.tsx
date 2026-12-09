// Settings page: the plugin's own page in Settings → Plugins → BBespoke.
import type { PluginApp } from "../plugin-app.ts";
import "./settings.css";
import { SettingsPage } from "./SettingsPage.tsx";

export function registerSettingsPage(app: PluginApp) {
  app.slots.settingsSection({ id: "settings", component: SettingsPage });
}
