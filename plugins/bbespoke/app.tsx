// BBespoke (plugin id bbespoke): a calmer bb UI in one plugin.
//   chat    — the chat restyle
//   sidebar — the thread list, icon rail, and compact top bar
//   fonts   — local fonts and type tuning per browser
//   keys    — Vimium-style keyboard control
//   preview — Markdown file-preview width and spacing
//   dev     — scrambled page snapshots for the UI audit (off by default)
//   prs     — every PR in a session's work, in a row above the chat box
//   settings — the plugin's own settings page, one tab per part
// Flexoki themes come from the manifest (package.json bb.themes), not from code.
import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { registerAgentIcons } from "./src/agents/register.tsx";
import { registerChat } from "./src/chat/register.tsx";
import { registerSidebar } from "./src/sidebar/register.tsx";
import { registerFonts } from "./src/fonts/register.tsx";
import { registerKeys } from "./src/keys/register.tsx";
import { registerPreview } from "./src/preview/register.tsx";
import { registerDev } from "./src/dev/register.tsx";
import { registerPrs } from "./src/prs/register.tsx";
import { registerSettingsPage } from "./src/settings/register.tsx";

export default definePluginApp((app) => {
  registerAgentIcons(app);
  registerChat(app);
  registerSidebar(app);
  registerFonts(app);
  registerKeys(app);
  registerPreview(app);
  registerDev(app);
  registerPrs(app);
  registerSettingsPage(app);
});
