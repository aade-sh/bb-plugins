// Preview: keeps Markdown file previews' width and spacing whatever the colour
// scheme, through one style element that follows the settings.
import { useSettings } from "@get-bb/plugin-sdk/app";
import type { PluginApp } from "../plugin-app.ts";
import { previewCss } from "./layout.ts";

function PreviewLayoutStyle() {
  const { values } = useSettings();
  // Until settings arrive the defaults apply, so the first frame has the layout.
  return <style data-aadesh-preview-layout="">{previewCss(values ?? {})}</style>;
}

export function registerPreview(app: PluginApp) {
  app.slots.experimental_appOverlay({ id: "preview-layout", component: PreviewLayoutStyle });
}
