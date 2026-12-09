import assert from "node:assert/strict";
import test from "node:test";
import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { buildRows, groupRows } from "./list-model.ts";
import { orderKeys, settledKey } from "./order-model.ts";
import { folderSortOf, parseCustomOrder, parseFolderOrder } from "./folder-order.ts";
import { makeThread } from "./test-threads.ts";

const working = { indicator: "runtime" } as const;
const t = (id: string, more: Partial<PluginSidebarThread> = {}) => makeThread({ id, createdAt: 1, ...more });
const projects = [{ id: "proj_a", name: "alpha" }, { id: "proj_b", name: "Beta" }] as never;
const placeOf = (threads: PluginSidebarThread[], held = new Map<string, number>()) => {
  const { keys } = orderKeys(threads, held);
  return (thread: PluginSidebarThread) => keys.get(thread.id) ?? 0;
};
const ids = (rows: { thread: { id: string } }[]) => rows.map((row) => row.thread.id);

test("an idle thread sits by its last finish or call for you, not its last update", () => {
  const read = t("read", { updatedAt: 900, latestAttentionAt: 10, experimental_statusChangedAt: 20 });
  const done = t("done", { updatedAt: 100, latestAttentionAt: 50, experimental_statusChangedAt: 300 });
  assert.equal(settledKey(read), 20);
  assert.deepEqual(ids(buildRows([read, done], projects, "", placeOf([read, done]))), ["done", "read"]);
});

test("a working thread keeps the place it had before it started", () => {
  const before = t("a", { latestAttentionAt: 40, experimental_statusChangedAt: 40 });
  const { held } = orderKeys([before], new Map());
  const started = t("a", { ...working, updatedAt: 999, latestAttentionAt: 40, experimental_statusChangedAt: 500 });
  assert.equal(orderKeys([started], held).keys.get("a"), 40);
  // First seen working (the page just loaded): its last call for you.
  assert.equal(orderKeys([started], new Map()).keys.get("a"), 40);
});

test("a thread that finishes moves up in its folder; plain updates move nothing", () => {
  const a = t("a", { latestAttentionAt: 300, experimental_statusChangedAt: 300 });
  const b = t("b", { ...working, latestAttentionAt: 100, experimental_statusChangedAt: 100 });
  let held = orderKeys([a, b], new Map()).held;
  const busy = { ...b, updatedAt: 5000 };
  assert.deepEqual(ids(buildRows([a, busy], projects, "", placeOf([a, busy], held))), ["a", "b"]);
  held = orderKeys([a, busy], held).held;
  const finished = { ...b, indicator: "unread-success" as const, latestAttentionAt: 6000, experimental_statusChangedAt: 6000 };
  assert.deepEqual(ids(buildRows([a, finished], projects, "", placeOf([a, finished], held))), ["b", "a"]);
});

test("folder order: A to Z, newest thread, or custom", () => {
  const threads = [
    t("a-old", { projectId: "proj_a", createdAt: 900, latestAttentionAt: 900 }),
    t("b-done", { projectId: "proj_b", createdAt: 100, latestAttentionAt: 2000 }),
  ];
  const rows = buildRows(threads, projects, "", placeOf(threads));
  const names = (folderOrder: string, folderCustomOrder = "") =>
    groupRows(rows, folderSortOf({ folderOrder, folderCustomOrder })).map((group) => (group.kind === "folder" ? group.projectName : "pinned"));
  assert.deepEqual(names("az"), ["alpha", "Beta"]);
  assert.deepEqual(names("newest"), ["alpha", "Beta"]);
  assert.deepEqual(names("custom", "proj_b,proj_a"), ["Beta", "alpha"]);
  // A folder the custom order does not have yet goes first.
  assert.deepEqual(names("custom", "proj_a"), ["Beta", "alpha"]);
  // Anything unknown, such as "finished", reads as A to Z.
  assert.equal(parseFolderOrder("finished"), "az");
  assert.deepEqual(parseCustomOrder(" proj_a, ,proj_b "), ["proj_a", "proj_b"]);
});
