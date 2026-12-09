import assert from "node:assert/strict";
import test from "node:test";
import { CHAT_MOTION_MS } from "./motion.ts";
import { isUserRow, motionStart } from "./send-motion.ts";

test("a temporary row for a sent message starts the motion", () => {
  assert.equal(motionStart("optimistic-user-rVuqlaocMq8e2IsrVe18Y", 1000, null), 0);
});

test("the confirmed row carries the motion on from where it was", () => {
  assert.equal(motionStart("thr_a:user-seed:25", 1065, 1000), 65);
  assert.equal(motionStart("thr_a:user:7", 1200, 1000), 200);
});

test("a confirmed row after the motion ended, or with no send, stays still", () => {
  assert.equal(motionStart("thr_a:user-seed:25", 1000 + CHAT_MOTION_MS, 1000), null);
  assert.equal(motionStart("thr_a:user-seed:25", 1065, null), null);
});

test("rows that are not your messages never move", () => {
  assert.equal(motionStart("thr_a:assistant:kind:assistant|turn:t2", 1010, 1000), null);
  assert.equal(motionStart("thr_a:op:thread-provisioning:3", 1010, 1000), null);
});

test("user rows are told apart by their id", () => {
  assert.equal(isUserRow("thr_a:user-seed:1"), true);
  assert.equal(isUserRow("thr_a:user:12"), true);
  assert.equal(isUserRow("thr_a:assistant:kind:assistant|turn:t1"), false);
});
