import assert from "node:assert/strict";
import test from "node:test";
import { backgroundContract } from "./background-contract.ts";

test("background.set accepts a thread ID and both boolean values", () => {
  const validate = backgroundContract["background.set"].input["~standard"].validate;
  for (const background of [true, false]) {
    const input = { threadId: "thr_1", background };
    assert.deepEqual(validate(input), { value: input });
  }
});

test("background.set rejects invalid IDs and non-boolean flags", () => {
  const validate = backgroundContract["background.set"].input["~standard"].validate;
  const cases = [
    [null, "input must be an object"],
    [[], "input must be an object"],
    [{ threadId: 1, background: true }, "threadId must be a thread id"],
    [{ threadId: " ", background: true }, "threadId must be a thread id"],
    [{ threadId: "thr_1" }, "background must be a boolean"],
    [{ threadId: "thr_1", background: "true" }, "background must be a boolean"],
  ] as const;
  for (const [input, message] of cases) {
    assert.deepEqual(validate(input), { issues: [{ message }] });
  }
});

test("background.list accepts no input", () => {
  const validate = backgroundContract["background.list"].input["~standard"].validate;
  assert.deepEqual(validate(null), { value: null });
  assert.deepEqual(validate({}), { issues: [{ message: "expected no input" }] });
});
