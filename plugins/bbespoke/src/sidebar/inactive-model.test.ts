import assert from "node:assert/strict";
import test from "node:test";
import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { buildRows } from "./list-model.ts";
import { inactiveCutoffMs, isInactiveRow, parseInactiveAfter, splitInactive, type InactiveRules } from "./inactive-model.ts";
import { INACTIVE_AFTER, INACTIVE_TICKS, inactiveAfterLabel } from "./inactive-after.ts";
import { makeThread } from "./test-threads.ts";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 100 * DAY;
const rules = (overrides: Partial<InactiveRules> = {}): InactiveRules => ({
  now: NOW,
  cutoffMs: 5 * DAY,
  activeThreadId: null,
  isMonitoring: () => false,
  ...overrides,
});
const daysAgo = (id: string, days: number, more: Partial<PluginSidebarThread> = {}) =>
  makeThread({ id, updatedAt: NOW - days * DAY, ...more });
const rowsOf = (threads: PluginSidebarThread[]) => buildRows(threads, [{ id: "proj_a", name: "A" } as never, { id: "proj_b", name: "B" } as never], "");

test("a thread unchanged for the cutoff moves; a newer one stays", () => {
  const [fresh, old] = rowsOf([daysAgo("fresh", 4), daysAgo("old", 6)]);
  assert.equal(isInactiveRow(fresh!, rules()), false);
  assert.equal(isInactiveRow(old!, rules()), true);
});

test("old threads that still need to be seen stay in their folder", () => {
  const stays = [
    daysAgo("pinned", 30, { isPinned: true, pinnedAt: 1 }),
    daysAgo("unread", 30, { isUnread: true }),
    daysAgo("asks", 30, { hasPendingInteraction: true }),
    daysAgo("queued", 30, { queuedWork: "waiting" }),
    daysAgo("open", 30),
    daysAgo("watching", 30),
  ];
  const own = rules({ activeThreadId: "open", isMonitoring: (id) => id === "watching" });
  for (const row of rowsOf(stays)) assert.equal(isInactiveRow(row, own), false, row.thread.id);
});

test("a recent or open sub-session keeps an old parent in its folder", () => {
  const threads = [daysAgo("parent", 20), daysAgo("child", 1, { parentThreadId: "parent" })];
  assert.equal(isInactiveRow(rowsOf(threads)[0]!, rules()), false);
  const quiet = [daysAgo("parent", 20), daysAgo("child", 9, { parentThreadId: "parent" })];
  assert.equal(isInactiveRow(rowsOf(quiet)[0]!, rules()), true);
  assert.equal(isInactiveRow(rowsOf(quiet)[0]!, rules({ activeThreadId: "child" })), false);
});

test("never turns the section off", () => {
  assert.equal(isInactiveRow(rowsOf([daysAgo("old", 300)])[0]!, rules({ cutoffMs: null })), false);
});

test("splitInactive keeps the order and groups the old rows by folder", () => {
  const threads = [
    daysAgo("a-new", 1),
    daysAgo("b-old", 6, { projectId: "proj_b" }),
    daysAgo("a-old", 8),
    daysAgo("b-older", 20, { projectId: "proj_b" }),
  ];
  const split = splitInactive(rowsOf(threads), rules());
  assert.deepEqual(split.active.map((row) => row.thread.id), ["a-new"]);
  assert.deepEqual(split.inactive.map((group) => [group.projectName, group.rows.map((row) => row.thread.id)]), [
    ["B", ["b-old", "b-older"]],
    ["A", ["a-old"]],
  ]);
  assert.equal(split.inactiveCount, 3);
});

test("the cutoff setting reads days, and anything unknown takes 5", () => {
  assert.equal(inactiveCutoffMs("3"), 3 * DAY);
  assert.equal(inactiveCutoffMs("never"), null);
  assert.equal(inactiveCutoffMs(undefined), 5 * DAY);
  assert.equal(parseInactiveAfter("9"), "5");
});

test("the steps run from 12 hours to 3 months, then never, each with words", () => {
  assert.equal(inactiveCutoffMs("0.5"), DAY / 2);
  assert.equal(inactiveCutoffMs("90"), 90 * DAY);
  assert.equal(parseInactiveAfter("3"), "3");
  assert.deepEqual(INACTIVE_AFTER.map(inactiveAfterLabel), [
    "12 hours", "1 day", "2 days", "3 days", "4 days", "5 days", "6 days", "1 week",
    "10 days", "2 weeks", "3 weeks", "1 month", "2 months", "3 months", "Never",
  ]);
  assert.ok(Object.keys(INACTIVE_TICKS).every((step) => (INACTIVE_AFTER as readonly string[]).includes(step)));
});
