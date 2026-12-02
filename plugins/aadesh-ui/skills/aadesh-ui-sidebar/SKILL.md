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

- Top line: two-letter project mark, a pin icon for pinned threads, the
  project name, then a status word (Working, Planning, Needs input, Done,
  Failed, Queued, Send failed, Draft) or the thread's age (`now`, `5m`, `3h`,
  `2d`, `3w`, `4mo`, `1y`). Working and Planning add how long ("Working 11m").
- Title: always the full text color; medium weight while the thread is open,
  unread, working, or waiting for input, normal weight otherwise.
- Bottom line: machine name, bb's row metadata (pull request badge), the
  child-thread count, and the agent icon.

Threads are separated by a hairline divider, left out next to the open thread
and under a hovered card.

## Sub-sessions

Child threads show as one-line rows under their parent card (indented, small
text: agent icon, title, status or age; grandchildren indent further). The
count on the card (`⑂ 5 ▾`) shows or hides them, remembered per browser. With
no saved choice, a card opens while a sub-session is working, waiting for
input, or unread, or when a search matches only a sub-session; the open
sub-session always shows.

## Order and search

Pinned threads first in their manual pin order, then by last update. Archived
and hidden threads are left out. A child thread sits under its parent unless the
parent is archived or hidden, then it gets its own card. The search field filters by
title, project, branch, and machine name; Escape clears it.

## Setting

`titleSize` (`13` | `14` | `15` | `16`, default `14`): the title size in
pixels; every other line is 2px smaller. Change it in Settings → Plugins →
aadesh UI ("Sidebar · Title size"), or with `bb plugin config aadesh-ui set titleSize 15`.
