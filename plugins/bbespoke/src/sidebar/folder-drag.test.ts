import { test } from "node:test";
import assert from "node:assert/strict";
import { customAfterMove, inDragOrder, moveId, sameOrder, slotAt, stepId } from "./folder-drag.ts";

test("moveId puts a folder at a place among the others", () => {
  assert.deepEqual(moveId(["a", "b", "c"], "c", 0), ["c", "a", "b"]);
  assert.deepEqual(moveId(["a", "b", "c"], "a", 2), ["b", "c", "a"]);
  assert.deepEqual(moveId(["a", "b", "c"], "b", 9), ["a", "c", "b"]);
  assert.deepEqual(moveId(["a", "b", "c"], "b", -3), ["b", "a", "c"]);
});

test("slotAt counts the folders whose middle is above the pointer", () => {
  assert.equal(slotAt([100, 200, 300], 50), 0);
  assert.equal(slotAt([100, 200, 300], 150), 1);
  assert.equal(slotAt([100, 200, 300], 350), 3);
});

test("stepId moves one place, and stops at the ends", () => {
  assert.deepEqual(stepId(["a", "b", "c"], "b", -1), ["b", "a", "c"]);
  assert.deepEqual(stepId(["a", "b", "c"], "c", 1), ["a", "b", "c"]);
  assert.deepEqual(stepId(["a", "b", "c"], "a", -1), ["a", "b", "c"]);
});

test("the saved order keeps the places of folders that are not shown", () => {
  assert.deepEqual(customAfterMove(["c", "a"], ["d"], ["a", "b", "c", "d"]), ["c", "a", "d", "b"]);
  assert.deepEqual(customAfterMove(["b", "a"], [], []), ["b", "a"]);
});

test("inDragOrder keeps Pinned first and follows the drag", () => {
  const groups = [{ kind: "pinned" }, { kind: "folder", folderId: "a" }, { kind: "folder", folderId: "b" }];
  const order = (ids: string[] | null) => inDragOrder(groups, ids).map((group) => group.folderId ?? "pinned");
  assert.deepEqual(order(["b", "a"]), ["pinned", "b", "a"]);
  assert.deepEqual(order(null), ["pinned", "a", "b"]);
  assert.ok(sameOrder(["a"], ["a"]) && !sameOrder(["a"], ["b"]));
});
