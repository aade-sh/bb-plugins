import assert from "node:assert/strict";
import test from "node:test";
import {
  BACKGROUND_CHOICE_ID,
  isBackgroundOpen,
  isBackgroundRowExpanded,
  splitBackground,
  withBackground,
} from "./background-model.ts";
import { splitConcealed } from "./concealed-model.ts";
import { createExpandStore } from "./expand-model.ts";
import { splitInactive } from "./inactive-model.ts";
import { buildRows, groupRows } from "./list-model.ts";
import { makeThread } from "./test-threads.ts";

const projects = [
  { id: "proj_a", name: "Alpha", isPersonal: false, href: "/p/a", settingsHref: "/p/a/settings" },
  { id: "proj_b", name: "Beta", isPersonal: false, href: "/p/b", settingsHref: "/p/b/settings" },
];

test("Background uses folder order and preserves row order in each group", () => {
  const rows = buildRows([
    makeThread({ id: "active-new", updatedAt: 9 }),
    makeThread({ id: "beta", projectId: "proj_b", updatedAt: 8 }),
    makeThread({ id: "alpha-new", updatedAt: 7 }),
    makeThread({ id: "active-old", updatedAt: 6 }),
    makeThread({ id: "alpha-old", updatedAt: 5 }),
  ], projects, "");
  const result = splitBackground(rows, new Set(["beta", "alpha-new", "alpha-old", "missing"]), { order: "az", custom: [] });
  assert.deepEqual(result.shown.map((row) => row.thread.id), ["active-new", "active-old"]);
  assert.deepEqual(result.folders.map((folder) => [folder.projectName, folder.rows.map((row) => row.thread.id)]), [
    ["Alpha", ["alpha-new", "alpha-old"]],
    ["Beta", ["beta"]],
  ]);
  assert.equal(result.count, 3);
});

test("Hidden takes precedence and Background keeps old rows out of Inactive", () => {
  const rows = buildRows(["hidden", "background", "inactive"].map((id) => makeThread({ id })), projects, "");
  const ids = new Set(["hidden", "background"]);
  const hidden = splitConcealed(rows, new Set(["hidden"]));
  const background = splitBackground(hidden.shown, ids);
  const inactive = splitInactive(background.shown, {
    now: 100,
    cutoffMs: 50,
    activeThreadId: null,
    isMonitoring: () => false,
  });
  assert.deepEqual(hidden.concealed[0].rows.map((row) => row.thread.id), ["hidden"]);
  assert.deepEqual(background.folders[0].rows.map((row) => row.thread.id), ["background"]);
  assert.deepEqual(inactive.inactive[0].rows.map((row) => row.thread.id), ["inactive"]);
  assert.equal(inactive.active.length, 0);
  assert.equal(splitBackground(splitConcealed(rows, new Set()).shown, ids).count, 2);
});

test("a pinned parent and its descendants move together and keep their pin on return", () => {
  const rows = buildRows([
    makeThread({ id: "parent", isPinned: true, pinnedAt: 1, pinSortKey: "a" }),
    makeThread({ id: "child", parentThreadId: "parent" }),
    makeThread({ id: "grandchild", parentThreadId: "child" }),
  ], projects, "");
  const before = new Set(["child"]);
  const moved = withBackground(before, "parent", true);
  const background = splitBackground(rows, moved);
  assert.deepEqual([...before], ["child"]);
  assert.equal(background.count, 1);
  assert.equal(background.shown.length, 0);
  assert.deepEqual(background.folders[0].rows[0].descendants.map(({ thread }) => thread.id), ["child", "grandchild"]);

  const restored = splitBackground(rows, withBackground(moved, "parent", false));
  assert.equal(restored.count, 0);
  assert.equal(groupRows(restored.shown)[0].kind, "pinned");
  assert.deepEqual(restored.shown, rows);
});

const attentionCases = [
  { indicator: "waiting-for-input" },
  { indicator: "unread-error" },
  { indicator: "queued-failed" },
  { hasPendingInteraction: true },
] as const;

for (const status of attentionCases) {
  test(`attention takes priority over unread results: ${JSON.stringify(status)}`, () => {
    const rows = buildRows([
      makeThread({ id: "parent", indicator: "unread-success", isUnread: true }),
      makeThread({ id: "child", parentThreadId: "parent", ...status }),
    ], projects, "");
    assert.equal(splitBackground(rows, new Set(["parent"])).signal, "attention");
  });
}

test("only a done and unread result in Background shows the quiet unread signal", () => {
  const rows = buildRows([
    makeThread({ id: "parent" }),
    makeThread({ id: "child", parentThreadId: "parent", indicator: "unread-success", isUnread: true }),
    makeThread({ id: "other", indicator: "unread-error" }),
    makeThread({ id: "working", indicator: "background-agent", isUnread: true }),
    makeThread({ id: "read" }),
  ], projects, "");
  assert.equal(splitBackground(rows, new Set(["parent", "working", "read"])).signal, "unread");
  assert.equal(splitBackground(rows, new Set(["working", "read"])).signal, null);
});

test("a search opens Background and shows a matching sub-session even after a manual close", () => {
  const rows = buildRows([
    makeThread({ id: "parent", displayTitle: "Ops: Watcher" }),
    makeThread({ id: "child", parentThreadId: "parent", displayTitle: "Weekly summary" }),
    makeThread({ id: "other", displayTitle: "Build check" }),
  ], projects, "SUMMARY");
  const background = splitBackground(rows, new Set(["parent", "other"]));
  assert.equal(background.count, 1);
  const [parent] = background.folders[0].rows;
  assert.equal(parent.thread.id, "parent");
  assert.equal(parent.childMatchesQuery, true);
  assert.equal(isBackgroundRowExpanded(parent, null, false), true);
  const closed = new Map([[BACKGROUND_CHOICE_ID, false]]);
  assert.equal(isBackgroundOpen(closed, true), true);
  assert.equal(isBackgroundOpen(closed, false), false);
});

test("Background starts closed and remembers the browser's choice", () => {
  let saved: string | null = null;
  const storage = {
    getItem: () => saved,
    setItem: (_key: string, value: string) => { saved = value; },
  };
  const store = createExpandStore(storage, "choices");
  assert.equal(isBackgroundOpen(store.getChoices(), false), false);
  store.toggle(BACKGROUND_CHOICE_ID, false);
  assert.equal(isBackgroundOpen(createExpandStore(storage, "choices").getChoices(), false), true);
});
