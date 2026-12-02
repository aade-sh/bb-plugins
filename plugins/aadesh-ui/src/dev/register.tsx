// Page snapshots for the UI audit, off unless the devSnapshots setting is on.
// When the server asks (bb plugin rpc call aadesh-ui snapshot.request), an open
// page with the setting on sends one scrambled snapshot of itself.
import { useRealtime, useRpc, useSettings } from "@get-bb/plugin-sdk/app";
import type { PluginApp } from "../plugin-app.ts";
import { capturePage } from "./capture.ts";
import { SNAPSHOT_REQUEST_CHANNEL, type snapshotContract } from "./snapshot-contract.ts";

function SnapshotAgent() {
  const rpc = useRpc<typeof snapshotContract>();
  useRealtime(SNAPSHOT_REQUEST_CHANNEL, () => {
    void capturePage()
      .then((snapshot) => rpc.call("snapshot.save", snapshot))
      .then((saved) => console.info(`[aadesh-ui] page snapshot ${saved.id} sent`))
      .catch((error: unknown) => console.warn("[aadesh-ui] page snapshot failed", error));
  });
  return null;
}

function SnapshotGate() {
  const { values } = useSettings();
  return values?.devSnapshots === true ? <SnapshotAgent /> : null;
}

export function registerDev(app: PluginApp) {
  app.slots.experimental_appOverlay({ id: "page-snapshots", component: SnapshotGate });
}
