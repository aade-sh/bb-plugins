// The page's copy of the monitoring marks, by thread id. It loads once and
// again whenever the server says the marks changed; a mark past its end time
// is dropped where it is drawn (see MonitorMark).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRealtime, useRpc } from "@get-bb/plugin-sdk/app";
import { MONITORS_CHANNEL, type monitorContract } from "./contract.ts";
import type { Monitor } from "./model.ts";

export function useMonitors(): ReadonlyMap<string, Monitor> {
  const rpc = useRpc<typeof monitorContract>();
  const [monitors, setMonitors] = useState<readonly Monitor[]>([]);
  const load = useCallback(() => {
    rpc.call("monitor.list", null).then(
      (result) => setMonitors(result.monitors),
      (error: unknown) => console.warn("[bbespoke] could not load monitoring marks", error),
    );
  }, [rpc]);
  useEffect(load, [load]);
  useRealtime(MONITORS_CHANNEL, load);
  return useMemo(() => new Map(monitors.map((monitor) => [monitor.threadId, monitor])), [monitors]);
}
