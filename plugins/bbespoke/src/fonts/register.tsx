// Fonts: local font families and type tuning, kept in
// each browser. A content script applies the saved choices on every page; the
// editor (FontsSettings.tsx) lives in the settings page's Fonts tab.
import type { PluginApp } from "../plugin-app.ts";
import { startTypographyClient } from "./client-runtime.ts";
import "./app.css";

export function registerFonts(app: PluginApp) {
  app.contentScripts.register({
    id: "typography-client",
    mount({ signal }) {
      return startTypographyClient(signal);
    },
  });
}
