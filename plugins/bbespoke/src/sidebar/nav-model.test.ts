import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { targetOf, withShortcut } from "./nav-model.ts";

describe("nav model", () => {
  it("opens in a split on Cmd- or Ctrl-click", () => {
    assert.equal(targetOf({ metaKey: true, ctrlKey: false }), "split");
    assert.equal(targetOf({ metaKey: false, ctrlKey: true }), "split");
    assert.equal(targetOf({ metaKey: false, ctrlKey: false }), "current");
  });

  it("adds the shortcut to the tooltip when there is one", () => {
    assert.equal(withShortcut("New thread", { label: "⌘N" }), "New thread (⌘N)");
    assert.equal(withShortcut("New thread", undefined), "New thread");
  });
});
