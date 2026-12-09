// The pull requests in a session's work: the PR of the session's own branch
// and the PRs of every session below it, at any depth, each one time. bb's PR
// plugin knows one PR per environment (branch); this file picks the session's
// environments and turns the plugin's rows into one list. Pure.
import { MAX_PR_KEYS, type PullRequest, type PullRequestRow } from "./pr-contract.ts";

/** What the list needs to know about a thread. */
export interface ThreadLink {
  id: string;
  parentThreadId: string | null;
  environmentId: string | null;
}

function childrenByParent(threads: readonly ThreadLink[]): Map<string, ThreadLink[]> {
  const children = new Map<string, ThreadLink[]>();
  for (const thread of threads) {
    if (thread.parentThreadId === null) continue;
    const siblings = children.get(thread.parentThreadId) ?? [];
    siblings.push(thread);
    children.set(thread.parentThreadId, siblings);
  }
  return children;
}

/** Every session below the root, at any depth, nearest first. */
export function descendantsOf(rootId: string, threads: readonly ThreadLink[]): ThreadLink[] {
  const children = childrenByParent(threads);
  const seen = new Set([rootId]);
  const found: ThreadLink[] = [];
  for (let next = 0, queue = [rootId]; next < queue.length; next++) {
    for (const child of children.get(queue[next]) ?? []) {
      if (seen.has(child.id)) continue;
      seen.add(child.id);
      found.push(child);
      queue.push(child.id);
    }
  }
  return found;
}

/**
 * The environments to ask about: the session's own first, then those of the
 * sessions below it. Each one time, and no more than the PR plugin takes.
 */
export function sessionEnvironmentIds(
  rootId: string,
  ownEnvironmentId: string | null,
  threads: readonly ThreadLink[],
): string[] {
  const ids = new Set<string>();
  if (ownEnvironmentId !== null) ids.add(ownEnvironmentId);
  for (const thread of descendantsOf(rootId, threads)) {
    if (thread.environmentId !== null) ids.add(thread.environmentId);
  }
  return [...ids].slice(0, MAX_PR_KEYS);
}

function availablePullRequest(row: PullRequestRow | undefined): PullRequest | null {
  return row?.outcome === "available" ? row.pullRequest : null;
}

function byNumber(a: PullRequest, b: PullRequest): number {
  return a.number - b.number || a.url.localeCompare(b.url);
}

/**
 * The session's PRs in number order, so the list does not move when a PR
 * changes. Two environments on one branch share a PR; it shows one time.
 */
export function sessionPullRequests(
  environmentIds: readonly string[],
  rows: Readonly<Record<string, PullRequestRow | undefined>> | undefined,
): PullRequest[] {
  const byUrl = new Map<string, PullRequest>();
  for (const id of environmentIds) {
    const pullRequest = availablePullRequest(rows?.[id]);
    if (pullRequest !== null && !byUrl.has(pullRequest.url)) byUrl.set(pullRequest.url, pullRequest);
  }
  return [...byUrl.values()].sort(byNumber);
}

/** The PRs that are still open or in draft: the ones the sidebar card counts. */
export function livePullRequests(pullRequests: readonly PullRequest[]): PullRequest[] {
  return pullRequests.filter((pr) => pr.state === "open" || pr.state === "draft");
}

/** The card's count is green while any PR is open, and grey when all are drafts. */
export function countTone(live: readonly PullRequest[]): "open" | "draft" {
  return live.some((pr) => pr.state === "open") ? "open" : "draft";
}

/** The count's tooltip: a heading, then one line per PR. */
export function countTip(live: readonly PullRequest[]): string {
  const open = live.filter((pr) => pr.state === "open").length;
  const drafts = live.length - open;
  const heading = [open > 0 ? `${open} open` : null, drafts > 0 ? `${drafts} draft` : null]
    .filter((part) => part !== null)
    .join(", ");
  const lines = live.map((pr) => `#${pr.number} ${pr.title}${pr.state === "draft" ? " (draft)" : ""}`);
  return [`${heading} ${live.length === 1 ? "PR" : "PRs"}`, ...lines].join("\n");
}

/** The numbers the collapsed row shows, and how many it leaves out. */
export function summaryNumbers<T>(pullRequests: readonly T[], max = 4): { shown: T[]; more: number } {
  return { shown: pullRequests.slice(0, max), more: Math.max(0, pullRequests.length - max) };
}

export type StatusTone = "action" | "ready" | "waiting";

export interface PullRequestStatus {
  label: string;
  tone: StatusTone;
}

const FIXED_STATUS: Partial<Record<PullRequest["attention"], PullRequestStatus>> = {
  checks_failed: { label: "Checks failing", tone: "action" },
  checks_pending: { label: "Checks in progress", tone: "waiting" },
  changes_requested: { label: "Changes requested", tone: "action" },
  blocked: { label: "Blocked", tone: "action" },
  queued: { label: "Queued to merge", tone: "waiting" },
  ready_to_merge: { label: "Ready to merge", tone: "ready" },
  draft: { label: "Draft", tone: "waiting" },
  merged: { label: "Merged", tone: "waiting" },
  closed: { label: "Closed", tone: "waiting" },
};

function reviewStatus(pr: PullRequest): PullRequestStatus {
  return { label: pr.review.state === "review_required" ? "Review required" : "Review requested", tone: "waiting" };
}

function quietStatus(pr: PullRequest): PullRequestStatus {
  if (pr.state === "draft") return { label: "Draft", tone: "waiting" };
  return { label: pr.review.state === "approved" ? "Approved" : "Open", tone: "waiting" };
}

/** The next step for a PR, in the words bb's PR plugin uses. */
export function pullRequestStatus(pr: PullRequest): PullRequestStatus {
  const fixed = FIXED_STATUS[pr.attention];
  if (fixed !== undefined) return fixed;
  if (pr.attention === "conflicts") return { label: `Conflicts with ${pr.baseRefName}`, tone: "action" };
  if (pr.attention === "review_requested") return reviewStatus(pr);
  return quietStatus(pr);
}

export type ChecksMark = "pending" | "failing" | null;

/** The small mark after a PR number: checks in progress, or checks failing. */
export function checksMark(pr: PullRequest): ChecksMark {
  if (pr.state !== "open" && pr.state !== "draft") return null;
  if (pr.checks.state === "pending") return "pending";
  return pr.checks.state === "failing" ? "failing" : null;
}

/** "3 passed, 1 failed, 2 pending", or null when the PR has no checks. */
export function checksSummary(pr: PullRequest): string | null {
  const { totalCount, passedCount, failedCount, pendingCount } = pr.checks;
  if (totalCount === 0) return null;
  const parts = [`${passedCount} passed`, failedCount > 0 ? `${failedCount} failed` : null];
  parts.push(pendingCount > 0 ? `${pendingCount} pending` : null);
  return parts.filter((part) => part !== null).join(", ");
}
