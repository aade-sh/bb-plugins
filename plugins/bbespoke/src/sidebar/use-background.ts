// Client copy of the server-stored background thread ids. Loads on mount and
// when the server publishes a change; updates locally at once when the user
// moves a thread into or out of Background, then writes through the plugin RPC.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRealtime, useRpc } from "@get-bb/plugin-sdk/app";
import { BACKGROUND_CHANNEL, type backgroundContract } from "./background-contract.ts";
import { withBackground } from "./background-model.ts";

export interface BackgroundState {
  ids: ReadonlySet<string>;
  setBackground: (threadId: string, background: boolean) => void;
}

const EMPTY: ReadonlySet<string> = new Set();

export function useBackgroundThreads(): BackgroundState {
  const rpc = useRpc<typeof backgroundContract>();
  const [ids, setIds] = useState<ReadonlySet<string>>(EMPTY);
  const pending = useRef(0);

  const load = useCallback(() => {
    rpc.call("background.list", null).then(
      (result) => {
        if (pending.current === 0) setIds(new Set(result.threadIds));
      },
      (error: unknown) => console.warn("[bbespoke] could not load background threads", error),
    );
  }, [rpc]);

  useEffect(load, [load]);
  useRealtime(BACKGROUND_CHANNEL, load);

  const setBackground = useCallback(
    (threadId: string, background: boolean) => {
      pending.current += 1;
      setIds((current) => withBackground(current, threadId, background));
      rpc.call("background.set", { threadId, background }).then(
        (result) => {
          pending.current = Math.max(0, pending.current - 1);
          if (pending.current === 0) setIds(new Set(result.threadIds));
        },
        (error: unknown) => {
          pending.current = Math.max(0, pending.current - 1);
          console.warn("[bbespoke] could not update background thread", error);
          load();
        },
      );
    },
    [rpc, load],
  );

  return { ids, setBackground };
}
