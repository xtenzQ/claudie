import { useCallback, useRef, useState } from "react";
import type { ChatMessage, PendingQuestion } from "@/types/claude";
import { useClaudeWebSocket } from "@/hooks/useClaudeWebSocket";
import {
  registerSession,
  answerQuestion,
  declineQuestion,
  saveMessage,
  fetchMessages,
} from "@/services/api";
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
  const pendingMessagesRef = useRef<ChatMessage[]>([]);

  const handleTextDelta = useCallback((text: string) => {
    streamedTextRef.current += text;
    setStreamedText(streamedTextRef.current);
  }, []);

  const handleSessionId = useCallback(async (sessionId: string) => {
    if (firstMessageRef.current) {
      const title = firstMessageRef.current.slice(0, 50);
      firstMessageRef.current = null;
      try {
        await registerSession(sessionId, title);
      } catch {
        // silently fail
      }
    }

    for (const msg of pendingMessagesRef.current) {
      saveMessage(sessionId, msg.role, msg.content, msg.timestamp).catch(() => {});
    }
    pendingMessagesRef.current = [];

    setCurrentSessionId(sessionId);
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

      if (currentSessionId) {
        saveMessage(
          currentSessionId,
          assistantMessage.role,
          assistantMessage.content,
          assistantMessage.timestamp,
        ).catch(() => {});
      }
    }
    streamedTextRef.current = "";
    setStreamedText("");
  }, [currentSessionId]);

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

      if (currentSessionId) {
        saveMessage(currentSessionId, userMessage.role, userMessage.content, userMessage.timestamp).catch(() => {});
      } else {
        pendingMessagesRef.current.push(userMessage);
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

  const handleSelectSession = useCallback(async (sessionId: string) => {
    setCurrentSessionId(sessionId);
    setStreamedText("");
    streamedTextRef.current = "";
    setSidebarOpen(false);

    try {
      const stored = await fetchMessages(sessionId);
      setMessages(
        stored.map((m) => ({
          id: crypto.randomUUID(),
          role: m.role,
          content: m.content,
          timestamp: m.timestamp,
        })),
      );
    } catch {
      setMessages([]);
    }
  }, []);

  const handleNewChat = useCallback(() => {
    setCurrentSessionId(null);
    setMessages([]);
    setStreamedText("");
    streamedTextRef.current = "";
    pendingMessagesRef.current = [];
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
