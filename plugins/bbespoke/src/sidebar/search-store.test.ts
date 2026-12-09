import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createSearchStore } from "./search-store.ts";

describe("search store", () => {
  it("shares the query and tells listeners only about real changes", () => {
    const store = createSearchStore();
    let calls = 0;
    const unsubscribe = store.subscribe(() => calls++);
    store.setQuery("radar");
    store.setQuery("radar");
    assert.equal(store.getQuery(), "radar");
    assert.equal(calls, 1);
    unsubscribe();
    store.setQuery("");
    assert.equal(calls, 1);
  });

  it("counts mounted top bars so the list knows to hide its own field", () => {
    const store = createSearchStore();
    const removeFirst = store.addBar();
    const removeSecond = store.addBar();
    assert.equal(store.getBarCount(), 2);
    removeFirst();
    removeSecond();
    assert.equal(store.getBarCount(), 0);
  });
});
