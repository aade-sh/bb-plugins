import assert from "node:assert/strict";
import test from "node:test";
import { isChangeForThread, listKeyDocsProblem, mutateKeyDocProblem } from "./contract.ts";
import {
  addKeyDoc,
  cleanStoredDocs,
  docIconKind,
  normalizeDocPath,
  removeKeyDoc,
  splitDocPath,
  visibleKeyDocs,
  type KeyDoc,
} from "./model.ts";

test("normalizeDocPath accepts clean storage paths and rejects escapes or folders", () => {
  assert.equal(normalizeDocPath("needs-you.md"), "needs-you.md");
  assert.equal(normalizeDocPath("./handoff/brief.md"), "handoff/brief.md");
  assert.equal(normalizeDocPath("handoff\\sub//proto.html"), "handoff/sub/proto.html");

  for (const bad of ["", "   ", "/abs/file.md", "~/file.md", "C:\\file.md", "../outside.md", "a/../b.md", "handoff/", "a/\0b", 42]) {
    const result = normalizeDocPath(bad);
    assert.equal(typeof result, "object", `expected rejection for ${String(bad)}`);
  }
});

test("addKeyDoc orders newest first and moves re-marked docs to the top without duplicates", () => {
  let docs: KeyDoc[] = [];
  docs = addKeyDoc(docs, "handoff/slow-motion-brief.md", 100);
  docs = addKeyDoc(docs, "handoff/hide-threads-brief.md", 200);
  docs = addKeyDoc(docs, "handoff/hide-threads-proto.html", 300);
  docs = addKeyDoc(docs, "needs-you.md", 400);
  assert.deepEqual(
    docs.map((doc) => doc.path),
    ["needs-you.md", "handoff/hide-threads-proto.html", "handoff/hide-threads-brief.md", "handoff/slow-motion-brief.md"],
  );

  docs = addKeyDoc(docs, "handoff/slow-motion-brief.md", 500);
  assert.deepEqual(
    docs.map((doc) => doc.path),
    ["handoff/slow-motion-brief.md", "needs-you.md", "handoff/hide-threads-proto.html", "handoff/hide-threads-brief.md"],
  );
});

test("removeKeyDoc removes only the named doc and keeps the rest in order", () => {
  const docs: KeyDoc[] = [
    { path: "needs-you.md", addedAt: 400 },
    { path: "handoff/proto.html", addedAt: 300 },
    { path: "handoff/brief.md", addedAt: 200 },
  ];
  assert.deepEqual(
    removeKeyDoc(docs, "handoff/proto.html").map((doc) => doc.path),
    ["needs-you.md", "handoff/brief.md"],
  );
  assert.equal(removeKeyDoc(docs, "missing.md").length, 3);
});

test("visibleKeyDocs drops files gone from storage and keeps order when storage is not loaded", () => {
  const docs: KeyDoc[] = [
    { path: "handoff/brief.md", addedAt: 200 },
    { path: "needs-you.md", addedAt: 400 },
    { path: "handoff/gone.md", addedAt: 300 },
  ];

  assert.deepEqual(
    visibleKeyDocs(docs, null).map((doc) => doc.path),
    ["needs-you.md", "handoff/gone.md", "handoff/brief.md"],
  );

  const storageFiles = [{ path: "needs-you.md" }, { path: "handoff/brief.md" }, { path: "other.log" }];
  assert.deepEqual(
    visibleKeyDocs(docs, storageFiles).map((doc) => doc.path),
    ["needs-you.md", "handoff/brief.md"],
  );

  assert.deepEqual(visibleKeyDocs(docs, []), []);
});

test("splitDocPath and docIconKind match root and nested docs", () => {
  assert.deepEqual(splitDocPath("needs-you.md"), { name: "needs-you.md", folder: undefined });
  assert.deepEqual(splitDocPath("handoff/hide-threads-proto.html"), { name: "hide-threads-proto.html", folder: "handoff" });
  assert.deepEqual(splitDocPath("a/b/spec.md"), { name: "spec.md", folder: "a/b" });

  assert.equal(docIconKind("needs-you.md"), "file-text");
  assert.equal(docIconKind("notes.TXT"), "file-text");
  assert.equal(docIconKind("hide-threads-proto.html"), "file");
  assert.equal(docIconKind("README"), "file");
});

test("cleanStoredDocs ignores corrupt entries and deduplicates by newest timestamp", () => {
  const raw = [
    null,
    { path: "../bad.md", addedAt: 10 },
    { path: "needs-you.md", addedAt: 100 },
    { path: "./needs-you.md", addedAt: 250 },
    { path: "handoff/a.md", addedAt: "nope" },
    { path: "handoff/b.md", addedAt: 200 },
  ];
  assert.deepEqual(cleanStoredDocs(raw), [
    { path: "needs-you.md", addedAt: 250 },
    { path: "handoff/b.md", addedAt: 200 },
  ]);
  assert.deepEqual(cleanStoredDocs("bad"), []);
});

test("RPC contract validators and realtime thread match check inputs", () => {
  assert.equal(listKeyDocsProblem({ threadId: "thr_1" }), null);
  assert.notEqual(listKeyDocsProblem({ threadId: "" }), null);
  assert.notEqual(listKeyDocsProblem(null), null);

  assert.equal(mutateKeyDocProblem({ threadId: "thr_1", path: "handoff/brief.md" }), null);
  assert.notEqual(mutateKeyDocProblem({ threadId: "thr_1", path: "/etc/passwd" }), null);
  assert.notEqual(mutateKeyDocProblem({ threadId: " ", path: "brief.md" }), null);

  assert.equal(isChangeForThread({ threadId: "thr_1" }, "thr_1"), true);
  assert.equal(isChangeForThread({ threadId: "thr_2" }, "thr_1"), false);
  assert.equal(isChangeForThread({}, "thr_1"), true);
});
