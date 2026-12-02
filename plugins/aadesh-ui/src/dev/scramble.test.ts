// node --experimental-strip-types --test scramble.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { scrambleText } from "./scramble.ts";

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

test("keeps length, case, spaces, and punctuation", () => {
  const input = "Fix PR #42: merge-base origin/main.";
  const out = scrambleText(input, seeded(7));
  assert.equal([...out].length, [...input].length);
  for (let i = 0; i < input.length; i += 1) {
    const a = input[i] as string;
    const b = out[i] as string;
    if (/[a-z]/.test(a)) assert.match(b, /[a-z]/);
    else if (/[A-Z]/.test(a)) assert.match(b, /[A-Z]/);
    else if (/[0-9]/.test(a)) assert.match(b, /[0-9]/);
    else assert.equal(b, a);
  }
});

test("the words do not survive", () => {
  const input = "billing-reader.env Product cost visibility";
  const out = scrambleText(input, seeded(3));
  for (const word of ["billing", "reader", "Product", "cost", "visibility"]) {
    assert.equal(out.includes(word), false);
  }
});

test("letters outside ASCII become ASCII letters; emoji stay", () => {
  assert.match(scrambleText("Ünïcødé", seeded(1)), /^[A-Z][a-z]{6}$/);
  assert.equal(scrambleText("✳ ⑂", seeded(1)).length, 3);
});
