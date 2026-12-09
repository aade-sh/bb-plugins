import assert from "node:assert/strict";
import test from "node:test";
import type { PullRequest, PullRequestRow } from "./pr-contract.ts";
import {
  checksMark,
  checksSummary,
  descendantsOf,
  countTip,
  countTone,
  livePullRequests,
  pullRequestStatus,
  sessionEnvironmentIds,
  sessionPullRequests,
  summaryNumbers,
  type ThreadLink,
} from "./session-prs.ts";

const link = (id: string, parentThreadId: string | null, environmentId: string | null): ThreadLink => ({
  id,
  parentThreadId,
  environmentId,
});

const pr = (number: number, more: Partial<PullRequest> = {}): PullRequest => ({
  number,
  title: `PR ${number}`,
  state: "open",
  url: `https://github.com/acme/app/pull/${number}`,
  baseRefName: "main",
  checks: { state: "passing", totalCount: 3, passedCount: 3, failedCount: 0, pendingCount: 0 },
  review: { state: "none" },
  attention: "none",
  ...more,
});

const available = (pullRequest: PullRequest): PullRequestRow => ({ outcome: "available", pullRequest });

// planner ─┬─ dev (env_dev) ── nested (env_nested)
//          ├─ review (env_planner, the planner's own branch)
//          └─ lock (env_lock)
// other ── stray (env_stray)
const THREADS = [
  link("planner", null, "env_planner"),
  link("dev", "planner", "env_dev"),
  link("review", "planner", "env_planner"),
  link("lock", "planner", "env_lock"),
  link("nested", "dev", "env_nested"),
  link("other", null, "env_other"),
  link("stray", "other", "env_stray"),
];

test("descendants reach every depth and leave out other trees", () => {
  assert.deepEqual(
    descendantsOf("planner", THREADS).map((thread) => thread.id),
    ["dev", "review", "lock", "nested"],
  );
  assert.deepEqual(
    descendantsOf("dev", THREADS).map((thread) => thread.id),
    ["nested"],
  );
});

test("a loop in the parent links does not hang", () => {
  const loop = [link("a", "b", "env_a"), link("b", "a", "env_b")];
  assert.deepEqual(
    descendantsOf("a", loop).map((thread) => thread.id),
    ["b"],
  );
});

test("environments: own first, then each sub-session's, one time each", () => {
  assert.deepEqual(sessionEnvironmentIds("planner", "env_planner", THREADS), [
    "env_planner",
    "env_dev",
    "env_lock",
    "env_nested",
  ]);
  assert.deepEqual(sessionEnvironmentIds("dev", "env_dev", THREADS), ["env_dev", "env_nested"]);
  assert.deepEqual(sessionEnvironmentIds("lonely", null, THREADS), []);
});

test("environments stop at the PR plugin's limit of 200", () => {
  const many = Array.from({ length: 250 }, (_, i) => link(`kid${i}`, "root", `env_${i}`));
  assert.equal(sessionEnvironmentIds("root", "env_root", many).length, 200);
});

test("PRs: one per URL, in number order, rows without a PR left out", () => {
  const rows: Record<string, PullRequestRow> = {
    env_planner: available(pr(4454)),
    env_dev: available(pr(4455)),
    env_lock: available(pr(4453)),
    env_same: available(pr(4455)),
    env_none: { outcome: "absent" },
    env_down: { outcome: "unavailable", message: "machine offline" },
  };
  const ids = ["env_planner", "env_dev", "env_lock", "env_same", "env_none", "env_down", "env_unloaded"];
  assert.deepEqual(
    sessionPullRequests(ids, rows).map((each) => each.number),
    [4453, 4454, 4455],
  );
  assert.deepEqual(sessionPullRequests(ids, undefined), []);
});

test("the card counts open and draft PRs only", () => {
  const states = ["open", "draft", "merged", "closed"] as const;
  assert.deepEqual(
    livePullRequests(states.map((state, i) => pr(i + 1, { state }))).map((each) => each.state),
    ["open", "draft"],
  );
});

test("the count is green while one PR is open, grey when all are drafts", () => {
  assert.equal(countTone([pr(1, { state: "draft" }), pr(2)]), "open");
  assert.equal(countTone([pr(1, { state: "draft" })]), "draft");
});

test("the count's tooltip lists each PR under a heading", () => {
  assert.equal(
    countTip([pr(4454, { title: "Wire checks" }), pr(4456, { title: "Lockfile", state: "draft" })]),
    "1 open, 1 draft PRs\n#4454 Wire checks\n#4456 Lockfile (draft)",
  );
  assert.equal(countTip([pr(7, { title: "One" })]), "1 open PR\n#7 One");
});

test("the collapsed row shows four numbers and counts the rest", () => {
  assert.deepEqual(summaryNumbers([1, 2, 3]), { shown: [1, 2, 3], more: 0 });
  assert.deepEqual(summaryNumbers([1, 2, 3, 4, 5, 6]), { shown: [1, 2, 3, 4], more: 2 });
});

test("status words follow the PR's next step", () => {
  assert.deepEqual(pullRequestStatus(pr(1, { attention: "checks_failed" })), { label: "Checks failing", tone: "action" });
  assert.deepEqual(pullRequestStatus(pr(1, { attention: "conflicts", baseRefName: "dev" })), {
    label: "Conflicts with dev",
    tone: "action",
  });
  assert.equal(pullRequestStatus(pr(1, { attention: "review_requested", review: { state: "review_required" } })).label, "Review required");
  assert.equal(pullRequestStatus(pr(1, { attention: "ready_to_merge" })).tone, "ready");
  assert.equal(pullRequestStatus(pr(1, { review: { state: "approved" } })).label, "Approved");
  assert.equal(pullRequestStatus(pr(1, { state: "draft" })).label, "Draft");
  assert.equal(pullRequestStatus(pr(1)).label, "Open");
});

test("the checks mark shows only on open and draft PRs", () => {
  const pending = { state: "pending", totalCount: 2, passedCount: 1, failedCount: 0, pendingCount: 1 } as const;
  assert.equal(checksMark(pr(1, { checks: pending })), "pending");
  assert.equal(checksMark(pr(1, { checks: { ...pending, state: "failing" } })), "failing");
  assert.equal(checksMark(pr(1, { checks: pending, state: "merged" })), null);
  assert.equal(checksMark(pr(1)), null);
});

test("the checks summary counts passed, failed and pending checks", () => {
  assert.equal(checksSummary(pr(1)), "3 passed");
  const mixed = { state: "failing", totalCount: 6, passedCount: 3, failedCount: 1, pendingCount: 2 } as const;
  assert.equal(checksSummary(pr(1, { checks: mixed })), "3 passed, 1 failed, 2 pending");
  const none = { state: "no_checks", totalCount: 0, passedCount: 0, failedCount: 0, pendingCount: 0 } as const;
  assert.equal(checksSummary(pr(1, { checks: none })), null);
});
