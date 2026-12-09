---
name: bbespoke-chat
description: The chat part of the BBespoke plugin — CSS restyle of BB's native chat (composer, messages, work rows, background commands) and the rest of bb's chrome in BeautifulUI's design language, using the active theme's colors.
---

# BBespoke chat

It changes how BB's native chat looks, not how it behaves. Every feature below
has a setting (the Chat tab of the plugin's settings page, Settings → Plugins →
BBespoke, or `bb plugin config bbespoke`): `loader` (drive | dots | orbit |
coins | bb), `toolChips` (plain, the default | outline | surface), `corners`
(square, the default: 4px corners everywhere, pills included | soft), and
on/off switches `shimmer`, `workRows`, `streamingCaret`, `bottomAnchor`, `noJumps`, `approvalCard`,
`promptBar`, `userBubbles`, `codeChips`, `selectionPill`, `messageActions`,
`unreadMarker`, `mergedBanners`, `treeLines`,
`sideChatWidth`, `appChrome`, `threadPanel`, `lucideIcons`. Disable or remove it
to revert everything: `bb plugin disable bbespoke` (this also turns off the
sidebar, fonts, keys, preview, and themes in the same plugin).

Radii below are the soft corners; with square corners (the default) every one
of them is 4px.

- Composer (`form[data-promptbox]`): 14px radius, hairline border that firms up on
  focus, soft shadow; 28px filled send/stop button; chip-style icon buttons.
- User messages: filled 12px pills without a border. A message you send grows
  into place from its lower right corner (fade in, 0.96 to full size, 320ms).
- Start at the bottom (`bottomAnchor`): the new-thread page puts its message box
  at the bottom, where it sits in a thread, and a short thread sits just above
  the box; a new message lands there and the older ones move up, as in a long
  thread.
- No jumps (`noJumps`, `thread-glide.ts`): while you are at the end of a thread,
  every change at its end (a message you send, a tool result, a reply, a
  streaming line) glides the thread to its new place over 320ms instead of
  jumping, up or down. bb's Working and Thinking lines are rows of the list, 8px
  under the last row; Thinking under an open group is the group's next row, in
  its tree. They glide with the rows.
- Working only between steps (`workingInGaps`): Working shows only when nothing
  else shows progress. While a row is live or the reply comes in under the
  streaming caret, it goes away and the next row or the reply takes its place;
  it fades back in 500ms after. Thinking always stays.
- Side chat messages and the composer use the main chat's 760px width limit.
- Assistant replies: inline code as hairline chips, code blocks as hairline cards.
- Work rows ("Worked for…", "Explored…", commands, reasoning, answers): compact
  12.5px pills sized to their label with a hover fill; expanded details hang off a
  thin guide line.
- Background commands card: 10px hairline card.
- Loading & thinking: pending labels ("Thinking…", "Running", "Waiting for
  permission") use BeautifulUI's 1.4s shimmer, and their icon becomes a 3×3
  pixel-grid loader (static under reduced motion).
- Streaming text: a caret trails the reply while a run is live and the reply is
  the latest row.
- Tool rows: plain by default (no fill or border), or hairline/filled chips; details open with a
  300ms ease-out.
- Approval card: permission and question banners are raised 10px cards that
  fade up; decisions are 27px pills; question options use hairline radios.
- Prompt bar: 28px controls with 8px radius and press scale. The box stays full
  size while a reply runs. When its text changes the box height (a new line, a
  paste, the box clearing on Send), the text area glides to the new height in
  360ms with a 1px bounce, and the row of buttons under it rides on the box's
  bottom edge; bb's own
  open and close of the box are left as they are.
- Selection actions: the "Add to chat / Reply in side chat" popover is a pill.
- Tree lines: rows inside an expanded work group are indented under its header
  and joined by a trunk with rounded elbows into each row's icon.
- Composer banners: background commands, git, and parent/child thread banners
  share one card with hairline dividers instead of stacking as separate cards.
- Unread marker (`unreadMarker`): BB's "New" divider above the first unread row
  takes no space and draws nothing, so the thread does not move when it appears
  or goes away. The sidebar's unread dot still shows new activity.
- Spatial tooltips (`spatial-tooltip.ts`): in a row of 3+ tooltip buttons (message
  actions, composer icon rows) one shared bubble glides and resizes between
  siblings. BB's Radix tooltips still decide when to open and supply the
  screen-reader text; their bubble is only hidden visually.
- App chrome (`appChrome`): the rest of bb at the chat's scale: menus, dialogs,
  tooltips, toasts, the command palette, file tabs and previews, and the
  Settings and Plugins pages (12px text, 11.5px notes, 4px corners).
- Thread panel (`threadPanel`): the Info tab beside the chat at the chat's
  sizes (12.5px rows, 12px headings, 11.5px details).
- Lucide icons (`lucideIcons`, `lucide-icons.css`): bb's message, composer, and
  footer icons drawn as Lucide icons, like the sidebar and rail.
- Rows that mount while you open or scroll a thread have no entrance motion.
  Press feedback, the box glide, the send motion and the thread glide respect
  `prefers-reduced-motion`.

Design reference: BeautifulUI (https://www.beautifului.dev, MIT). No BeautifulUI
code is bundled; only its visual language is applied, with BB theme colors.
BB's chat markup is not a public API, so a BB update can change what these
selectors match.
