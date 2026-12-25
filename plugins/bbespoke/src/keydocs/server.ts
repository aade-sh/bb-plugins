// Server side of per-thread Key docs: one KV entry per thread, RPC calls for
// the Info tab and CLI, realtime notifications on change, cleanup on thread
// deletion (archived threads keep theirs), and agent tools to mark or unmark.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { KEY_DOCS_CHANNEL, keyDocsContract, type KeyDocPathInput, type ThreadDocsInput } from "./contract.ts";
import { addKeyDoc, cleanStoredDocs, normalizeDocPath, removeKeyDoc, type KeyDoc } from "./model.ts";

const PREFIX = "keydocs:";

interface KeyDocStore {
  list(threadId: string): Promise<KeyDoc[]>;
  add(threadId: string, rawPath: unknown): Promise<{ doc: KeyDoc; docs: KeyDoc[] }>;
  remove(threadId: string, rawPath: unknown): Promise<{ removed: boolean; docs: KeyDoc[] }>;
  dropThread(threadId: string): Promise<void>;
}

function requirePath(rawPath: unknown): string {
  const normalized = normalizeDocPath(rawPath);
  if (typeof normalized !== "string") throw new Error(normalized.error);
  return normalized;
}

function createStore(bb: BbPluginApi): KeyDocStore {
  const kv = bb.storage.kv;
  const changed = (threadId: string) => bb.realtime.publish(KEY_DOCS_CHANNEL, { threadId, at: Date.now() });

  const list = async (threadId: string): Promise<KeyDoc[]> => {
    return cleanStoredDocs(await kv.get<unknown>(PREFIX + threadId));
  };

  const save = async (threadId: string, docs: KeyDoc[]): Promise<void> => {
    const key = PREFIX + threadId;
    if (docs.length === 0) await kv.delete(key);
    else await kv.set(key, docs);
    changed(threadId);
  };

  return {
    list,
    async add(threadId, rawPath) {
      const path = requirePath(rawPath);
      const current = await list(threadId);
      const now = Date.now();
      const next = addKeyDoc(current, path, now);
      await save(threadId, next);
      return { doc: { path, addedAt: now }, docs: next };
    },
    async remove(threadId, rawPath) {
      const path = requirePath(rawPath);
      const current = await list(threadId);
      const next = removeKeyDoc(current, path);
      const removed = next.length !== current.length;
      if (removed) await save(threadId, next);
      return { removed, docs: next };
    },
    async dropThread(threadId) {
      const key = PREFIX + threadId;
      if ((await kv.get(key)) === undefined) return;
      await kv.delete(key);
      changed(threadId);
    },
  };
}

async function verifyInThreadStorage(bb: BbPluginApi, threadId: string, path: string): Promise<void> {
  const storageFiles = bb.sdk?.threads?.storageFiles;
  if (typeof storageFiles !== "function") return;
  let result: { files: Array<{ path: string }>; truncated: boolean };
  try {
    result = await storageFiles({ threadId, query: path });
  } catch (error) {
    bb.log.warn(`key docs storage check skipped: ${error instanceof Error ? error.message : String(error)}`);
    return;
  }
  if (!result.truncated && !result.files.some((file) => file.path === path)) {
    throw new Error(`"${path}" was not found in this thread's storage. Pass a path inside thread storage.`);
  }
}

const MARK_INSTRUCTIONS = [
  "When you create a doc in this thread's storage that the user will come back to (a needs-you list, a brief, a design doc, a diagram, a mockup or a proof page), call mark_key_doc with its path inside thread storage.",
  "It shows in the Key docs section of the thread's Info tab so the user can open it again in one click.",
  "Do not mark logs, patches, screenshots or scratch files.",
  "Call unmark_key_doc when a marked doc is replaced or no longer needed.",
].join(" ");

function registerTools(bb: BbPluginApi, store: KeyDocStore) {
  bb.agents.registerTool({
    name: "mark_key_doc",
    description: "Mark a file in this thread's storage as a key doc so it shows in the Info tab's Key docs section.",
    instructions: MARK_INSTRUCTIONS,
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "Path of the file inside this thread's storage, for example \"needs-you.md\" or \"handoff/brief.md\".",
        },
      },
      required: ["path"],
      additionalProperties: false,
    },
    async execute(params: unknown, ctx) {
      const { path } = (params ?? {}) as { path?: unknown };
      const cleanPath = requirePath(path);
      await verifyInThreadStorage(bb, ctx.threadId, cleanPath);
      await store.add(ctx.threadId, cleanPath);
      return `Marked "${cleanPath}" as a key doc.`;
    },
  });

  bb.agents.registerTool({
    name: "unmark_key_doc",
    description: "Remove a file from this thread's Key docs section. The file stays in thread storage.",
    parameters: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description: "Path of the file inside this thread's storage to remove from Key docs.",
        },
      },
      required: ["path"],
      additionalProperties: false,
    },
    async execute(params: unknown, ctx) {
      const { path } = (params ?? {}) as { path?: unknown };
      const cleanPath = requirePath(path);
      const { removed } = await store.remove(ctx.threadId, cleanPath);
      return removed ? `Removed "${cleanPath}" from Key docs.` : `"${cleanPath}" was not marked as a key doc.`;
    },
  });
}

export function registerKeyDocs(bb: BbPluginApi) {
  const store = createStore(bb);

  bb.rpc.register(keyDocsContract, {
    async "keydocs.list"({ threadId }: ThreadDocsInput) {
      return { docs: await store.list(threadId.trim()) };
    },
    async "keydocs.add"({ threadId, path }: KeyDocPathInput) {
      const { docs } = await store.add(threadId.trim(), path);
      return { docs };
    },
    async "keydocs.remove"({ threadId, path }: KeyDocPathInput) {
      const { docs } = await store.remove(threadId.trim(), path);
      return { docs };
    },
  });

  // Archived threads keep their key docs so they stay accessible if reopened
  // or unarchived. Deleted threads lose their storage, so drop their KV key.
  bb.events.on("thread.deleted", ({ thread }) => {
    void store.dropThread(thread.id);
  });

  try {
    registerTools(bb, store);
  } catch (error) {
    bb.log.warn(`key docs tools unavailable: ${error instanceof Error ? error.message : String(error)}`);
  }
}
