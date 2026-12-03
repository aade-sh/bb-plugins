---
name: aadesh-ui-sidebar
description: aadesh UI sidebar — a T3 Code–style replacement for bb's sidebar thread list. Use to explain what a row shows, how the list sorts and filters, or to change its title size.
---

# aadesh UI: sidebar

Two parts, each picked under Settings → Appearance:

- aade-sh Sidebar (Sidebar): replaces bb's sidebar thread list
  (`experimental_threadList`).
- aade-sh Rail (Navigation): the icon rail drawn with Lucide icons (Home,
  Plugins, Skills, Automations, plugin panels, a "…" menu for hidden items and
  bb's Customize), plus one compact header row instead of the full-width New
  thread row: search on the left, a small New thread button on the right
  (`experimental_sidebarNavigation` with `headerComponent`). Every button runs
  bb's own action; unknown plugin panels keep their own icon. Corners are 4px.

bb keeps the footer. Without aade-sh Rail, the search field sits at the top of
the list.

## What a row shows

- Top line (pinned cards only; a folder's heading names the project for the
  rest): two-letter project mark, the
  project name, then only a time: how long a working thread has worked (`<1m`,
  `12m`), otherwise how long ago the thread last changed (`now`, `5m`, `3h`,
  `2d`, `3w`, `4mo`, `1y`). A status another plugin sets shows as its words.
- Title: always the full text color; medium weight while the thread is open,
  unread, working, or waiting for input, normal weight otherwise.
- Bottom line: the machine (its icon when the `machineIcons` setting names it,
  else a laptop and its name), the child-thread count, and the agent icon, which wears the thread's state: a
  glowing arc that turns while working or planning, a dashed ring while queued, and a
  corner badge for needs input (amber), failed (red), done and unread
  (green), or a draft (muted). Hovering the icon names the state
  ("Claude Code · Working · 12m").

Threads are separated by a hairline divider, left out next to the open thread
and under a hovered card.

## Sub-sessions

Child threads show as one-line rows under their parent card, on an indented
guide line: the machine, the title at the card's title size, the time,
and the agent icon (with the same ring or badge) at the right edge;
grandchildren indent further. The
count on the card (`⑂ 5 ▾`) shows or hides them, remembered per browser. With
no saved choice, a card opens while a sub-session is working, waiting for
input, or unread, or when a search matches only a sub-session; the open
sub-session always shows.

## Order and search

Pinned threads first in their manual pin order, under a "Pinned" heading
(pin icon and count). The rest are grouped by project folder, the folder with
the most recently updated thread first and threads by last update inside it:
each folder has a heading (project mark, name at the title size, count) and a
grey bracket that curls into the name and runs down its cards. Cards in a
folder leave out the project line, so their time sits beside the title;
pinned cards keep it. Archived
and hidden threads are left out. A child thread sits under its parent unless the
parent is archived or hidden, then it gets its own card. The search field filters by
title, project, branch, and machine name; Escape clears it.

## Settings

`titleSize` (`13` | `14` | `15` | `16`, default `14`): the title size in
pixels; every other line is 2px smaller. Change it in Settings → Plugins →
aadesh UI ("Sidebar · Title size"), or with `bb plugin config aadesh-ui set titleSize 15`.

`machineIcons` (text, default empty): machines to show as an icon instead of
their name, as `name=icon` pairs split by commas; names match in any case.
Icons: `laptop`, `mac-mini`, `raspberry-pi`. Hovering the icon shows the name;
other machines keep a laptop and their name. Example:
`bb plugin config aadesh-ui set machineIcons "coruscant=laptop, yavin=mac-mini"`.
