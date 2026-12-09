import assert from "node:assert/strict";
import test from "node:test";
import { CHAT_PARTS, choiceLabel, machineRows, pruneSettled, toggleDisabledKey, withMachineIcon } from "./model.ts";
import { setInputProblem, setManyInputProblem } from "./contract.ts";
import { TOGGLES } from "../chat/settings.ts";

test("pruneSettled drops values the server now shows and keeps the same object when none settle", () => {
  const pending = { titleSize: "15", vimKeys: false };
  assert.deepEqual(pruneSettled(pending, { titleSize: "15", vimKeys: true }), { vimKeys: false });
  assert.equal(pruneSettled(pending, { titleSize: "13", vimKeys: true }), pending);
  assert.equal(pruneSettled(pending, undefined), pending);
});

test("machineRows lists setting machines first, then other thread machines once", () => {
  const rows = machineRows("studio=mac-mini, pi=raspberry-pi", ["MacBook", "studio", "macbook", "Workbench"]);
  assert.deepEqual(rows, [
    { key: "studio", label: "studio", icon: "mac-mini" },
    { key: "pi", label: "pi", icon: "raspberry-pi" },
    { key: "macbook", label: "MacBook", icon: null },
    { key: "workbench", label: "Workbench", icon: null },
  ]);
});

test("withMachineIcon writes only machines with an icon, in row order", () => {
  const rows = machineRows("macbook=laptop, studio=mac-mini", ["pi"]);
  assert.equal(withMachineIcon(rows, "pi", "raspberry-pi"), "macbook=laptop, studio=mac-mini, pi=raspberry-pi");
  assert.equal(withMachineIcon(rows, "macbook", null), "studio=mac-mini");
});

test("toggleDisabledKey flips one key and keeps the page order", () => {
  assert.equal(toggleDisabledKey("", "k"), "k");
  assert.equal(toggleDisabledKey("k", "j"), "jk");
  assert.equal(toggleDisabledKey("jk", "k"), "j");
  assert.equal(toggleDisabledKey("Gx", "g"), "gG");
});

test("setInputProblem accepts only this plugin's settings and plain values", () => {
  assert.equal(setInputProblem({ key: "titleSize", value: "15" }), null);
  assert.equal(setInputProblem({ key: "vimKeys", value: false }), null);
  assert.match(setInputProblem({ key: "toString", value: 1 }) ?? "", /key/);
  assert.match(setInputProblem({ key: "titleSize", value: null }) ?? "", /value/);
  assert.match(setInputProblem("titleSize") ?? "", /object/);
});

test("choiceLabel capitalises an option name but keeps bb as bb", () => {
  assert.equal(choiceLabel("drive"), "Drive");
  assert.equal(choiceLabel("keycap"), "Keycap");
  assert.equal(choiceLabel("bb"), "bb");
});

test("the Chat tab lists every chat on/off switch exactly once", () => {
  const listed = CHAT_PARTS.flatMap(([, parts]) => parts.map(([key]) => key));
  assert.deepEqual([...listed].sort(), Object.keys(TOGGLES).sort());
});

test("setManyInputProblem checks every value", () => {
  assert.equal(setManyInputProblem({ values: { folderOrder: "custom", folderCustomOrder: "proj_a" } }), null);
  assert.match(setManyInputProblem({ values: { folderOrder: "custom", nope: 1 } }) ?? "", /key/);
  assert.match(setManyInputProblem({ values: "folderOrder" }) ?? "", /values/);
});
