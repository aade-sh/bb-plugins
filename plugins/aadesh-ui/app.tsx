// aadesh-ui: one plugin for all of aade-sh's bb UI.
//   chat    — the chat restyle (from Beautiful Chat)
//   sidebar — the thread list, icon rail, and compact top bar
//   fonts   — local fonts and type tuning per browser (from Fonts)
//   keys    — Vimium-style keyboard control (from bbium)
// Flexoki themes come from the manifest (package.json bb.themes), not from code.
import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { registerChat } from "./src/chat/register.tsx";
import { registerSidebar } from "./src/sidebar/register.tsx";
import { registerFonts } from "./src/fonts/register.tsx";
import { registerKeys } from "./src/keys/register.tsx";

export default definePluginApp((app) => {
  registerChat(app);
  registerSidebar(app);
  registerFonts(app);
  registerKeys(app);
});
