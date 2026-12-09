import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { badgeCountText, railIcon } from "./rail-icons.ts";

const item = (id: string, action: { kind: string; [key: string]: unknown }, pluginId: string | null = null) =>
  ({ id, action, pluginId }) as Parameters<typeof railIcon>[0];

describe("railIcon", () => {
  it("maps bb's own destinations by what they do", () => {
    assert.equal(railIcon(item("__bb__/extensions", { kind: "open-extensions" })), "plug");
    assert.equal(railIcon(item("__bb__/skills", { kind: "open-skills" })), "zap");
    assert.equal(railIcon(item("__bb__/new-thread", { kind: "new-thread" })), "square-pen");
    assert.equal(railIcon(item("__bb__/automations", { kind: "open-plugin-panel" }, "automations")), "repeat-2");
  });

  it("maps known plugin panels by their plugin", () => {
    const panel = (pluginId: string) => item(`${pluginId}/main`, { kind: "open-plugin-panel", pluginId, panelId: "main" }, pluginId);
    assert.equal(railIcon(panel("burn")), "flame");
    assert.equal(railIcon(panel("github")), "git-pull-request");
    assert.equal(railIcon(panel("bb--storage-retention")), "database");
    assert.equal(railIcon(panel("theme-preview")), "palette");
  });

  it("leaves an unknown plugin's panel to bb's icon", () => {
    assert.equal(railIcon(item("new-plugin/main", { kind: "open-plugin-panel" }, "new-plugin")), null);
  });
});

describe("badgeCountText", () => {
  it("draws counts up to 9, then 9+", () => {
    assert.equal(badgeCountText(3), "3");
    assert.equal(badgeCountText(12), "9+");
    assert.equal(badgeCountText(0), null);
    assert.equal(badgeCountText(undefined), null);
  });
});
