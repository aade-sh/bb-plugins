import assert from "node:assert/strict";
import test from "node:test";
import { CHAT_MOTION_MS } from "./motion.ts";
import { glideKeyframes, glideProgress, glides } from "./thread-glide.ts";

test("the glide settles exponentially and ends exactly at the motion time", () => {
  assert.equal(glideProgress(0), 0);
  assert.equal(glideProgress(CHAT_MOTION_MS), 1);
  const quarter = glideProgress(CHAT_MOTION_MS / 4);
  assert.ok(quarter > 0.6 && quarter < 0.7, `a quarter of the way in, ${quarter} of the glide is done`);
});

test("the glide starts at the offset and ends at the new place", () => {
  const frames = glideKeyframes(40);
  assert.equal(frames[0].transform, "translateY(40px)");
  assert.equal(frames.at(-1)?.transform, "translateY(0px)");
  assert.equal(frames.at(-1)?.offset, 1);
});

test("rows that moved glide only at the end of a settled thread", () => {
  const screen = 600;
  assert.equal(glides({ moved: -60, pinned: true, settled: true, screen }), true);
  assert.equal(glides({ moved: 44, pinned: true, settled: true, screen }), true);
  assert.equal(glides({ moved: -60, pinned: false, settled: true, screen }), false);
  assert.equal(glides({ moved: -60, pinned: true, settled: false, screen }), false);
});

test("a tiny move or a move longer than most of the screen does not glide", () => {
  assert.equal(glides({ moved: 0.3, pinned: true, settled: true, screen: 600 }), false);
  assert.equal(glides({ moved: -500, pinned: true, settled: true, screen: 600 }), false);
});
