// React glue for a session's PRs: the session's environments from bb's
// thread list, and their PRs from bb's PR plugin, in one batched read.
import { useMemo } from "react";
import {
  experimental_useRpcKeyedQuery as useRpcKeyedQuery,
  experimental_useSidebarThreads as useSidebarThreads,
} from "@get-bb/plugin-sdk/app";
import { PR_PLUGIN_ID, pullRequestContract, type PullRequest, type PullRequestRow } from "./pr-contract.ts";
import { sessionEnvironmentIds, sessionPullRequests, type ThreadLink } from "./session-prs.ts";

export interface SessionInput {
  threadId: string;
  environment: { id: string } | null;
}

/** The environment ids to read, kept the same array while the ids stay the same. */
function useEnvironmentIds({ threadId, environment }: SessionInput): string[] {
  const { threads } = useSidebarThreads();
  const ownId = environment?.id ?? null;
  const ids = useMemo(() => {
    const links: ThreadLink[] = threads.map((thread) => ({
      id: thread.id,
      parentThreadId: thread.parentThreadId,
      environmentId: thread.environment?.id ?? null,
    }));
    return sessionEnvironmentIds(threadId, ownId, links);
  }, [threads, threadId, ownId]);
  // Environment ids hold no commas, so the joined key gives the same ids back.
  const key = ids.join(",");
  return useMemo(() => (key === "" ? [] : key.split(",")), [key]);
}

/** The PRs in a session's work: its own branch's and those of every session below it. */
export function useSessionPullRequests(input: SessionInput): PullRequest[] {
  const keys = useEnvironmentIds(input);
  const query = useRpcKeyedQuery({
    pluginId: PR_PLUGIN_ID,
    contract: pullRequestContract,
    method: "pullRequests",
    keys,
    enabled: keys.length > 0,
  });
  return useMemo(() => sessionPullRequests(keys, query.data), [keys, query.data]);
}

/**
 * The PR rows of every environment in the thread list, in one batched read,
 * for the sidebar cards' PR counts. Undefined until the first rows load.
 */
export function usePullRequestRows(
  threads: readonly { environment: { id: string | null } | null }[],
): Readonly<Record<string, PullRequestRow>> | undefined {
  const ids = useMemo(() => {
    const unique = new Set<string>();
    for (const thread of threads) if (thread.environment?.id) unique.add(thread.environment.id);
    return [...unique].sort().join(",");
  }, [threads]);
  const keys = useMemo(() => (ids === "" ? [] : ids.split(",")), [ids]);
  const query = useRpcKeyedQuery({
    pluginId: PR_PLUGIN_ID,
    contract: pullRequestContract,
    method: "pullRequests",
    keys,
    enabled: keys.length > 0,
  });
  return query.data;
}
