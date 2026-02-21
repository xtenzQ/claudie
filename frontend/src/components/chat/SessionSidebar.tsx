import { useCallback, useEffect, useState } from "react";
import type { SessionInfo } from "@/types/claude";
import { fetchSessions } from "@/services/api";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface SessionSidebarProps {
  currentSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
  onNewChat: () => void;
}

export function SessionSidebar({
  currentSessionId,
  onSelectSession,
  onNewChat,
}: SessionSidebarProps) {
  const [sessions, setSessions] = useState<SessionInfo[]>([]);

  const loadSessions = useCallback(async () => {
    try {
      const data = await fetchSessions();
      setSessions(data);
    } catch {
      // silently fail
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    if (currentSessionId) {
      loadSessions();
    }
  }, [currentSessionId, loadSessions]);

  const formatTimestamp = (createdAt: string) => {
    try {
      const date = new Date(createdAt);
      return date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
    } catch {
      return "";
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-3">
        <Button variant="outline" className="w-full justify-start gap-2" onClick={onNewChat}>
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>
      <Separator />
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {sessions.map((session) => (
            <button
              key={session.sessionId}
              onClick={() => onSelectSession(session.sessionId)}
              className={cn(
                "w-full text-left rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent",
                currentSessionId === session.sessionId && "bg-accent",
              )}
            >
              <p className="truncate font-medium">{session.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {formatTimestamp(session.createdAt)}
              </p>
            </button>
          ))}
          {sessions.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">No sessions yet</p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
