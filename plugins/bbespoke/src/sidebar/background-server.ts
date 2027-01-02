// Server side of background sidebar threads: one KV entry per background thread
// id, RPC calls to list and update them, realtime notification on change, and
// cleanup when a thread is archived or deleted.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { BACKGROUND_CHANNEL, backgroundContract, type SetBackgroundInput } from "./background-contract.ts";

const PREFIX = "background:";

function createStore(bb: BbPluginApi) {
  const kv = bb.storage.kv;
  const changed = () => bb.realtime.publish(BACKGROUND_CHANNEL, { at: Date.now() });
  const list = async (): Promise<string[]> => {
    const keys = await kv.list(PREFIX);
    return keys.map((key) => key.slice(PREFIX.length)).filter(Boolean);
  };
  const set = async (threadId: string, background: boolean): Promise<string[]> => {
    const key = PREFIX + threadId;
    if (background) await kv.set(key, { at: Date.now() });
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

export function registerBackground(bb: BbPluginApi) {
  const store = createStore(bb);
  bb.rpc.register(backgroundContract, {
    async "background.list"() {
      return { threadIds: await store.list() };
    },
    async "background.set"({ threadId, background }: SetBackgroundInput) {
      return { threadIds: await store.set(threadId.trim(), background) };
    },
  });
  bb.events.on("thread.archived", ({ thread }) => {
    void store.removeIfPresent(thread.id);
  });
  bb.events.on("thread.deleted", ({ thread }) => {
    void store.removeIfPresent(thread.id);
  });
}
