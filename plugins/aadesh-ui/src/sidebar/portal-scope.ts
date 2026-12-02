// Portaled content (menus) leaves the plugin's mount, where its Tailwind
// classes are scoped. These attributes put it back in the plugin's style scope
// and mark it as an interactive overlay for bb.
declare const __BB_PLUGIN_ID__: string | undefined;

export function portalScopeProps(): Record<string, string> {
  const pluginId = typeof __BB_PLUGIN_ID__ === "string" ? __BB_PLUGIN_ID__ : undefined;
  return {
    "data-bb-portaled-overlay": "",
    "data-bb-plugin-root": "",
    ...(pluginId === undefined ? {} : { "data-bb-plugin": pluginId }),
  };
}
