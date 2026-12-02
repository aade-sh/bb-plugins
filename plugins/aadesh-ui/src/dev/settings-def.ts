// Dev settings: off by default.
import type { BbPluginApi } from "@get-bb/plugin-sdk";

type SettingsDefinition = Parameters<BbPluginApi["settings"]["define"]>[0];

export const devSettings = {
  devSnapshots: {
    type: "boolean",
    label: "Dev · Page snapshots",
    description:
      "Lets the UI audit ask this page for a snapshot (bb plugin rpc call aadesh-ui snapshot.request). Every letter and digit is scrambled and pictures are blanked in the page before the copy is sent; the server keeps the last ten.",
    default: false,
  },
} satisfies SettingsDefinition;
