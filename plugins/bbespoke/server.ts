// bb-plugin-bbespoke — declares every setting the UI parts read (one list:
// src/settings/all-settings.ts), the RPC calls the page makes, and the
// monitoring marks agents set (src/monitor). Fonts keeps
// its choices in each browser, so it declares none here; the Flexoki themes are
// manifest-only (package.json bb.themes).
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { registerKeyDocs } from "./src/keydocs/server.ts";
import { registerSettings } from "./src/settings/server.ts";
import { registerSnapshots } from "./src/dev/server.ts";
import { registerMonitors } from "./src/monitor/server.ts";
import { registerConcealed } from "./src/sidebar/concealed-server.ts";
import { registerBackground } from "./src/sidebar/background-server.ts";

export default async function plugin(bb: BbPluginApi) {
  registerKeyDocs(bb);
  registerSettings(bb);
  registerSnapshots(bb);
  registerMonitors(bb);
  registerConcealed(bb);
  registerBackground(bb);
}
