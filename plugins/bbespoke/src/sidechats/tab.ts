// How BBespoke's side-chat tab is addressed: at registration and on each open.
export const SIDE_CHAT_TAB = {
  id: "side-chat",
  context: { kind: "thread" },
  availability: "action",
} as const;

/** The tab strip's label, the same as bb's own side-chat tab. */
export const SIDE_CHAT_TITLE = "Side chat";
