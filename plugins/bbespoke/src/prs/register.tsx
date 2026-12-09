// PRs: one row above the chat box with every PR in a session's work, read
// from bb's PR plugin (bb--github-pr-status). Without that plugin the reads
// fail and the row stays hidden.
import type { PluginApp } from "../plugin-app.ts";
import { PrsDetails, PrsSummary, usePrsVisible } from "./SessionPrs.tsx";

// bb's group for pull request items (experimental_THREAD_INFO_ROW_GROUPS.
// pullRequest), so the row sits beside bb's own PR item, after it.
const PULL_REQUEST_GROUP = "2_pullRequest";

export function registerPrs(app: PluginApp) {
  // An older bb without this slot skips the row and keeps the rest of the plugin.
  if (typeof app.slots.experimental_threadContextSegment !== "function") return;
  app.slots.experimental_threadContextSegment({
    id: "session-prs",
    title: "Pull requests",
    group: PULL_REQUEST_GROUP,
    order: 20,
    summary: PrsSummary,
    details: PrsDetails,
    useVisible: usePrsVisible,
  });
}
