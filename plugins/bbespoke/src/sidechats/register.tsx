// Side chats: a section in each thread's Info tab that lists the thread's side
// chats, and a tab that shows one of them again.
import type { PluginApp } from "../plugin-app.ts";
import { reopenLastSideChat } from "./open.ts";
import { SideChatsSection } from "./SideChatsSection.tsx";
import { SideChatTab } from "./SideChatTab.tsx";
import { SIDE_CHAT_TAB } from "./tab.ts";

export function registerSideChats(app: PluginApp) {
  if (typeof app.slots.experimental_threadInfoSection !== "function") return;
  if (typeof app.slots.experimental_tab !== "function") return;
  // bb also lists this title in the panel's new-tab page, where `run` handles it.
  app.slots.experimental_tab({
    ...SIDE_CHAT_TAB,
    title: "Reopen side chat",
    icon: "SideChat",
    layout: "flush",
    component: SideChatTab,
    run: reopenLastSideChat,
  });
  // The Key docs group, so that it sits before bb's own sections; after Key docs.
  app.slots.experimental_threadInfoSection({
    id: "side-chats",
    group: "0_key",
    order: 1,
    component: SideChatsSection,
  });
}
