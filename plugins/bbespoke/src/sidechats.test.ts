import assert from "node:assert/strict";
import test from "node:test";
import {
  findOpenChatTab,
  needsRefresh,
  replyQuote,
  rowName,
  sideChatRows,
  tabParams,
  type ChatRecord,
} from "./sidechats/model.ts";

const chat = (id: string, values: Partial<ChatRecord> = {}): ChatRecord => ({
  id,
  title: null,
  titleFallback: null,
  createdAt: 100,
  statusChangedAt: 100,
  ...values,
});

test("rows leave out empty chats and put the last used first", () => {
  const chats = [
    chat("old", { statusChangedAt: 200 }),
    chat("empty", { statusChangedAt: 900 }),
    chat("new", { statusChangedAt: 800 }),
    chat("never-ran", { createdAt: 500, statusChangedAt: 0 }),
  ];
  const firstMessages = new Map([
    ["old", "first"],
    ["new", "second"],
    ["never-ran", "third"],
  ]);
  assert.deepEqual(
    sideChatRows(chats, firstMessages).map((row) => row.id),
    ["new", "never-ran", "old"],
  );
});

test("a row is named by its title, else its first message on one line", () => {
  assert.equal(rowName(chat("a", { title: "Release notes" }), "hello"), "Release notes");
  assert.equal(rowName(chat("a"), "two\nshort   lines "), "two short lines");
  assert.equal(rowName(chat("a", { titleFallback: "A picture" }), ""), "A picture");
  assert.equal(rowName(chat("a"), ""), "Attachment");
});

test("an open chat is found in bb's tab or ours, and in no other tab", () => {
  const params = { threadId: "thr_chat", sourceThreadId: "thr_main" };
  const tabs = [
    { key: "info", detail: { kind: "info" } },
    { key: "other", detail: { kind: "plugin", pluginId: "other", params } },
    { key: "theirs", detail: { kind: "plugin", pluginId: "side-chat", params } },
    { key: "ours", detail: { kind: "plugin", pluginId: "bbespoke", params: { ...params, threadId: "thr_two" } } },
  ];
  const plugins = ["side-chat", "bbespoke"];
  assert.equal(findOpenChatTab(tabs, "thr_chat", plugins), "theirs");
  assert.equal(findOpenChatTab(tabs, "thr_two", plugins), "ours");
  assert.equal(findOpenChatTab(tabs, "thr_absent", plugins), null);
  assert.equal(tabParams(null), null);
  assert.equal(tabParams({ threadId: "thr_chat" }), null);
});

test("only changes that can change the list cause a re-read", () => {
  const known = new Set(["named", "unnamed"]);
  const firstMessages = new Map([["named", "hello"]]);
  const refresh = (id: string, kind: string) => needsRefresh({ id, changes: [kind] }, known, firstMessages);
  assert.equal(refresh("anything", "thread-created"), true);
  assert.equal(refresh("anything", "status-changed"), false);
  assert.equal(refresh("named", "status-changed"), true);
  assert.equal(refresh("named", "events-appended"), false);
  assert.equal(refresh("unnamed", "events-appended"), true);
  assert.equal(refresh("named", "read-state-changed"), false);
});

test("the reply quote comes from the hidden seed only", () => {
  const seed = "Replying to this earlier message in the conversation:\n\nThe build passed.";
  assert.equal(replyQuote([{ type: "text", text: seed, visibility: "agent-only" }]), "The build passed.");
  assert.equal(replyQuote([{ type: "text", text: seed }]), "");
  assert.equal(replyQuote([]), "");
});
