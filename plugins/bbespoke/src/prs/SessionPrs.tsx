// The PRs row above the chat box: every PR in the session's work, the PR of
// its own branch and those of every session below it, all shown the same
// way. Closed, the row shows the numbers; open, one line per PR. A line opens
// the PR on GitHub. The classes are the ones bb's own items in that place use:
// the toggle copies bb's PR item, the list copies bb's list of working
// sub-sessions, and the number colours copy bb's PR badge.
import type { ExperimentalThreadContextSegmentProps, ExperimentalThreadContextSegmentInput } from "@get-bb/plugin-sdk/app";
import { LucideIcon } from "../sidebar/LucideIcon.tsx";
import { HoverTip } from "../sidebar/HoverTip.tsx";
import { cx } from "../sidebar/hooks.ts";
import type { PullRequest } from "./pr-contract.ts";
import { checksMark, checksSummary, pullRequestStatus, summaryNumbers, type StatusTone } from "./session-prs.ts";
import { useSessionPullRequests } from "./use-session-prs.ts";

const STATE: Record<PullRequest["state"], { word: string; className: string }> = {
  open: { word: "Open", className: "text-success-foreground" },
  draft: { word: "Draft", className: "text-subtle-foreground" },
  merged: { word: "Merged", className: "text-pr-merged" },
  closed: { word: "Closed", className: "text-destructive-text" },
};

const TONE: Record<StatusTone, string> = {
  action: "text-destructive-text",
  ready: "text-success-foreground",
  waiting: "text-muted-foreground",
};

/** "#4455 Dev rollover alignment · Open, Approved · 3 passed". */
function tipText(pr: PullRequest): string {
  const status = pullRequestStatus(pr).label;
  const state = STATE[pr.state].word;
  const words = status === state ? state : `${state}, ${status}`;
  const checks = checksSummary(pr);
  return [`#${pr.number} ${pr.title}`, words, checks].filter((part) => part !== null).join(" · ");
}

/** bb's badge marks: a dot while checks are in progress, a cross after they fail. */
function ChecksMark({ pr }: { pr: PullRequest }) {
  const mark = checksMark(pr);
  if (mark === null) return null;
  return (
    <span className="flex size-3 shrink-0 items-center justify-center" aria-hidden="true">
      {mark === "pending" ? (
        <span className="size-1.5 rounded-full bg-attention" />
      ) : (
        <LucideIcon name="x" strokeWidth={2.75} className="size-3 text-destructive-text" />
      )}
    </span>
  );
}

/** The PR number in its state's colour, as bb's PR badge draws it. */
function PrNumber({ pr, className }: { pr: PullRequest; className?: string }) {
  return (
    <span className={cx("flex shrink-0 items-center gap-1 tabular-nums", STATE[pr.state].className, className)}>
      #{pr.number}
      <ChecksMark pr={pr} />
    </span>
  );
}

function SummaryNumbers({ prs }: { prs: PullRequest[] }) {
  const { shown, more } = summaryNumbers(prs);
  return (
    <span className="flex min-w-0 items-center gap-2 overflow-hidden">
      {shown.map((pr) => (
        <HoverTip key={pr.url} text={tipText(pr)} className="flex shrink-0">
          <PrNumber pr={pr} />
        </HoverTip>
      ))}
      {more > 0 ? <span className="shrink-0 tabular-nums text-subtle-foreground">+{more}</span> : null}
    </span>
  );
}

export function PrsSummary(props: ExperimentalThreadContextSegmentProps) {
  const prs = useSessionPullRequests(props);
  if (prs.length === 0) return null;
  const count = `${prs.length} ${prs.length === 1 ? "pull request" : "pull requests"}`;
  return (
    <button
      ref={props.toggleRef}
      type="button"
      aria-expanded={props.isExpanded}
      aria-label={`${count} in this session's work`}
      onClick={props.onToggle}
      className="flex min-h-6 min-w-0 items-center gap-1.5 rounded px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-state-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring aria-expanded:bg-state-hover aria-expanded:text-foreground"
    >
      <LucideIcon name="git-pull-request" className="size-3.5 shrink-0" />
      <span className="shrink-0">PRs</span>
      {props.isExpanded ? (
        <span className="shrink-0 tabular-nums text-subtle-foreground">{prs.length}</span>
      ) : (
        <SummaryNumbers prs={prs} />
      )}
      <LucideIcon name={props.isExpanded ? "chevron-up" : "chevron-down"} className="size-3 shrink-0" />
    </button>
  );
}

function PrLine({ pr }: { pr: PullRequest }) {
  const status = pullRequestStatus(pr);
  return (
    <li className="text-xs">
      <a
        href={pr.url}
        target="_blank"
        rel="noopener noreferrer"
        title={tipText(pr)}
        className="flex w-full min-w-0 items-center gap-2 py-0.5 text-left text-foreground/90 underline-offset-2 hover:underline"
      >
        <PrNumber pr={pr} className="min-w-11" />
        <span className="min-w-0 flex-1 truncate">{pr.title}</span>
        <span className={cx("shrink-0", TONE[status.tone])}>{status.label}</span>
      </a>
    </li>
  );
}

export function PrsDetails(props: ExperimentalThreadContextSegmentProps) {
  const prs = useSessionPullRequests(props);
  if (!props.isExpanded || prs.length === 0) return null;
  return (
    <ul aria-label="Pull requests in this session's work" className="max-h-40 space-y-0.5 overflow-y-auto px-3 pb-1.5 pt-1.5">
      {prs.map((pr) => (
        <PrLine key={pr.url} pr={pr} />
      ))}
    </ul>
  );
}

/** bb asks this for each thread; the row shows only when the session has a PR. */
export function usePrsVisible(input: ExperimentalThreadContextSegmentInput): boolean {
  return useSessionPullRequests(input).length > 0;
}
