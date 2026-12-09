// The PR count on a sidebar card: the open and draft PRs in the thread's work,
// its own branch's and those of every sub-session under it, each one time.
// Green while one is open, grey when all are drafts, hidden when there are
// none. The tooltip lists them.
import { useMemo } from "react";
import { LucideIcon } from "../sidebar/LucideIcon.tsx";
import { HoverTip } from "../sidebar/HoverTip.tsx";
import { cx } from "../sidebar/hooks.ts";
import type { PullRequestRow } from "./pr-contract.ts";
import { countTip, countTone, livePullRequests, sessionPullRequests } from "./session-prs.ts";

interface WithEnvironment {
  environment: { id: string | null } | null;
}

export function PrCount({
  thread,
  descendants,
  rows,
}: {
  thread: WithEnvironment;
  descendants: readonly WithEnvironment[];
  rows: Readonly<Record<string, PullRequestRow>> | undefined;
}) {
  const live = useMemo(() => {
    const ids = [thread, ...descendants].flatMap((each) => (each.environment?.id ? [each.environment.id] : []));
    return livePullRequests(sessionPullRequests(ids, rows));
  }, [thread, descendants, rows]);
  if (live.length === 0) return null;
  return (
    <HoverTip
      text={countTip(live)}
      role="img"
      className={cx("inline-flex shrink-0 items-center gap-0.5 tabular-nums", countTone(live) === "open" && "text-success-foreground")}
    >
      <LucideIcon name="git-pull-request" className="size-3.5" />
      <span data-bbespoke-meta-number="">{live.length}</span>
    </HoverTip>
  );
}
