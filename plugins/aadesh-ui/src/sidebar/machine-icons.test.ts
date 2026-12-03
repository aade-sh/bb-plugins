import assert from "node:assert/strict";
import test from "node:test";
import { isMachineIcon, parseMachineIcons } from "./machine-icons.ts";

test("parseMachineIcons reads name=icon pairs, any case, commas or new lines", () => {
  const icons = parseMachineIcons(" Coruscant = laptop, yavin=Mac-Mini\nendor=raspberry-pi ");
  assert.deepEqual([...icons], [
    ["coruscant", "laptop"],
    ["yavin", "mac-mini"],
    ["endor", "raspberry-pi"],
  ]);
});

test("parseMachineIcons skips unknown icons and broken pairs", () => {
  const icons = parseMachineIcons("yavin=toaster, coruscant, =laptop, endor=raspberry-pi,,");
  assert.deepEqual([...icons], [["endor", "raspberry-pi"]]);
});

test("parseMachineIcons gives an empty map for no setting", () => {
  assert.equal(parseMachineIcons(undefined).size, 0);
  assert.equal(parseMachineIcons("").size, 0);
});

test("isMachineIcon only accepts the plugin's own keys", () => {
  assert.equal(isMachineIcon("mac-mini"), true);
  assert.equal(isMachineIcon("toString"), false);
  assert.equal(isMachineIcon(undefined), false);
});
