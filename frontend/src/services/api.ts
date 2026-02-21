import type { AgentFile, SessionInfo } from "@/types/claude";

const API_BASE = `http://${window.location.hostname}:8080`;

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Request failed: ${response.status}`);
  }
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return response.json();
  }
  return response.text() as unknown as T;
}

export async function uploadWorkflowFile(file: File): Promise<{ filePath: string }> {
  const formData = new FormData();
  formData.append("file", file);
  return request<{ filePath: string }>("/api/workflow/upload", {
    method: "POST",
    body: formData,
  });
}

export async function fetchSessions(): Promise<SessionInfo[]> {
  return request<SessionInfo[]>("/api/chat/sessions");
}

export async function registerSession(sessionId: string, title: string): Promise<void> {
  await request<void>("/api/chat/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, title, createdAt: new Date().toISOString() }),
  });
}

export async function fetchAgents(type: string): Promise<AgentFile[]> {
  return request<AgentFile[]>(`/api/agents?type=${type}`);
}

export async function getAgent(type: string, name: string): Promise<AgentFile> {
  return request<AgentFile>(`/api/agents/${type}/${name}`);
}

export async function createAgent(type: string, name: string, content: string): Promise<AgentFile> {
  return request<AgentFile>(`/api/agents/${type}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, content }),
  });
}

export async function updateAgent(type: string, name: string, content: string): Promise<AgentFile> {
  return request<AgentFile>(`/api/agents/${type}/${name}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
}

export async function deleteAgent(type: string, name: string): Promise<void> {
  await request<void>(`/api/agents/${type}/${name}`, {
    method: "DELETE",
  });
}

export async function importZip(file: File): Promise<{ imported: string[] }> {
  const formData = new FormData();
  formData.append("file", file);
  return request<{ imported: string[] }>("/api/agents/import", {
    method: "POST",
    body: formData,
  });
}

export async function fetchMessages(
  sessionId: string,
): Promise<{ role: "user" | "assistant"; content: string; timestamp: number }[]> {
  return request<{ role: "user" | "assistant"; content: string; timestamp: number }[]>(
    `/api/chat/sessions/${sessionId}/messages`,
  );
}

export async function saveMessage(
  sessionId: string,
  role: "user" | "assistant",
  content: string,
  timestamp: number,
): Promise<void> {
  await request<void>(`/api/chat/sessions/${sessionId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role, content, timestamp }),
  });
}

export async function answerQuestion(id: string, answers: Record<string, string>): Promise<void> {
  await request<void>(`/api/questions/${id}/answer`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers }),
  });
}

export async function declineQuestion(id: string): Promise<void> {
  await request<void>(`/api/questions/${id}/decline`, {
    method: "POST",
  });
}
