import { useCallback, useEffect, useRef, useState } from "react";
import type { ClaudeStreamLine, PendingQuestion, WsOutgoingMessage } from "@/types/claude";

export type ConnectionStatus = "connecting" | "connected" | "disconnected";

interface UseClaudeWebSocketOptions {
  onTextDelta?: (text: string) => void;
  onSessionId?: (sessionId: string) => void;
  onStreamStart?: () => void;
  onStreamEnd?: (cost?: number, durationMs?: number) => void;
  onQuestion?: (question: PendingQuestion) => void;
  onError?: (error: string) => void;
}

export function useClaudeWebSocket(options: UseClaudeWebSocketOptions = {}) {
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [isStreaming, setIsStreaming] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const wsUrl = `ws://${window.location.hostname}:8080/ws/claude`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    setStatus("connecting");

    ws.onopen = () => {
      setStatus("connected");
    };

    ws.onmessage = (event) => {
      try {
        const line: ClaudeStreamLine = JSON.parse(event.data);

        if (line.type === "system" && line.subtype === "init" && line.session_id) {
          setIsStreaming(true);
          optionsRef.current.onStreamStart?.();
          optionsRef.current.onSessionId?.(line.session_id);
          return;
        }

        if (
          line.type === "content_block_delta" &&
          line.event?.delta?.type === "text_delta" &&
          line.event?.delta?.text
        ) {
          optionsRef.current.onTextDelta?.(line.event.delta.text);
          return;
        }

        if (line.type === "stream_event" && line.event) {
          const evt = line.event;
          if (
            evt.type === "content_block_delta" &&
            evt.delta?.type === "text_delta" &&
            evt.delta?.text
          ) {
            optionsRef.current.onTextDelta?.(evt.delta.text);
          }
          return;
        }

        if (line.type === "result") {
          optionsRef.current.onStreamEnd?.(line.result?.total_cost_usd, line.result?.duration_ms);
          return;
        }

        if (line.type === "question") {
          const msg = event.data;
          const parsed = JSON.parse(msg);
          optionsRef.current.onQuestion?.({
            questionId: parsed.questionId,
            questions: parsed.questions,
          });
          return;
        }

        if (line.type === "done") {
          setIsStreaming(false);
          return;
        }

        if (line.type === "error") {
          setIsStreaming(false);
          const parsed = JSON.parse(event.data);
          optionsRef.current.onError?.(parsed.message ?? "Unknown error");
          return;
        }
      } catch {
        // non-JSON line, ignore
      }
    };

    ws.onclose = () => {
      setStatus("disconnected");
      setIsStreaming(false);
      wsRef.current = null;
      reconnectTimeoutRef.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, []);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    wsRef.current?.close();
    wsRef.current = null;
    setStatus("disconnected");
    setIsStreaming(false);
  }, []);

  const send = useCallback((message: WsOutgoingMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  const cancel = useCallback(() => {
    send({ action: "cancel" });
    setIsStreaming(false);
  }, [send]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      wsRef.current?.close();
    };
  }, [connect]);

  return {
    status,
    isStreaming,
    send,
    cancel,
    connect,
    disconnect,
  };
}
