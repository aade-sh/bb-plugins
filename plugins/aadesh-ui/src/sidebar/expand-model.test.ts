import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createExpandStore, isExpanded, parseChoices } from "./expand-model.ts";
import type { ListRow } from "./list-model.ts";
import { makeThread } from "./test-threads.ts";

function rowWith(children: Parameters<typeof makeThread>[0][], childMatchesQuery = false): ListRow {
  return {
    thread: makeThread({ id: "parent" }),
    projectName: "cardboard",
    descendants: children.map((child) => ({ thread: makeThread(child), depth: 0 })),
    childMatchesQuery,
  };
}

describe("isExpanded", () => {
  it("stays closed when every child is quiet and there is no choice", () => {
    assert.equal(isExpanded(rowWith([{ id: "a" }]), null, undefined), false);
  });

  it("opens by itself for a working, waiting, or unread child, or a search match", () => {
    assert.equal(isExpanded(rowWith([{ id: "a", indicator: "runtime" }]), null, undefined), true);
    assert.equal(isExpanded(rowWith([{ id: "a", indicator: "waiting-for-input" }]), null, undefined), true);
    assert.equal(isExpanded(rowWith([{ id: "a", isUnread: true }]), null, undefined), true);
    assert.equal(isExpanded(rowWith([{ id: "a" }], true), null, undefined), true);
  });

  it("follows your choice over the automatic rule", () => {
    assert.equal(isExpanded(rowWith([{ id: "a", indicator: "runtime" }]), null, false), false);
    assert.equal(isExpanded(rowWith([{ id: "a" }]), null, true), true);
  });

  it("always shows the open child, even after you closed the row", () => {
    assert.equal(isExpanded(rowWith([{ id: "a" }]), "a", false), true);
  });
});

describe("expand store", () => {
  function memoryStorage(initial: string | null = null) {
    let value = initial;
    return { getItem: () => value, setItem: (_key: string, next: string) => void (value = next), read: () => value };
  }

  it("remembers a flipped choice across a reload", () => {
    const storage = memoryStorage();
    const store = createExpandStore(storage, "key");
    store.toggle("parent", false);
    assert.equal(store.getChoices().get("parent"), true);
    assert.equal(createExpandStore(storage, "key").getChoices().get("parent"), true);
  });

  it("tells listeners about each toggle", () => {
    const store = createExpandStore(null, "key");
    let calls = 0;
    store.subscribe(() => calls++);
    store.toggle("parent", true);
    assert.equal(calls, 1);
    assert.equal(store.getChoices().get("parent"), false);
  });

  it("reads broken or foreign stored data as no choices", () => {
    assert.equal(parseChoices("not json").size, 0);
    assert.equal(parseChoices('{"parent":true}').size, 0);
    assert.deepEqual([...parseChoices('[["a",true],["b","yes"],[1,false]]')], [["a", true]]);
  });
});
