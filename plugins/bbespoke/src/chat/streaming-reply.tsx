import { useComposers, useSdk } from "@get-bb/plugin-sdk/app";
import { useEffect } from "react";
import { mountChatElements } from "./motion.ts";

const ROW_MARKER = "data-bbespoke-streaming-reply";
const END_EVENTS = ["turn/completed", "system/thread/interrupted"] as const;
const STREAM_EVENTS = ["item/started", "item/completed", ...END_EVENTS] as const;
type Sdk = ReturnType<typeof useSdk>;
type ThreadEvent = Awaited<ReturnType<Sdk["threads"]["events"]["list"]>>[number];

function changesReply(event: ThreadEvent): boolean {
  if (END_EVENTS.some((type) => type === event.type)) return true;
  if (event.type !== "item/started" && event.type !== "item/completed") return false;
  return event.data.item.type === "agentMessage" && event.data.item.parentToolCallId === undefined;
}

function replyRow(event: ThreadEvent): string | undefined {
  if (event.type !== "item/started" || event.scope.kind !== "turn") return undefined;
  const id = `${event.threadId}:assistant:kind:assistant|turn:${event.scope.turnId}|parent:root|item:${event.data.item.id}`;
  return `[data-timeline-row-id="${CSS.escape(id)}"]`;
}

// Item events report when the reply starts and ends, even while the run stays active.
function mountStreamingReply(sdk: Sdk, threadId: string): () => void {
  let afterSeq: number | undefined;
  let request: AbortController | undefined;
  let unmark: (() => void) | undefined;

  function refresh() {
    request?.abort();
    const current = new AbortController();
    request = current;
    void sdk.threads.events.list({
      threadId, afterSeq, order: "desc", types: STREAM_EVENTS, signal: current.signal,
    }).then((events) => {
      if (current.signal.aborted) return;
      afterSeq = events[0]?.seq ?? afterSeq;
      const event = events.find(changesReply);
      if (!event) return;
      unmark?.();
      unmark = undefined;
      const row = replyRow(event);
      if (!row) return;
      unmark = mountChatElements(row, (element) => {
        element.setAttribute(ROW_MARKER, "");
        return () => element.removeAttribute(ROW_MARKER);
      });
    }).catch(() => {
      if (!current.signal.aborted) unmark?.();
    });
  }

  const unsubscribe = sdk.subscribe({
    event: "thread:changed",
    threadId,
    callback: ({ metadata }) => {
      if (STREAM_EVENTS.some((type) => metadata?.eventTypes?.includes(type))) refresh();
    },
  });
  refresh();
  return () => {
    unsubscribe();
    request?.abort();
    unmark?.();
  };
}

function StreamingReply({ threadId }: { threadId: string }) {
  const sdk = useSdk();
  useEffect(() => mountStreamingReply(sdk, threadId), [sdk, threadId]);
  return null;
}

export function StreamingReplies() {
  // Each visible thread, including a side chat once its first send creates it.
  const composers = useComposers();
  const threadIds = new Set(composers.flatMap(({ scope }) => scope.kind === "thread" ? [scope.threadId] : []));
  return [...threadIds].map((threadId) => <StreamingReply key={threadId} threadId={threadId} />);
}
