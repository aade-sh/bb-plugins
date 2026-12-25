// Client copy of the server-stored concealed thread ids. Loads on mount and
// when the server publishes a change; updates locally at once when the user
// hides or shows a thread, then writes through the plugin RPC.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRealtime, useRpc } from "@get-bb/plugin-sdk/app";
import { CONCEALED_CHANNEL, type concealedContract } from "./concealed-contract.ts";
import { withConcealed } from "./concealed-model.ts";

export interface ConcealedState {
  ids: ReadonlySet<string>;
  setConcealed: (threadId: string, concealed: boolean) => void;
}

const EMPTY: ReadonlySet<string> = new Set();

export function useConcealedThreads(): ConcealedState {
  const rpc = useRpc<typeof concealedContract>();
  const [ids, setIds] = useState<ReadonlySet<string>>(EMPTY);
  const pending = useRef(0);

  const load = useCallback(() => {
    rpc.call("concealed.list", null).then(
      (result) => {
        if (pending.current === 0) setIds(new Set(result.threadIds));
      },
      (error: unknown) => console.warn("[bbespoke] could not load concealed threads", error),
    );
  }, [rpc]);

  useEffect(load, [load]);
  useRealtime(CONCEALED_CHANNEL, load);

  const setConcealed = useCallback(
    (threadId: string, concealed: boolean) => {
      pending.current += 1;
      setIds((current) => withConcealed(current, threadId, concealed));
      rpc.call("concealed.set", { threadId, concealed }).then(
        (result) => {
          pending.current = Math.max(0, pending.current - 1);
          if (pending.current === 0) setIds(new Set(result.threadIds));
        },
        (error: unknown) => {
          pending.current = Math.max(0, pending.current - 1);
          console.warn("[bbespoke] could not update concealed thread", error);
          load();
        },
      );
    },
    [rpc, load],
  );

  return { ids, setConcealed };
}
