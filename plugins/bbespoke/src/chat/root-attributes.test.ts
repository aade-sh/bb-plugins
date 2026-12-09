// node --experimental-strip-types --test root-attributes.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import { clearRootAttributes, syncRootAttributes } from "./root-attributes.ts";

function fakeRoot(initial: Record<string, string> = {}) {
  const attributes = new Map(Object.entries(initial));
  const writes: string[] = [];
  return {
    attributes,
    writes,
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: string) => {
      writes.push(name);
      attributes.set(name, value);
    },
    removeAttribute: (name: string) => {
      attributes.delete(name);
    },
  };
}

test("sync puts back removed attributes and leaves matching ones alone", () => {
  const root = fakeRoot({ "data-bbespoke-chat-loader": "drive" });
  syncRootAttributes(root, { "data-bbespoke-chat-loader": "drive", "data-bbespoke-chat-corners": "square" });
  assert.equal(root.attributes.get("data-bbespoke-chat-corners"), "square");
  assert.deepEqual(root.writes, ["data-bbespoke-chat-corners"]);
});

test("clear removes only the values this copy set", () => {
  const root = fakeRoot({ "data-bbespoke-chat-corners": "soft", "data-bbespoke-chat-loader": "drive" });
  clearRootAttributes(root, { "data-bbespoke-chat-corners": "square", "data-bbespoke-chat-loader": "drive" });
  assert.equal(root.attributes.get("data-bbespoke-chat-corners"), "soft");
  assert.equal(root.attributes.has("data-bbespoke-chat-loader"), false);
});
