import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { listMessage, rowStatusView } from "./status-model.ts";
import { reconcileWorkingSince, workingStart } from "./working-since.ts";
import { makeThread } from "./test-threads.ts";

describe("rowStatusView", () => {
  it("prefers a status another plugin set on the row", () => {
    const view = rowStatusView({ indicator: "runtime", rowStatus: { label: "Deploying" } });
    assert.equal(view?.label, "Deploying");
    assert.equal(view?.showDuration, false);
  });

  it("otherwise uses bb's indicator", () => {
    assert.equal(rowStatusView({ indicator: "unread-success", rowStatus: null })?.label, "Done");
    assert.equal(rowStatusView({ indicator: "none", rowStatus: null }), null);
  });
});

describe("listMessage", () => {
  it("explains an empty list and stays out of the way of rows", () => {
    assert.equal(listMessage({ status: "loading", isEmpty: true, hasQuery: false }), "Loading threads…");
    assert.equal(listMessage({ status: "ready", isEmpty: true, hasQuery: false }), "No threads yet.");
    assert.equal(listMessage({ status: "ready", isEmpty: true, hasQuery: true }), "No threads match.");
    assert.equal(listMessage({ status: "ready", isEmpty: false, hasQuery: true }), null);
    assert.equal(listMessage({ status: "error", isEmpty: false, hasQuery: false }), "Could not load threads.");
  });
});

describe("reconcileWorkingSince", () => {
  const working = makeThread({ id: "a", indicator: "runtime" });
  const idle = makeThread({ id: "b" });

  it("notes when a thread starts working and keeps that time", () => {
    const first = reconcileWorkingSince(new Map(), [working, idle], 100);
    assert.deepEqual([...first], [["a", 100]]);
    const later = reconcileWorkingSince(first, [working, idle], 500);
    assert.equal(later, first, "unchanged input returns the same map, so React skips a render");
  });

  it("forgets a thread once it stops", () => {
    const first = reconcileWorkingSince(new Map(), [working], 100);
    assert.equal(reconcileWorkingSince(first, [makeThread({ id: "a" })], 200).size, 0);
  });

  it("uses the host's status time when it has one", () => {
    const since = new Map([["a", 100]]);
    assert.equal(workingStart(working, since), 100);
    assert.equal(workingStart({ ...working, experimental_statusChangedAt: 42 }, since), 42);
  });
});
