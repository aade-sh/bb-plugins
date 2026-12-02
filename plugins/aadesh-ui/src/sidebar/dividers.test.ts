import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { dividersAbove, type RowLayout } from "./list-model.ts";

const row = (threadId: string, lastChildId: string | null = null): RowLayout => ({
  threadId,
  showsChildren: lastChildId !== null,
  lastChildId,
});

describe("dividersAbove", () => {
  it("puts a line above every row but the first", () => {
    assert.deepEqual(dividersAbove([row("a"), row("b"), row("c")], null), [false, true, true]);
  });

  it("leaves out the lines that would touch the open thread", () => {
    assert.deepEqual(dividersAbove([row("a"), row("b"), row("c")], "b"), [false, false, false]);
  });

  it("keeps the line under an open thread whose sub-sessions show below it", () => {
    assert.deepEqual(dividersAbove([row("a", "a-child"), row("b")], "a"), [false, true]);
  });

  it("drops the line under an open sub-session at the bottom of a list", () => {
    assert.deepEqual(dividersAbove([row("a", "a-child"), row("b")], "a-child"), [false, false]);
  });
});
