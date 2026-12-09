import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { rowStatusTitle, rowTime, shortSpan, statusDuration, statusView } from "./status-model.ts";
import { parseTitleSize, typeScale } from "./type-scale.ts";
import { monogram } from "./monogram.ts";

const MINUTE = 60_000;

describe("statusView", () => {
  it("names busy, done, failed, and waiting threads", () => {
    assert.equal(statusView("runtime")?.label, "Working");
    assert.equal(statusView("runtime")?.showDuration, true);
    assert.equal(statusView("unread-success")?.label, "Done");
    assert.equal(statusView("unread-error")?.tone, "error");
    assert.equal(statusView("waiting-for-input")?.tone, "attention");
  });

  it("shows the age instead for idle and unknown indicators", () => {
    assert.equal(statusView("none"), null);
    assert.equal(statusView("a-kind-from-a-newer-bb"), null);
  });
});

describe("shortSpan", () => {
  it("uses the largest unit the span reaches", () => {
    const now = 1_000 * MINUTE;
    assert.equal(shortSpan(now - 20_000, now), "now");
    assert.equal(shortSpan(now - 11 * MINUTE, now), "11m");
    assert.equal(shortSpan(now - 3 * 60 * MINUTE, now), "3h");
    assert.equal(shortSpan(now - 2 * 24 * 60 * MINUTE, now), "2d");
  });

  it("never shows a negative span for a clock that runs ahead", () => {
    assert.equal(shortSpan(5 * MINUTE, 0), "now");
  });

  it("has no duration when the host sends no status time", () => {
    assert.equal(statusDuration(0, 10 * MINUTE), null);
    assert.equal(statusDuration(undefined, 10 * MINUTE), null);
    assert.equal(statusDuration(MINUTE, 10 * MINUTE), "9m");
  });
});

describe("typeScale", () => {
  it("makes every other line 2px smaller than the title", () => {
    assert.deepEqual(typeScale("16"), { "--bbespoke-title": "16px", "--bbespoke-meta": "14px" });
  });

  it("falls back to 14px for missing or unknown values", () => {
    assert.equal(parseTitleSize(undefined), "14");
    assert.equal(parseTitleSize("99"), "14");
    assert.equal(parseTitleSize(15), "14");
  });
});

describe("monogram", () => {
  it("takes two letters from one or two words", () => {
    assert.equal(monogram("campfire"), "CA");
    assert.equal(monogram("bb-plugins"), "BP");
    assert.equal(monogram("Radar plugin"), "RP");
  });

  it("marks a missing project name with ?", () => {
    assert.equal(monogram(null), "?");
    assert.equal(monogram("  "), "?");
  });
});

describe("agent marks and row times", () => {
  const now = 1_000 * MINUTE;

  it("marks each state on the agent icon", () => {
    assert.equal(statusView("runtime")?.mark, "working");
    assert.equal(statusView("plan-mode")?.mark, "working");
    assert.equal(statusView("waiting-for-input")?.mark, "attention");
    assert.equal(statusView("unread-error")?.mark, "error");
    assert.equal(statusView("unread-success")?.mark, "success");
    assert.equal(statusView("queued-waiting")?.mark, "queued");
    assert.equal(statusView("draft")?.mark, "draft");
  });

  it("shows how long a working thread has worked, <1m in its first minute", () => {
    const working = statusView("runtime");
    assert.equal(rowTime(working, now - 5 * MINUTE, now - 12 * MINUTE, now), "12m");
    assert.equal(rowTime(working, now, now - 20_000, now), "<1m");
  });

  it("falls back to the age when there is no start time or no work", () => {
    assert.equal(rowTime(statusView("runtime"), now - 3 * MINUTE, undefined, now), "3m");
    assert.equal(rowTime(statusView("waiting-for-input"), now - 4 * MINUTE, undefined, now), "4m");
    assert.equal(rowTime(null, now - 3 * 60 * MINUTE, undefined, now), "3h");
  });

  it("keeps the word in the tooltip", () => {
    assert.equal(rowStatusTitle(statusView("runtime"), "12m"), "Working · 12m");
    assert.equal(rowStatusTitle(null, "3h"), "3h");
  });
});
