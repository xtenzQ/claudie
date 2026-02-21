import { useCallback, useRef, useState } from "react";
import type { ChatMessage, PendingQuestion } from "@/types/claude";
import { useClaudeWebSocket } from "@/hooks/useClaudeWebSocket";
import { registerSession, answerQuestion, declineQuestion } from "@/services/api";
import { ChatMessageList } from "@/components/chat/ChatMessageList";
import { ChatInput } from "@/components/chat/ChatInput";
import { SessionSidebar } from "@/components/chat/SessionSidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Menu, Wifi, WifiOff, Loader2 } from "lucide-react";

export function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [streamedText, setStreamedText] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState<PendingQuestion | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const streamedTextRef = useRef("");
  const firstMessageRef = useRef<string | null>(null);

  const handleTextDelta = useCallback((text: string) => {
    streamedTextRef.current += text;
    setStreamedText(streamedTextRef.current);
  }, []);

  const handleSessionId = useCallback((sessionId: string) => {
    setCurrentSessionId(sessionId);
    if (firstMessageRef.current) {
      registerSession(sessionId, firstMessageRef.current.slice(0, 50)).catch(() => {});
      firstMessageRef.current = null;
    }
  }, []);

  const handleStreamStart = useCallback(() => {
    streamedTextRef.current = "";
    setStreamedText("");
  }, []);

  const handleStreamEnd = useCallback(() => {
    const finalText = streamedTextRef.current;
    if (finalText.length > 0) {
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: finalText,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    }
    streamedTextRef.current = "";
    setStreamedText("");
  }, []);

  const handleQuestion = useCallback((question: PendingQuestion) => {
    setPendingQuestion(question);
  }, []);

  const handleError = useCallback((error: string) => {
    const errorMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: `Error: ${error}`,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, errorMessage]);
    streamedTextRef.current = "";
    setStreamedText("");
  }, []);

  const { status, isStreaming, send, cancel } = useClaudeWebSocket({
    onTextDelta: handleTextDelta,
    onSessionId: handleSessionId,
    onStreamStart: handleStreamStart,
    onStreamEnd: handleStreamEnd,
    onQuestion: handleQuestion,
    onError: handleError,
  });

  const handleSend = useCallback(
    (text: string) => {
      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMessage]);

      if (!currentSessionId) {
        firstMessageRef.current = text;
      }

      send({
        action: "chat",
        prompt: text,
        sessionId: currentSessionId ?? undefined,
      });
    },
    [send, currentSessionId],
  );

  const handleCancel = useCallback(() => {
    cancel();
  }, [cancel]);

  const handleSelectSession = useCallback((sessionId: string) => {
    setCurrentSessionId(sessionId);
    setMessages([]);
    setStreamedText("");
    streamedTextRef.current = "";
    setSidebarOpen(false);
  }, []);

  const handleNewChat = useCallback(() => {
    setCurrentSessionId(null);
    setMessages([]);
    setStreamedText("");
    streamedTextRef.current = "";
    setSidebarOpen(false);
  }, []);

  const handleAnswerQuestion = useCallback(
    async (questionId: string, answers: Record<string, string>) => {
      try {
        await answerQuestion(questionId, answers);
      } catch {
        // silently fail
      }
      setPendingQuestion(null);
    },
    [],
  );

  const handleDeclineQuestion = useCallback(async (questionId: string) => {
    try {
      await declineQuestion(questionId);
    } catch {
      // silently fail
    }
    setPendingQuestion(null);
  }, []);

  const connectionBadgeVariant =
    status === "connected" ? "default" : status === "connecting" ? "secondary" : "destructive";

  const ConnectionIcon =
    status === "connected" ? Wifi : status === "connecting" ? Loader2 : WifiOff;

  return (
    <div className="flex h-full">
      <div className="hidden md:flex w-64 border-r flex-col bg-muted/30">
        <SessionSidebar
          currentSessionId={currentSessionId}
          onSelectSession={handleSelectSession}
          onNewChat={handleNewChat}
        />
      </div>

      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center justify-between px-4 py-2 border-b">
          <div className="flex items-center gap-2">
            <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-72">
                <SheetHeader className="sr-only">
                  <SheetTitle>Sessions</SheetTitle>
                </SheetHeader>
                <SessionSidebar
                  currentSessionId={currentSessionId}
                  onSelectSession={handleSelectSession}
                  onNewChat={handleNewChat}
                />
              </SheetContent>
            </Sheet>

            <Badge variant={connectionBadgeVariant} className="gap-1">
              <ConnectionIcon
                className={`h-3 w-3 ${status === "connecting" ? "animate-spin" : ""}`}
              />
              {status}
            </Badge>

            {currentSessionId && (
              <>
                <Separator orientation="vertical" className="h-4" />
                <span className="text-xs text-muted-foreground truncate max-w-[200px]">
                  {currentSessionId}
                </span>
              </>
            )}
          </div>
        </div>

        <ChatMessageList
          messages={messages}
          streamedText={streamedText}
          isStreaming={isStreaming}
        />

        <ChatInput
          onSend={handleSend}
          onCancel={handleCancel}
          isStreaming={isStreaming}
          disabled={status !== "connected"}
        />
      </div>

      {pendingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <Card className="w-full max-w-lg mx-4">
            <CardHeader>
              <CardTitle>Question from Claude</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {pendingQuestion.questions.map((q, idx) => (
                <div key={idx} className="space-y-2">
                  <p className="text-sm font-medium">{q.header}</p>
                  <p className="text-sm text-muted-foreground">{q.question}</p>
                  {q.options.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {q.options.map((option) => (
                        <Button
                          key={option.label}
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleAnswerQuestion(pendingQuestion.questionId, {
                              [q.question]: option.label,
                            })
                          }
                        >
                          {option.label}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  onClick={() => handleDeclineQuestion(pendingQuestion.questionId)}
                >
                  Decline
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
