// Pure rules for the Side chats section: which chats show, in what order, under
// what name, where an open one is, and which thread changes matter. No React or
// SDK runtime here, so node --test loads it.

/** bb's built-in plugin that makes side chats and owns its own tab for them. */
export const SIDE_CHAT_PLUGIN_ID = "side-chat";

/** How bb's side-chat plugin seeds the message a chat replies to. */
const REPLY_PREFIX = "Replying to this earlier message in the conversation:\n\n";

const LIST_CHANGES: ReadonlySet<string> = new Set(["thread-created", "thread-deleted", "archived-changed"]);
const CHAT_CHANGES: ReadonlySet<string> = new Set(["status-changed", "title-changed", "history-rewritten"]);

export interface ChatRecord {
  id: string;
  title: string | null;
  titleFallback: string | null;
  createdAt: number;
  statusChangedAt: number;
}

export interface SideChatRow {
  id: string;
  name: string;
  lastUsedAt: number;
}

export interface TabParams {
  threadId: string;
  sourceThreadId: string;
}

interface OpenTab {
  key: string;
  detail: { kind: string; pluginId?: string; params?: unknown };
}

interface ThreadChange {
  id?: string;
  changes: readonly string[];
}

interface InputPart {
  type: string;
  text?: string;
  visibility?: string;
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** The title, else the first message. A message of attachments only has no text. */
export function rowName(chat: ChatRecord, firstMessage: string): string {
  return (
    oneLine(chat.title ?? "") || oneLine(firstMessage) || oneLine(chat.titleFallback ?? "") || "Attachment"
  );
}

/**
 * Rows for the chats the user wrote in, last used first. `firstMessages` has an
 * entry only for such a chat. A turn's start and end both count as use; reading
 * or renaming a chat does not.
 */
export function sideChatRows(chats: readonly ChatRecord[], firstMessages: ReadonlyMap<string, string>): SideChatRow[] {
  const rows = chats.flatMap((chat) => {
    const first = firstMessages.get(chat.id);
    if (first === undefined) return [];
    return [{ id: chat.id, name: rowName(chat, first), lastUsedAt: chat.statusChangedAt || chat.createdAt }];
  });
  return rows.sort((a, b) => b.lastUsedAt - a.lastUsedAt || a.id.localeCompare(b.id));
}

/** The params of a side-chat tab, bb's or BBespoke's; null when they are not one. */
export function tabParams(value: unknown): TabParams | null {
  if (typeof value !== "object" || value === null) return null;
  const { threadId, sourceThreadId } = value as Record<string, unknown>;
  if (typeof threadId !== "string" || typeof sourceThreadId !== "string") return null;
  return threadId && sourceThreadId ? { threadId, sourceThreadId } : null;
}

/** The key of the tab that already shows this chat, from any of the given plugins. */
export function findOpenChatTab(tabs: readonly OpenTab[], chatId: string, pluginIds: readonly string[]): string | null {
  const open = tabs.find(
    ({ detail }) =>
      detail.kind === "plugin" &&
      pluginIds.includes(detail.pluginId ?? "") &&
      tabParams(detail.params)?.threadId === chatId,
  );
  return open?.key ?? null;
}

/**
 * Whether a thread change can change the list. A chat with no known first
 * message also re-reads on new events, so that its first send shows it.
 */
export function needsRefresh(
  change: ThreadChange,
  knownIds: ReadonlySet<string>,
  firstMessages: ReadonlyMap<string, string>,
): boolean {
  if (change.changes.some((kind) => LIST_CHANGES.has(kind))) return true;
  const id = change.id ?? "";
  if (!knownIds.has(id)) return false;
  if (change.changes.some((kind) => CHAT_CHANGES.has(kind))) return true;
  return change.changes.includes("events-appended") && !firstMessages.has(id);
}

/** The quoted message a chat started from, or "" for a chat that quotes none. */
export function replyQuote(input: readonly InputPart[]): string {
  const seed = input.find((part) => part.visibility === "agent-only" && part.text?.startsWith(REPLY_PREFIX));
  return seed?.text?.slice(REPLY_PREFIX.length).trim() ?? "";
}
