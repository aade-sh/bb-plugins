import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildRows, groupRows, type ListRow } from "./list-model.ts";
import { makeThread } from "./test-threads.ts";

const projects = [
  { id: "proj_a", name: "campfire", isPersonal: false, href: "/p/a", settingsHref: "/p/a/settings" },
];

const ids = (rows: ReturnType<typeof buildRows>) => rows.map((row) => row.thread.id);

describe("buildRows", () => {
  it("puts pinned threads first in pin order, then the most recently updated", () => {
    const threads = [
      makeThread({ id: "old", updatedAt: 1 }),
      makeThread({ id: "pin-b", isPinned: true, pinSortKey: "b", updatedAt: 9 }),
      makeThread({ id: "new", updatedAt: 5 }),
      makeThread({ id: "pin-a", isPinned: true, pinSortKey: "a", updatedAt: 2 }),
    ];
    assert.deepEqual(ids(buildRows(threads, projects, "")), ["pin-a", "pin-b", "new", "old"]);
  });

  it("leaves out archived and hidden threads", () => {
    const threads = [
      makeThread({ id: "kept" }),
      makeThread({ id: "archived", isArchived: true }),
      makeThread({ id: "hidden", isHidden: true }),
    ];
    assert.deepEqual(ids(buildRows(threads, projects, "")), ["kept"]);
  });

  it("folds a child into its visible parent", () => {
    const threads = [makeThread({ id: "parent" }), makeThread({ id: "child", parentThreadId: "parent" })];
    const rows = buildRows(threads, projects, "");
    assert.deepEqual(ids(rows), ["parent"]);
    assert.deepEqual(rows[0].descendants.map((entry) => entry.thread.id), ["child"]);
  });

  it("keeps a row for a child whose parent is archived", () => {
    const threads = [
      makeThread({ id: "parent", isArchived: true }),
      makeThread({ id: "child", parentThreadId: "parent" }),
    ];
    assert.deepEqual(ids(buildRows(threads, projects, "")), ["child"]);
  });

  it("lists sub-sessions in tree order, oldest child first, with their depth", () => {
    const threads = [
      makeThread({ id: "parent" }),
      makeThread({ id: "late", parentThreadId: "parent", createdAt: 5 }),
      makeThread({ id: "early", parentThreadId: "parent", createdAt: 1 }),
      makeThread({ id: "grandchild", parentThreadId: "early", createdAt: 9 }),
    ];
    const [row] = buildRows(threads, projects, "");
    assert.deepEqual(
      row.descendants.map((entry) => [entry.thread.id, entry.depth]),
      [["early", 0], ["grandchild", 1], ["late", 0]],
    );
  });

  it("keeps a parent whose child matches the search, and marks it to open", () => {
    const threads = [
      makeThread({ id: "parent", displayTitle: "Product cost" }),
      makeThread({ id: "child", parentThreadId: "parent", displayTitle: "ClickHouse on dev" }),
    ];
    const rows = buildRows(threads, projects, "clickhouse");
    assert.deepEqual(ids(rows), ["parent"]);
    assert.equal(rows[0].childMatchesQuery, true);
    assert.equal(buildRows(threads, projects, "campfire")[0].childMatchesQuery, false);
  });

  it("searches title, project, branch, and machine, ignoring case and spaces", () => {
    const threads = [
      makeThread({ id: "by-title", displayTitle: "Pricing card" }),
      makeThread({ id: "by-branch", environment: branch("ci/windows") }),
      makeThread({ id: "by-host", host: { id: "h1", name: "Studio", experimental_icon: "laptop" } }),
      makeThread({ id: "other", projectId: "proj_b" }),
    ];
    assert.deepEqual(ids(buildRows(threads, projects, " PRICING ")), ["by-title"]);
    assert.deepEqual(ids(buildRows(threads, projects, "windows")), ["by-branch"]);
    assert.deepEqual(ids(buildRows(threads, projects, "studio")), ["by-host"]);
    assert.equal(buildRows(threads, projects, "campfire").length, 3);
  });
});

function branch(branchName: string) {
  return {
    id: "env_1",
    name: null,
    branchName,
    path: null,
    isWorktree: true,
    providerId: null,
    workspaceDisplayKind: null,
  };
}

describe("groupRows", () => {
  const row = (id: string, projectId: string, isPinned = false): ListRow => ({
    thread: makeThread({ id, projectId, isPinned }),
    projectName: projectId.toUpperCase(),
    descendants: [],
    childMatchesQuery: false,
  });
  const shape = (rows: readonly ListRow[]) => groupRows(rows).map((group) => [group.key, group.rows.map((r) => r.thread.id)]);

  it("puts the pinned group first, then one folder per project in order of first appearance", () => {
    const rows = [row("p1", "b", true), row("a1", "a"), row("b1", "b"), row("a2", "a"), row("c1", "c")];
    assert.deepEqual(shape(rows), [
      ["pinned", ["p1"]],
      ["folder:a", ["a1", "a2"]],
      ["folder:b", ["b1"]],
      ["folder:c", ["c1"]],
    ]);
  });

  it("leaves out the pinned group when nothing is pinned", () => {
    assert.deepEqual(shape([row("a1", "a"), row("b1", "b")]), [
      ["folder:a", ["a1"]],
      ["folder:b", ["b1"]],
    ]);
    assert.deepEqual(groupRows([]), []);
  });

  it("names each folder after its project", () => {
    const [folder] = groupRows([row("a1", "a")]);
    assert.equal(folder.kind === "folder" ? folder.projectName : null, "A");
  });
});
