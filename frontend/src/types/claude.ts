export interface ContentBlock {
  type: "text" | "tool_use" | "tool_result";
  text?: string;
  id?: string;
  name?: string;
  input?: Record<string, unknown>;
}

export interface Delta {
  type: string;
  text?: string;
  partial_json?: string;
  stop_reason?: string;
}

export interface StreamEvent {
  type: string;
  index?: number;
  content_block?: ContentBlock;
  delta?: Delta;
  message?: AssistantMessage;
}

export interface AssistantMessage {
  id: string;
  type: string;
  role: string;
  content: ContentBlock[];
  model: string;
  stop_reason: string | null;
  stop_sequence: string | null;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
}

export interface ClaudeStreamLine {
  type: string;
  subtype?: string;
  session_id?: string;
  event?: StreamEvent;
  result?: {
    total_cost_usd?: number;
    duration_ms?: number;
    is_error?: boolean;
  };
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface SessionInfo {
  sessionId: string;
  title: string;
  createdAt: string;
}

export interface WsChatMessage {
  action: "chat";
  prompt: string;
  sessionId?: string;
}

export interface WsWorkflowMessage {
  action: "workflow";
  workflow: string;
  uploadedFilePath: string;
}

export interface WsCancelMessage {
  action: "cancel";
}

export type WsOutgoingMessage = WsChatMessage | WsWorkflowMessage | WsCancelMessage;

export interface QuestionOption {
  label: string;
  description: string;
}

export interface QuestionItem {
  question: string;
  header: string;
  options: QuestionOption[];
  multiSelect: boolean;
}

export interface PendingQuestion {
  questionId: string;
  questions: QuestionItem[];
}

export interface AgentFile {
  type: string;
  name: string;
  description: string | null;
  allowedTools: string[] | null;
  model: string | null;
  content: string;
}
