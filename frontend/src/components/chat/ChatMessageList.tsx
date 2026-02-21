import { useEffect, useRef } from "react";
import type { ChatMessage as ChatMessageType } from "@/types/claude";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ChatMessageListProps {
  messages: ChatMessageType[];
  streamedText: string;
  isStreaming: boolean;
}

export function ChatMessageList({ messages, streamedText, isStreaming }: ChatMessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamedText]);

  return (
    <ScrollArea className="flex-1 px-4">
      <div className="max-w-3xl mx-auto py-4">
        {messages.length === 0 && !isStreaming && (
          <div className="flex items-center justify-center min-h-[200px] text-muted-foreground text-sm">
            Send a message to start a conversation.
          </div>
        )}

        {messages.map((message) => (
          <ChatMessage key={message.id} message={message} />
        ))}

        {isStreaming && streamedText.length > 0 && (
          <ChatMessage
            message={{
              id: "streaming",
              role: "assistant",
              content: streamedText + "\u258C",
              timestamp: Date.now(),
            }}
          />
        )}

        {isStreaming && streamedText.length === 0 && (
          <div className="flex w-full mb-4 justify-start">
            <div className="rounded-2xl rounded-bl-sm bg-muted text-foreground px-4 py-3">
              <span className="inline-block w-1.5 h-4 bg-foreground animate-pulse rounded-sm" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  );
}
