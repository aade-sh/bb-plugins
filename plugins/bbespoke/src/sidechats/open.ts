// Brings a side chat up in the side panel, from a row of the Info tab or from
// the panel's new-tab page.
import {
  experimental_showErrorToast as showErrorToast,
  type ExperimentalPluginActionContext,
} from "@get-bb/plugin-sdk/app";
import { findOpenChatTab, SIDE_CHAT_PLUGIN_ID } from "./model.ts";
import { SIDE_CHAT_TAB, SIDE_CHAT_TITLE } from "./tab.ts";
import { loadSideChats } from "./use-side-chats.ts";

type Panel = ExperimentalPluginActionContext["panel"];

/**
 * Select the tab that shows this chat already, else open it in BBespoke's tab.
 * `pluginIds` are the plugins whose open tabs count; bb itself selects
 * BBespoke's tab when it is opened again with the same params.
 */
export function showChat(panel: Panel, sourceThreadId: string, chatId: string, pluginIds: readonly string[]) {
  const key = findOpenChatTab(panel.getTabs().tabs, chatId, pluginIds);
  if (key !== null) {
    panel.selectTab(key);
    return;
  }
  panel.openTab({ tab: SIDE_CHAT_TAB, title: SIDE_CHAT_TITLE, params: { threadId: chatId, sourceThreadId } });
}

/** The new-tab page's line: the last used side chat, or a note when there is none. */
export async function reopenLastSideChat({ sdk, panel, threadId }: ExperimentalPluginActionContext & { threadId: string }) {
  try {
    const [last] = await loadSideChats(sdk, threadId);
    if (last === undefined) panel.openTab({ tab: SIDE_CHAT_TAB, title: SIDE_CHAT_TITLE });
    else showChat(panel, threadId, last.id, [SIDE_CHAT_PLUGIN_ID]);
  } catch (error) {
    showErrorToast({ error, fallbackMessage: "Failed to reopen the side chat" });
  }
}
