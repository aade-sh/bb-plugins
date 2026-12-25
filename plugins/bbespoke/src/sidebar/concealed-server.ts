// Server side of concealed sidebar threads: one KV entry per concealed thread
// id, RPC calls to list and update them, realtime notification on change, and
// cleanup when a thread is archived or deleted.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { CONCEALED_CHANNEL, concealedContract, type SetConcealedInput } from "./concealed-contract.ts";

const PREFIX = "concealed:";

function createStore(bb: BbPluginApi) {
  const kv = bb.storage.kv;
  const changed = () => bb.realtime.publish(CONCEALED_CHANNEL, { at: Date.now() });
  const list = async (): Promise<string[]> => {
    const keys = await kv.list(PREFIX);
    return keys.map((key) => key.slice(PREFIX.length)).filter(Boolean);
  };
  const set = async (threadId: string, concealed: boolean): Promise<string[]> => {
    const key = PREFIX + threadId;
    if (concealed) await kv.set(key, { at: Date.now() });
    else await kv.delete(key);
    changed();
    return list();
  };
  const removeIfPresent = async (threadId: string): Promise<void> => {
    const key = PREFIX + threadId;
    if ((await kv.get(key)) === undefined) return;
    await kv.delete(key);
    changed();
  };
  return { list, set, removeIfPresent };
}

export function registerConcealed(bb: BbPluginApi) {
  const store = createStore(bb);
  bb.rpc.register(concealedContract, {
    async "concealed.list"() {
      return { threadIds: await store.list() };
    },
    async "concealed.set"({ threadId, concealed }: SetConcealedInput) {
      return { threadIds: await store.set(threadId.trim(), concealed) };
    },
  });
  bb.events.on("thread.archived", ({ thread }) => {
    void store.removeIfPresent(thread.id);
  });
  bb.events.on("thread.deleted", ({ thread }) => {
    void store.removeIfPresent(thread.id);
  });
}
