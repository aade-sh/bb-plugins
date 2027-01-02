---
name: bbespoke-sidebar
description: BBespoke sidebar — a T3 Code–style replacement for bb's sidebar thread list. Use to explain what a row shows, how the list sorts and filters, or to change its title size.
---

# BBespoke: sidebar

Two parts, each picked under Settings → Appearance:

- BBespoke (Sidebar): replaces bb's sidebar thread list
  (`experimental_threadList`).
- BBespoke rail (Navigation): the icon rail drawn with Lucide icons (Home,
  Plugins, Skills, Automations, plugin panels, a "…" menu for hidden items and
  bb's Customize, and a brush button above bb's Settings that opens this
  plugin's settings page), plus one compact header row instead of the
  full-width New thread row: search on the left, a small New thread button on
  the right (`experimental_sidebarNavigation` with `headerComponent`). Every
  button runs bb's own action; unknown plugin panels keep their own icon.
  Corners are 4px.

bb keeps the footer. Without the BBespoke rail, the search field sits at the
top of the list.

## What a row shows

- Pinned cards show the project mark and name on their top line.
- Each card shows the time beside the title. It shows how long a working thread
  has worked (`<1m`, `12m`) or how long ago the thread last changed (`now`, `5m`,
  `3h`, `2d`, `3w`, `4mo`, `1y`). A status from another plugin appears here as text.
  The title uses the full text color. It uses medium weight while the thread is
  open, unread, working, or waiting for input. It uses normal weight otherwise.
- Bottom line: the machine (its icon when the `machineIcons` setting names it,
  else a laptop and its name), the child-thread count, and the agent icon, which wears the thread's state: a
  glowing arc that turns while working or planning, a dashed ring while queued, and a
  corner badge for needs input (amber), failed (red), done and unread
  (green), or a draft (muted). Hovering the icon names the state
  ("Claude Code · Working · 12m").
- Monitoring: a pulse line in the accent colour after the machine, while the
  thread carries a monitoring mark. Hovering it shows when the checks stop and
  what they watch ("Monitoring until Wed 13:09 · Hourly memory check").

Threads are separated by a hairline divider, left out next to the open thread
and above a hovered card.

## Sub-sessions

Child threads show as one-line rows under their parent card, on an indented
guide line: the machine, the title at the card's title size, the time,
and the agent icon (with the same ring or badge) at the right edge;
grandchildren indent further. The
count on the card has a curved arrow. Select the count to show or hide the
sub-sessions. The list opens and closes over 200 ms.
The reduced-motion setting makes the change immediate. The browser remembers
the open or closed choice. With no saved choice, a card opens while a sub-session
is working, waiting for input, or unread, or when a search matches only a
sub-session. The open sub-session always shows.

## Monitoring marks

bb cannot see checks that an agent leaves to continue after its turn (timers, loops,
cron jobs, scheduled prompts), so the agent marks its thread. Agent sessions
get two tools: `mark_monitoring` (`until`: when the last check runs, as an ISO
8601 time or a span such as `90m`, `24h`, `2d`, at most 30 days; `note`: what
it watches) and `clear_monitoring`. A mark ends by itself at `until`.

Sessions started before the tools existed, or anything outside a session, use
the CLI with a JSON input file:

```sh
echo '{"threadId": "'"$BB_THREAD_ID"'", "until": "24h", "note": "Hourly memory check"}' > /tmp/mark.json
bb plugin rpc call bbespoke monitor.set --input-file /tmp/mark.json
# monitor.clear takes {"threadId": "…"}; monitor.list shows every active mark.
```

## Order and search

Pinned threads first in their manual pin order, under a "Pinned" heading
(pin icon; its count shows on hover). The rest are grouped by project folder.
Folders follow the `folderOrder` setting: `az` (default; by name, so folders
never move on their own), `newest` (the folder where a thread was last started
first), or `custom` (the order you dragged them into). To drag a folder, point
at its heading. A grip shows at the right end. While you drag, the
folder folds to its heading and the others slide out of the way. A drop saves
the order in `folderCustomOrder` (project IDs split by commas) and sets
`folderOrder` to `custom`; ArrowUp and ArrowDown on a focused grip move a folder
one place. In `custom`, a project that is not in the order yet goes to the top.
The grip is off while a search is on. Inside a folder, a thread's place is
its last finish or call for you, not its last update: agent updates, reads, and
renames do not move it, and a working thread keeps its place until it is done.
Each folder heading shows the project mark, its name, and a thin line to the right.
The count shows when you point at the heading. Cards in a folder leave out
the project line. Archived and hidden threads are left out.
A child thread sits under its parent unless the
parent is archived or hidden, then it gets its own card. The search field filters by
title, project, branch, and machine name; Escape clears it.

Threads that sat unchanged for the `inactiveAfter` setting (in days: `0.5`
for 12 hours, `1` to `7`, `10`, `14`, `21`, `30`, `60`, or `90`, or `never`;
`5` by default; a slider on the settings page), counting their sub-sessions, move to an
"Inactive" section below Background. Pinned, open, working, waiting,
unread, queued, and monitoring threads stay in their folder. The section is
closed by default; its heading (history icon, count on hover, chevron) opens
it, and the choice is remembered in this browser. Open, each folder is a small
label over one-line rows (machine, title, time, agent), newest first; a row
with sub-sessions has a count with a chevron (`↳ 2 ▾`). Select the count to show
the sub-sessions. A search opens the section.

Right-click a thread card or Inactive row and choose **Move to Background**
to move it with its sub-sessions to **Background**, above Inactive. The section
shows one list of compact rows across projects. Select a row's count to show
its sub-sessions indented below it. It stays in Background until you choose
**Remove from Background**. The heading shows
an amber dot if a thread or sub-session needs attention or has an error.
Otherwise, a quiet green dot shows when one has an unread result. The section
opens during a search. It starts closed, and the browser remembers your choice.

Agents can set membership with the `background.set` RPC using
`{"threadId":"thr_…","background":true}` or remove it with `false`.
`background.list` takes no input. Both return `{"threadIds":[…]}` from the
server.

Choose **Hide** on a thread card, Inactive row, or Background row to move it
with its sub-sessions to **Hidden**, below Inactive. Choose **Show** in Hidden
to return it to its usual place, including Background if it was there before.
The server stores Hidden membership. Hidden is closed by default and opens
during a search. An amber dot marks the heading when a thread or sub-session
needs attention or has an error.

## Settings

Both are on the Sidebar tab of the plugin's settings page (Settings →
Plugins → BBespoke), with three of your cards as a sample.

`titleSize` (`13` | `14` | `15` | `16`, default `14`): the title size in
pixels; every other line is 2px smaller. Or use
`bb plugin config bbespoke set titleSize 15`.

`machineIcons` (text, default empty): machines to show as an icon instead of
their name, as `name=icon` pairs split by commas; names match in any case.
Icons: `laptop`, `mac-mini`, `raspberry-pi`. Hovering the icon shows the name;
other machines keep a laptop and their name. The Sidebar tab lists every
machine your threads run on, each with an icon picker. Example:
`bb plugin config bbespoke set machineIcons "macbook=laptop, studio=mac-mini"`.
