import { useEffect, useRef } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ScrollArea } from "@/components/ui/scroll-area";

interface WorkflowOutputProps {
  text: string;
  isStreaming: boolean;
}

export function WorkflowOutput({ text, isStreaming }: WorkflowOutputProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [text]);

  return (
    <ScrollArea className="h-full">
      <div className="p-4 prose prose-sm dark:prose-invert max-w-none">
        <Markdown remarkPlugins={[remarkGfm]}>{text}</Markdown>
        {isStreaming && (
          <span className="inline-block w-2 h-4 ml-0.5 bg-foreground animate-pulse rounded-sm" />
        )}
        <div ref={bottomRef} />
      </div>
    </ScrollArea>
  );
}
