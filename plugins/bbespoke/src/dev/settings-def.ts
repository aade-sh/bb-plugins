// Dev settings: off by default.
import type { SettingsDefinition } from "../settings/definition.ts";

export const devSettings = {
  devSnapshots: {
    type: "boolean",
    label: "Dev · Page snapshots",
    description:
      "Shows a capture button in the sidebar footer and lets the UI audit request a snapshot. The page scrambles text and blanks pictures before it sends the snapshot, and the server keeps the last ten.",
    default: false,
  },
} satisfies SettingsDefinition;
