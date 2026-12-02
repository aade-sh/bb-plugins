// bb-plugin-aadesh-ui — declares every setting the UI parts read, in one list.
// Fonts keeps its choices in each browser, so it declares none here; the
// Flexoki themes are manifest-only (package.json bb.themes).
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { chatSettings } from "./src/chat/settings-def.ts";
import { sidebarSettings } from "./src/sidebar/settings-def.ts";
import { keysSettings } from "./src/keys/settings-def.ts";
import { previewSettings } from "./src/preview/settings-def.ts";
import { devSettings } from "./src/dev/settings-def.ts";
import { registerSnapshots } from "./src/dev/server.ts";

export default async function plugin(bb: BbPluginApi) {
  bb.settings.define({ ...chatSettings, ...sidebarSettings, ...keysSettings, ...previewSettings, ...devSettings });
  registerSnapshots(bb);
}
