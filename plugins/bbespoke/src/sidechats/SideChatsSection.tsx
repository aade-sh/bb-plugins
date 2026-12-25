// The Info tab's "Side chats" section, drawn with bb's own section, list and row.
import {
  experimental_InfoList as InfoList,
  experimental_InfoListRow as InfoListRow,
  experimental_InfoSection as InfoSection,
  experimental_useAppPanel as useAppPanel,
  experimental_usePluginId as usePluginId,
  type ExperimentalThreadInfoProps,
} from "@get-bb/plugin-sdk/app";
import { useNow } from "../sidebar/hooks.ts";
import { LucideIcon } from "../sidebar/LucideIcon.tsx";
import { shortSpan } from "../sidebar/status-model.ts";
import { SIDE_CHAT_PLUGIN_ID, type SideChatRow } from "./model.ts";
import { showChat } from "./open.ts";
import { useSideChats } from "./use-side-chats.ts";

const ROW_LIMIT = 5;
const AGE_REFRESH_MS = 60_000;

export function SideChatsSection({ threadId }: ExperimentalThreadInfoProps) {
  const chats = useSideChats(threadId);
  const panel = useAppPanel();
  const pluginId = usePluginId();
  const now = useNow(AGE_REFRESH_MS);

  if (chats.length === 0) return null;

  const renderRow = (chat: SideChatRow) => (
    <InfoListRow
      leading={<LucideIcon name="message-square" className="size-3" strokeWidth={2} />}
      name={chat.name}
      title={chat.name}
      onSelect={() => showChat(panel, threadId, chat.id, [SIDE_CHAT_PLUGIN_ID, pluginId])}
      trailing={<span className="shrink-0 text-2xs text-subtle-foreground tabular-nums">{shortSpan(chat.lastUsedAt, now)}</span>}
    />
  );

  return (
    <InfoSection label="Side chats" count={chats.length}>
      <InfoList items={chats} getKey={(chat) => chat.id} limit={ROW_LIMIT} renderItem={renderRow} />
    </InfoSection>
  );
}
