// Page snapshots for the UI audit, off unless the devSnapshots setting is on.
// When the server asks (bb plugin rpc call bbespoke snapshot.request), an open
// page with the setting on sends one scrambled snapshot of itself.
import { useRealtime, useRpc, useSettings } from "@get-bb/plugin-sdk/app";
import type { PluginApp } from "../plugin-app.ts";
import { LucideIcon } from "../sidebar/LucideIcon.tsx";
import { SnapshotCapture, type BindCaptureAction } from "./capture-button.tsx";
import { capturePage } from "./capture.ts";
import { SNAPSHOT_REQUEST_CHANNEL, type snapshotContract } from "./snapshot-contract.ts";

function SnapshotAgent() {
  const rpc = useRpc<typeof snapshotContract>();
  useRealtime(SNAPSHOT_REQUEST_CHANNEL, () => {
    void capturePage()
      .then((snapshot) => rpc.call("snapshot.save", snapshot))
      .then((saved) => console.info(`[bbespoke] page snapshot ${saved.id} sent`))
      .catch((error: unknown) => console.warn("[bbespoke] page snapshot failed", error));
  });
  return null;
}

export function registerDev(app: PluginApp) {
  let activate: (() => void) | undefined;
  const bindAction: BindCaptureAction = (action) => { activate = action; };

  function SnapshotGate() {
    const { values } = useSettings();
    if (values?.devSnapshots !== true) return null;
    return <><SnapshotAgent /><SnapshotCapture bindAction={bindAction} /></>;
  }

  const icon = "bbespoke/capture-camera";
  app.experimental_icons.register({
    name: icon,
    component: ({ className }) => <LucideIcon name="camera" className={className} />,
  });
  app.slots.sidebarFooterAction({
    id: "capture-page",
    title: "Capture page snapshot",
    icon,
    run: () => activate?.(),
  });
  app.slots.experimental_appOverlay({ id: "page-snapshots", component: SnapshotGate });
}
