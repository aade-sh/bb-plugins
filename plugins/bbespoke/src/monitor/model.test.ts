import assert from "node:assert/strict";
import test from "node:test";
import { cleanNote, isActive, monitorTitle, parseUntil, untilLabel, MAX_SPAN_MS } from "./model.ts";
import { clearMonitorProblem, setMonitorProblem } from "./contract.ts";

const NOW = Date.parse("2026-12-08T14:00:00");
const HOUR = 3_600_000;

test("parseUntil reads spans, ISO times and epoch milliseconds", () => {
  assert.equal(parseUntil("90m", NOW), NOW + 1.5 * HOUR);
  assert.equal(parseUntil("24h", NOW), NOW + 24 * HOUR);
  assert.equal(parseUntil("1d12h", NOW), NOW + 36 * HOUR);
  assert.equal(parseUntil(" 2D ", NOW), NOW + 48 * HOUR);
  assert.equal(parseUntil("2026-12-09T13:09:00", NOW), Date.parse("2026-12-09T13:09:00"));
  assert.equal(parseUntil(NOW + HOUR, NOW), NOW + HOUR);
});

test("parseUntil refuses the past, far futures and nonsense", () => {
  assert.match(String(parseUntil("2026-12-01T00:00:00", NOW)), /future/);
  assert.match(String(parseUntil(NOW + MAX_SPAN_MS + 1, NOW)), /30 days/);
  assert.match(String(parseUntil("soon", NOW)), /ISO 8601/);
  assert.match(String(parseUntil("5x", NOW)), /ISO 8601/);
  assert.match(String(parseUntil(undefined, NOW)), /ISO 8601/);
});

test("cleanNote trims, joins spaces and cuts long notes", () => {
  assert.equal(cleanNote("  hourly   memory\ncheck "), "hourly memory check");
  assert.equal(cleanNote(42), "");
  assert.equal(cleanNote("x".repeat(300)).length, 120);
});

test("a mark is active until its end time", () => {
  const monitor = { threadId: "thr_a", until: NOW + HOUR, note: "", setAt: NOW };
  assert.equal(isActive(monitor, NOW), true);
  assert.equal(isActive(monitor, NOW + HOUR), false);
});

test("untilLabel shows the time today, the weekday this week, else the date", () => {
  const en = "en-GB";
  assert.equal(untilLabel(Date.parse("2026-12-08T18:30:00"), NOW, en), "18:30");
  assert.equal(untilLabel(Date.parse("2026-12-11T09:05:00"), NOW, en), "Fri 09:05");
  assert.equal(untilLabel(Date.parse("2026-12-20T13:09:00"), NOW, en), "20 Dec 13:09");
});

test("monitorTitle adds the note when there is one", () => {
  const monitor = { threadId: "thr_a", until: Date.parse("2026-12-08T18:30:00"), note: "Hourly memory check", setAt: NOW };
  assert.equal(monitorTitle(monitor, NOW, "en-GB"), "Monitoring until 18:30 · Hourly memory check");
  assert.equal(monitorTitle({ ...monitor, note: "" }, NOW, "en-GB"), "Monitoring until 18:30");
});

test("the RPC input checks need a thread id and an end", () => {
  assert.equal(setMonitorProblem({ threadId: "thr_a", until: "24h", note: "x" }), null);
  assert.match(setMonitorProblem({ threadId: "thr_a" }) ?? "", /until/);
  assert.match(setMonitorProblem({ threadId: " ", until: "1h" }) ?? "", /threadId/);
  assert.match(setMonitorProblem({ threadId: "thr_a", until: "1h", note: 3 }) ?? "", /note/);
  assert.equal(clearMonitorProblem({ threadId: "thr_a" }), null);
  assert.match(clearMonitorProblem(null) ?? "", /object/);
});
