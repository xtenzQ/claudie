import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8080";
const POLL_INTERVAL_MS = 1000;
const POLL_TIMEOUT_MS = 30 * 60 * 1000;

const OptionSchema = z.object({
  label: z.string(),
  description: z.string(),
});

const QuestionSchema = z.object({
  question: z.string(),
  header: z.string(),
  options: z.array(OptionSchema).min(2).max(4),
  multiSelect: z.boolean(),
});

const AskUserQuestionInputSchema = {
  questions: z.array(QuestionSchema).min(1).max(4),
};

interface QuestionOption {
  label: string;
  description: string;
}

interface Question {
  question: string;
  header: string;
  options: QuestionOption[];
  multiSelect: boolean;
}

interface CreateQuestionRequest {
  questions: Question[];
}

interface QuestionResponse {
  id: string;
  status: "PENDING" | "ANSWERED" | "DECLINED";
  answers?: Record<string, string[]>;
}

export async function createQuestion(request: CreateQuestionRequest): Promise<QuestionResponse> {
  const response = await fetch(`${BACKEND_URL}/api/questions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`Failed to create question: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<QuestionResponse>;
}

export async function pollForAnswer(questionId: string): Promise<QuestionResponse> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const response = await fetch(`${BACKEND_URL}/api/questions/${questionId}`);

    if (!response.ok) {
      throw new Error(`Failed to poll question: ${response.status} ${response.statusText}`);
    }

    const questionResponse = (await response.json()) as QuestionResponse;

    if (questionResponse.status === "ANSWERED") {
      return questionResponse;
    }

    if (questionResponse.status === "DECLINED") {
      return questionResponse;
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  throw new Error("Timed out waiting for user response");
}

const server = new McpServer({
  name: "claudie-mcp-server",
  version: "0.1.0",
});

server.tool("ask_user_question", AskUserQuestionInputSchema, async ({ questions }) => {
  const createdQuestion = await createQuestion({ questions });

  const result = await pollForAnswer(createdQuestion.id);

  if (result.status === "DECLINED") {
    return {
      content: [{ type: "text" as const, text: "The user declined to answer the question." }],
    };
  }

  return {
    content: [{ type: "text" as const, text: JSON.stringify(result.answers) }],
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

if (process.env.NODE_ENV !== "test") {
  main();
}
