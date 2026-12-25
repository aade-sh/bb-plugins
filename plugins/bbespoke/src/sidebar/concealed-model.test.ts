import assert from "node:assert/strict";
import test from "node:test";
import type { PluginSidebarThread } from "@get-bb/plugin-sdk/app";
import { buildRows, groupRows } from "./list-model.ts";
import { rowNeedsYou, splitConcealed, withConcealed } from "./concealed-model.ts";
import { setConcealedProblem } from "./concealed-contract.ts";
import { makeThread } from "./test-threads.ts";

const projects = [
  { id: "proj_a", name: "alpha", isPersonal: false, href: "/p/a", settingsHref: "/p/a/settings" },
  { id: "proj_b", name: "beta", isPersonal: false, href: "/p/b", settingsHref: "/p/b/settings" },
];

const rowsOf = (threads: PluginSidebarThread[], query = "") => buildRows(threads, projects, query);

test("splitConcealed moves chosen threads to Hidden by folder and leaves the rest in order", () => {
  const threads = [
    makeThread({ id: "a1", projectId: "proj_a", updatedAt: 4 }),
    makeThread({ id: "b1", projectId: "proj_b", updatedAt: 3 }),
    makeThread({ id: "a2", projectId: "proj_a", updatedAt: 2 }),
    makeThread({ id: "b2", projectId: "proj_b", updatedAt: 1 }),
  ];
  const split = splitConcealed(rowsOf(threads), new Set(["b1", "a2"]), { order: "az", custom: [] });
  assert.deepEqual(split.shown.map((row) => row.thread.id), ["a1", "b2"]);
  assert.deepEqual(
    split.concealed.map((folder) => [folder.projectName, folder.rows.map((row) => row.thread.id)]),
    [["alpha", ["a2"]], ["beta", ["b1"]]],
  );
  assert.equal(split.concealedCount, 2);
});

test("withConcealed puts a thread back where it was, pinned threads included", () => {
  const threads = [
    makeThread({ id: "pin", projectId: "proj_b", isPinned: true, pinnedAt: 1, pinSortKey: "a" }),
    makeThread({ id: "other", projectId: "proj_a", updatedAt: 5 }),
  ];
  const rows = rowsOf(threads);
  const tucked = withConcealed(new Set(), "pin", true);
  const away = splitConcealed(rows, tucked);
  assert.deepEqual(away.shown.map((row) => row.thread.id), ["other"]);
  assert.deepEqual(away.concealed.map((folder) => [folder.projectName, folder.rows.map((row) => row.thread.id)]), [
    ["beta", ["pin"]],
  ]);

  const returned = splitConcealed(rows, withConcealed(tucked, "pin", false));
  assert.equal(returned.concealedCount, 0);
  assert.deepEqual(groupRows(returned.shown).map((group) => [group.key, group.rows.map((row) => row.thread.id)]), [
    ["pinned", ["pin"]],
    ["folder:proj_a", ["other"]],
  ]);
});

test("sub-sessions move to Hidden and return with their parent", () => {
  const threads = [
    makeThread({ id: "parent", updatedAt: 5 }),
    makeThread({ id: "child", parentThreadId: "parent", createdAt: 1 }),
    makeThread({ id: "grandchild", parentThreadId: "child", createdAt: 2 }),
    makeThread({ id: "other", updatedAt: 4 }),
  ];
  const rows = rowsOf(threads);
  const split = splitConcealed(rows, new Set(["parent"]));
  assert.deepEqual(split.shown.map((row) => row.thread.id), ["other"]);
  assert.equal(split.concealedCount, 1);
  assert.deepEqual(
    split.concealed[0].rows[0].descendants.map((entry) => entry.thread.id),
    ["child", "grandchild"],
  );
});

test("the amber dot counts only concealed rows (or sub-sessions) in attention or error", () => {
  const threads = [
    makeThread({ id: "asks", indicator: "waiting-for-input" }),
    makeThread({ id: "failed", indicator: "unread-error" }),
    makeThread({ id: "send-err", indicator: "queued-failed" }),
    makeThread({ id: "pending", hasPendingInteraction: true }),
    makeThread({ id: "busy", indicator: "runtime" }),
    makeThread({ id: "done", indicator: "unread-success" }),
    makeThread({ id: "queued", indicator: "queued-waiting" }),
    makeThread({ id: "draft", indicator: "draft" }),
    makeThread({ id: "idle" }),
    makeThread({ id: "parent-idle" }),
    makeThread({ id: "child-asks", parentThreadId: "parent-idle", indicator: "waiting-for-input" }),
  ];
  const rows = rowsOf(threads);
  const byId = new Map(rows.map((row) => [row.thread.id, row]));
  for (const id of ["asks", "failed", "send-err", "pending", "parent-idle"]) {
    assert.equal(rowNeedsYou(byId.get(id)!), true, id);
  }
  for (const id of ["busy", "done", "queued", "draft", "idle"]) {
    assert.equal(rowNeedsYou(byId.get(id)!), false, id);
  }
  const split = splitConcealed(rows, new Set(["asks", "failed", "idle", "busy", "parent-idle"]));
  assert.equal(split.needsYouCount, 3);
});

test("search matches still reach Hidden so matching threads can be found", () => {
  const threads = [
    makeThread({ id: "match", displayTitle: "Firefox audio" }),
    makeThread({ id: "miss", displayTitle: "Billing page" }),
  ];
  const split = splitConcealed(rowsOf(threads, "firefox"), new Set(["match", "miss"]));
  assert.equal(split.shown.length, 0);
  assert.equal(split.concealedCount, 1);
  assert.equal(split.concealed[0].rows[0].thread.id, "match");
});

test("setConcealedProblem checks the RPC input shape", () => {
  assert.equal(setConcealedProblem({ threadId: "thr_1", concealed: true }), null);
  assert.equal(setConcealedProblem({ threadId: "thr_1", concealed: false }), null);
  assert.notEqual(setConcealedProblem(null), null);
  assert.notEqual(setConcealedProblem({ threadId: "  ", concealed: true }), null);
  assert.notEqual(setConcealedProblem({ threadId: "thr_1", concealed: "yes" }), null);
});
