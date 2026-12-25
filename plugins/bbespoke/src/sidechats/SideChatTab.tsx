// A side chat opened again from the Info tab. It sets up bb's chat the way bb's
// own side-chat tab does; data-bbespoke-side-chat lets the chat styles that
// target that tab reach this one too.
import {
  experimental_showErrorToast as showErrorToast,
  ThreadChat,
  useSdk,
  type ExperimentalThreadActionTabProps,
  type ThreadChatProps,
} from "@get-bb/plugin-sdk/app";
import { toast } from "sonner";
import { tabParams, type TabParams } from "./model.ts";
import { ReplyQuote, useReplyQuote } from "./ReplyQuote.tsx";

type MessageActions = NonNullable<ThreadChatProps["experimental_messageActions"]>;

function useSendToMain({ threadId, sourceThreadId }: TabParams): MessageActions {
  const sdk = useSdk();
  const send = async (message: string) => {
    const text = message.trim();
    if (text === "") return;
    try {
      await sdk.threads.send({
        threadId: sourceThreadId,
        mode: "queue-if-active",
        input: [{ type: "text", text, mentions: [] }],
        senderThreadId: threadId,
      });
      toast.success("Sent to main thread");
    } catch (error) {
      showErrorToast({ error, fallbackMessage: "Failed to send to main thread" });
    }
  };
  return [
    {
      id: "send-to-main",
      title: "Send to main thread",
      icon: "ArrowTurnBackward",
      experimental_item: ({ message }) =>
        message.role === "assistant" ? { label: "Send to main thread", run: () => send(message.text) } : null,
    },
  ];
}

function Chat(params: TabParams) {
  const quote = useReplyQuote(params.threadId);
  const actions = useSendToMain(params);
  return (
    <div data-bbespoke-side-chat="" className="flex h-full min-h-0 flex-col">
      <ThreadChat
        key={params.threadId}
        threadId={params.threadId}
        variant="compact"
        layout="contained"
        permissionPolicy="editable"
        className="min-h-0 flex-1"
        leadingContent={<ReplyQuote text={quote} />}
        experimental_messageActions={actions}
      />
    </div>
  );
}

export function SideChatTab({ params }: ExperimentalThreadActionTabProps) {
  const chat = tabParams(params);
  if (chat === null) {
    return <div className="p-3 text-sm text-muted-foreground">This thread has no side chat to reopen.</div>;
  }
  return <Chat {...chat} />;
}
