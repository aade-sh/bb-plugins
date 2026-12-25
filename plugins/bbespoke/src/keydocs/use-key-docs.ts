// Client copy of one thread's Key docs. Loads on mount and on realtime updates
// for that thread; unpin updates locally at once and writes through RPC.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRealtime, useRpc } from "@get-bb/plugin-sdk/app";
import { isChangeForThread, KEY_DOCS_CHANNEL, type keyDocsContract } from "./contract.ts";
import { removeKeyDoc, type KeyDoc } from "./model.ts";

export interface KeyDocsState {
  docs: readonly KeyDoc[];
  unpin: (path: string) => void;
}

const EMPTY: readonly KeyDoc[] = [];

export function useKeyDocs(threadId: string): KeyDocsState {
  const rpc = useRpc<typeof keyDocsContract>();
  const [docs, setDocs] = useState<readonly KeyDoc[]>(EMPTY);
  const pending = useRef(0);
  const activeThreadId = useRef(threadId);
  activeThreadId.current = threadId;

  const load = useCallback(() => {
    const requestedFor = threadId;
    rpc.call("keydocs.list", { threadId: requestedFor }).then(
      (result) => {
        if (activeThreadId.current === requestedFor && pending.current === 0) {
          setDocs(result.docs);
        }
      },
      (error: unknown) => console.warn("[bbespoke] could not load key docs", error),
    );
  }, [rpc, threadId]);

  useEffect(() => {
    pending.current = 0;
    setDocs(EMPTY);
    load();
  }, [load]);

  const onChanged = useCallback(
    (payload: unknown) => {
      if (isChangeForThread(payload, threadId)) load();
    },
    [threadId, load],
  );
  useRealtime(KEY_DOCS_CHANNEL, onChanged);

  const unpin = useCallback(
    (path: string) => {
      const requestedFor = threadId;
      pending.current += 1;
      setDocs((current) => removeKeyDoc(current, path));
      rpc.call("keydocs.remove", { threadId: requestedFor, path }).then(
        (result) => {
          pending.current = Math.max(0, pending.current - 1);
          if (activeThreadId.current === requestedFor && pending.current === 0) {
            setDocs(result.docs);
          }
        },
        (error: unknown) => {
          pending.current = Math.max(0, pending.current - 1);
          console.warn("[bbespoke] could not unpin key doc", error);
          if (activeThreadId.current === requestedFor) load();
        },
      );
    },
    [rpc, threadId, load],
  );

  return { docs, unpin };
}
