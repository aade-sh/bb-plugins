// node --experimental-strip-types --test snapshot-contract.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { saveInputProblem, snapshotContract } from "./snapshot-contract.ts";

const meta = { width: 1440, height: 900, pixelRatio: 2, takenAt: 1 };

test("accepts a base64 snapshot with numeric meta", () => {
  assert.equal(saveInputProblem({ gzipBase64: "H4sIAAAA", meta }), null);
  const result = snapshotContract["snapshot.save"].input["~standard"].validate({ gzipBase64: "QUJD", meta });
  assert.ok("value" in result);
});

test("refuses empty, non-base64, or badly typed input", () => {
  assert.match(saveInputProblem({ gzipBase64: "", meta }) ?? "", /non-empty/);
  assert.match(saveInputProblem({ gzipBase64: "<script>", meta }) ?? "", /base64/);
  assert.match(saveInputProblem({ gzipBase64: "QUJD", meta: { ...meta, width: "wide" } }) ?? "", /meta.width/);
  const result = snapshotContract["snapshot.save"].input["~standard"].validate(null);
  assert.ok("issues" in result);
});

test("methods without input accept null and nothing else", () => {
  for (const method of ["snapshot.request", "snapshot.list"] as const) {
    const validate = snapshotContract[method].input["~standard"].validate;
    assert.ok("value" in validate(null));
    assert.ok("issues" in validate({ x: 1 }));
  }
});

test("fetch by number requires a positive integer and uses the latest response shape", () => {
  const get = snapshotContract["snapshot.get"];
  const validate = get.input["~standard"].validate;
  assert.deepEqual(validate({ id: 12 }), { value: { id: 12 } });
  for (const input of [null, {}, { id: "12" }, { id: 0 }, { id: -1 }, { id: 1.5 }, { id: 2 ** 53 }]) {
    assert.ok("issues" in validate(input));
  }
  assert.equal(get.output, snapshotContract["snapshot.latest"].output);
});
