// The read that bb's PR plugin (bb--github-pr-status) offers other plugins:
// the GitHub pull request of each environment's current branch, keyed by
// environment id. See `bb plugin rpc inspect bb--github-pr-status`.
import { isRecord, schema } from "../rpc-schema.ts";

export const PR_PLUGIN_ID = "bb--github-pr-status";

/** The PR plugin takes at most this many environment ids in one read. */
export const MAX_PR_KEYS = 200;

export type PullRequestState = "draft" | "open" | "merged" | "closed";

export type PullRequestAttention =
  | "checks_failed"
  | "checks_pending"
  | "changes_requested"
  | "review_requested"
  | "conflicts"
  | "blocked"
  | "draft"
  | "queued"
  | "ready_to_merge"
  | "merged"
  | "closed"
  | "none";

/** The fields of the PR plugin's pull request that BBespoke reads. */
export interface PullRequest {
  number: number;
  title: string;
  state: PullRequestState;
  url: string;
  baseRefName: string;
  checks: {
    state: "passing" | "failing" | "pending" | "no_checks" | "unknown";
    totalCount: number;
    passedCount: number;
    failedCount: number;
    pendingCount: number;
  };
  review: { state: "approved" | "changes_requested" | "review_required" | "review_requested" | "none" };
  attention: PullRequestAttention;
}

export type PullRequestRow =
  | { outcome: "available"; pullRequest: PullRequest }
  | { outcome: "absent" }
  | { outcome: "unavailable"; message: string };

function keysProblem(value: unknown): string | null {
  if (!isRecord(value) || !Array.isArray(value.keys)) return "expected an object with keys";
  const keys: unknown[] = value.keys;
  const good = keys.length > 0 && keys.length <= MAX_PR_KEYS && keys.every((key) => typeof key === "string" && key !== "");
  return good ? null : `keys must be 1-${MAX_PR_KEYS} environment ids`;
}

export const pullRequestContract = {
  pullRequests: {
    input: schema<{ keys: string[] }>(keysProblem),
    output: schema<Record<string, PullRequestRow>>((value) => (isRecord(value) ? null : "expected a record of rows")),
    // The PR plugin tags each row with its environment, so a change to one
    // environment's PR refreshes that row here too.
    keyTags: (key: string) => [`environment:${key}`],
  },
};
