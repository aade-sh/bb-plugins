// aadesh-ui: one plugin for all of aade-sh's bb UI.
//   chat    — the chat restyle (from Beautiful Chat)
//   sidebar — the thread list, icon rail, and compact top bar
//   fonts   — local fonts and type tuning per browser (from Fonts)
//   keys    — Vimium-style keyboard control (from bbium)
//   preview — Markdown file-preview width and spacing (from Preview Layout)
//   dev     — scrambled page snapshots for the UI audit (off by default)
// Flexoki themes come from the manifest (package.json bb.themes), not from code.
import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { registerChat } from "./src/chat/register.tsx";
import { registerSidebar } from "./src/sidebar/register.tsx";
import { registerFonts } from "./src/fonts/register.tsx";
import { registerKeys } from "./src/keys/register.tsx";
import { registerPreview } from "./src/preview/register.tsx";
import { registerDev } from "./src/dev/register.tsx";

export default definePluginApp((app) => {
  registerChat(app);
  registerSidebar(app);
  registerFonts(app);
  registerKeys(app);
  registerPreview(app);
  registerDev(app);
});
