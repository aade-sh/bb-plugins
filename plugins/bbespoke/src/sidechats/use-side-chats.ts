// One thread's side chats, read through the SDK and re-read when bb reports a
// change to one of them. bb's sidebar hook leaves hidden threads out of its
// per-source read, so it cannot list side chats.
import { useEffect, useState } from "react";
import { useSdk } from "@get-bb/plugin-sdk/app";
import { needsRefresh, SIDE_CHAT_PLUGIN_ID, sideChatRows, type SideChatRow } from "./model.ts";

type Sdk = ReturnType<typeof useSdk>;

const NONE: readonly SideChatRow[] = [];
const PAGE_SIZE = 100;

/** A first message does not change, so each chat's history is read once. */
const firstMessages = new Map<string, string>();

const warn = (error: unknown) => console.warn("[bbespoke] could not load side chats", error);

/** A chat that cannot be read stays out of the list until a later read. */
async function readFirstMessage(sdk: Sdk, chatId: string): Promise<void> {
  if (firstMessages.has(chatId)) return;
  try {
    const { items } = await sdk.threads.conversationOutline({ threadId: chatId, role: "user" });
    if (items[0]) firstMessages.set(chatId, items[0].preview);
  } catch (error) {
    warn(error);
  }
}

function listChats(sdk: Sdk, threadId: string) {
  return sdk.threads.list({
    sourceThreadId: threadId,
    originKind: "fork",
    originPluginId: SIDE_CHAT_PLUGIN_ID,
    includeHidden: true,
    archived: false,
    limit: PAGE_SIZE,
  });
}

async function readRows(sdk: Sdk, chats: Awaited<ReturnType<typeof listChats>>): Promise<SideChatRow[]> {
  await Promise.all(chats.map((chat) => readFirstMessage(sdk, chat.id)));
  return sideChatRows(chats, firstMessages);
}

/** One read of a thread's side chats, last used first. */
export async function loadSideChats(sdk: Sdk, threadId: string): Promise<SideChatRow[]> {
  return readRows(sdk, await listChats(sdk, threadId));
}

function mountSideChats(sdk: Sdk, threadId: string, publish: (rows: readonly SideChatRow[]) => void): () => void {
  let generation = 0;
  let known: ReadonlySet<string> = new Set();

  async function refresh() {
    const current = ++generation;
    const chats = await listChats(sdk, threadId);
    if (current !== generation) return;
    known = new Set(chats.map((chat) => chat.id));
    const rows = await readRows(sdk, chats);
    if (current === generation) publish(rows);
  }

  const reload = () => {
    void refresh().catch(warn);
  };
  const stopThreads = sdk.subscribe({
    event: "thread:changed",
    callback: (change) => {
      if (change.changes.includes("history-rewritten")) firstMessages.delete(change.id ?? "");
      if (needsRefresh(change, known, firstMessages)) reload();
    },
  });
  const stopConnection = sdk.subscribe({
    event: "realtime:connection",
    callback: ({ reconnected }) => {
      if (reconnected) reload();
    },
  });
  reload();
  return () => {
    generation += 1;
    stopThreads();
    stopConnection();
  };
}

export function useSideChats(threadId: string): readonly SideChatRow[] {
  const sdk = useSdk();
  const [rows, setRows] = useState(NONE);
  useEffect(() => {
    setRows(NONE);
    return mountSideChats(sdk, threadId, setRows);
  }, [sdk, threadId]);
  return rows;
}
