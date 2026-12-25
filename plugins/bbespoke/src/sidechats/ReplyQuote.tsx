// The "Replying to" note at the top of a side chat, with the same markup as bb's
// side-chat tab, so that bb and BBespoke style both the same way. bb keeps the
// quote in its own tab's params; here it comes from the chat's first turn.
import { useCallback, useEffect, useState } from "react";
import { experimental_Icon as Icon, Markdown, useSdk } from "@get-bb/plugin-sdk/app";
import { replyQuote } from "./model.ts";

const BODY_CLASS = {
  expanded: "break-words",
  clamped: "max-h-20 overflow-hidden break-words ",
  faded:
    "max-h-20 overflow-hidden break-words [mask-image:linear-gradient(to_bottom,black_calc(100%-1.25rem),transparent)]",
} as const;

const MARKDOWN_CLASS =
  "text-xs leading-5 [&_blockquote]:my-1 [&_h1]:mb-1 [&_h1]:mt-0 [&_h1]:text-sm [&_h2]:mb-1 [&_h2]:mt-0 [&_h2]:text-sm [&_h3]:mb-1 [&_h3]:mt-0 [&_h3]:text-xs [&_li]:mb-0 [&_ol]:mb-1 [&_p]:mb-1 [&_ul]:mb-1";

const BOX_CLASS = "max-w-full rounded-md bg-surface-recessed p-1.5 text-xs leading-5 text-foreground ";

export function useReplyQuote(threadId: string): string {
  const sdk = useSdk();
  const [quote, setQuote] = useState("");
  useEffect(() => {
    let live = true;
    setQuote("");
    sdk.threads.events.list({ threadId, types: ["client/turn/requested"], order: "asc", limit: 1 }).then(
      ([first]) => {
        if (live && first?.type === "client/turn/requested") setQuote(replyQuote(first.data.input));
      },
      (error: unknown) => console.warn("[bbespoke] could not load the reply quote", error),
    );
    return () => {
      live = false;
    };
  }, [sdk, threadId]);
  return quote;
}

function bodyState(expanded: boolean, overflows: boolean): keyof typeof BODY_CLASS {
  if (expanded) return "expanded";
  return overflows ? "faded" : "clamped";
}

function toggleProps(overflows: boolean, expanded: boolean, toggle: () => void) {
  if (!overflows) return {};
  return { role: "button", title: expanded ? "Collapse" : "Show full message", onClick: toggle };
}

export function ReplyQuote({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const measure = useCallback((element: HTMLDivElement | null) => {
    if (element !== null) setOverflows(element.scrollHeight > element.clientHeight + 1);
  }, []);
  if (text === "") return null;
  return (
    <div className="mx-1 mb-2 flex flex-col items-start gap-1">
      <span className="text-xs leading-none text-muted-foreground">
        <Icon name="CornerDownRight" className="mr-1 inline-block size-3 align-middle" />
        Replying to
      </span>
      <div
        className={BOX_CLASS + (overflows ? "cursor-pointer" : "")}
        {...toggleProps(overflows, expanded, () => setExpanded((open) => !open))}
      >
        <div ref={measure} className={BODY_CLASS[bodyState(expanded, overflows)]}>
          <Markdown content={text} className={MARKDOWN_CLASS} />
        </div>
      </div>
    </div>
  );
}
