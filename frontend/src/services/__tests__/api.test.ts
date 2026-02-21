import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  fetchSessions,
  registerSession,
  fetchMessages,
  saveMessage,
  fetchAgents,
  getAgent,
  createAgent,
  updateAgent,
  deleteAgent,
  uploadWorkflowFile,
  importZip,
  answerQuestion,
  declineQuestion,
} from "../api";

const API_BASE = `http://${window.location.hostname}:8080`;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function textResponse(body: string, status = 200) {
  return new Response(body, {
    status,
    headers: { "content-type": "text/plain" },
  });
}

beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchSessions", () => {
  it("returns sessions from the API", async () => {
    const sessions = [{ sessionId: "s1", title: "test", createdAt: "2025-01-01T00:00:00Z" }];
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(sessions));

    const result = await fetchSessions();

    expect(fetch).toHaveBeenCalledWith(`${API_BASE}/api/chat/sessions`, undefined);
    expect(result).toEqual(sessions);
  });

  it("throws on non-ok response", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("Not Found", 404));

    await expect(fetchSessions()).rejects.toThrow("Not Found");
  });
});

describe("registerSession", () => {
  it("sends POST with session data", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("", 200));

    await registerSession("s1", "My Chat");

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE}/api/chat/sessions`);
    expect(options?.method).toBe("POST");
    const body = JSON.parse(options?.body as string);
    expect(body.sessionId).toBe("s1");
    expect(body.title).toBe("My Chat");
    expect(body.createdAt).toBeDefined();
  });
});

describe("fetchMessages", () => {
  it("returns messages for a session", async () => {
    const messages = [
      { role: "user", content: "Hello", timestamp: 1000 },
      { role: "assistant", content: "Hi", timestamp: 2000 },
    ];
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(messages));

    const result = await fetchMessages("sess-1");

    expect(fetch).toHaveBeenCalledWith(`${API_BASE}/api/chat/sessions/sess-1/messages`, undefined);
    expect(result).toEqual(messages);
  });
});

describe("saveMessage", () => {
  it("sends POST with message data", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("", 200));

    await saveMessage("sess-1", "user", "Hello", 1000);

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE}/api/chat/sessions/sess-1/messages`);
    expect(options?.method).toBe("POST");
    const body = JSON.parse(options?.body as string);
    expect(body).toEqual({ role: "user", content: "Hello", timestamp: 1000 });
  });
});

describe("fetchAgents", () => {
  it("fetches agents by type", async () => {
    const agents = [{ type: "agent", name: "a.md", content: "hello" }];
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(agents));

    const result = await fetchAgents("agent");

    expect(fetch).toHaveBeenCalledWith(`${API_BASE}/api/agents?type=agent`, undefined);
    expect(result).toEqual(agents);
  });
});

describe("getAgent", () => {
  it("fetches a single agent by type and name", async () => {
    const agent = { type: "agent", name: "a.md", content: "hello" };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(agent));

    const result = await getAgent("agent", "a.md");

    expect(fetch).toHaveBeenCalledWith(`${API_BASE}/api/agents/agent/a.md`, undefined);
    expect(result).toEqual(agent);
  });
});

describe("createAgent", () => {
  it("sends POST to create an agent", async () => {
    const created = { type: "agent", name: "new.md", content: "# New" };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(created));

    const result = await createAgent("agent", "new.md", "# New");

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE}/api/agents/agent`);
    expect(options?.method).toBe("POST");
    expect(JSON.parse(options?.body as string)).toEqual({ name: "new.md", content: "# New" });
    expect(result).toEqual(created);
  });
});

describe("updateAgent", () => {
  it("sends PUT to update an agent", async () => {
    const updated = { type: "agent", name: "a.md", content: "# Updated" };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(updated));

    const result = await updateAgent("agent", "a.md", "# Updated");

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE}/api/agents/agent/a.md`);
    expect(options?.method).toBe("PUT");
    expect(JSON.parse(options?.body as string)).toEqual({ content: "# Updated" });
    expect(result).toEqual(updated);
  });
});

describe("deleteAgent", () => {
  it("sends DELETE request", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("", 200));

    await deleteAgent("agent", "a.md");

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE}/api/agents/agent/a.md`);
    expect(options?.method).toBe("DELETE");
  });
});

describe("uploadWorkflowFile", () => {
  it("sends multipart form data", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ filePath: "/tmp/file.txt" }));

    const file = new File(["content"], "test.txt", { type: "text/plain" });
    const result = await uploadWorkflowFile(file);

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE}/api/workflow/upload`);
    expect(options?.method).toBe("POST");
    expect(options?.body).toBeInstanceOf(FormData);
    expect(result).toEqual({ filePath: "/tmp/file.txt" });
  });
});

describe("importZip", () => {
  it("sends zip file and returns imported list", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse({ imported: ["a.md", "b.md"] }));

    const file = new File(["zip"], "agents.zip", { type: "application/zip" });
    const result = await importZip(file);

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE}/api/agents/import`);
    expect(options?.method).toBe("POST");
    expect(result).toEqual({ imported: ["a.md", "b.md"] });
  });
});

describe("answerQuestion", () => {
  it("sends answers to a question", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("", 200));

    await answerQuestion("q1", { "0": "Yes" });

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE}/api/questions/q1/answer`);
    expect(options?.method).toBe("POST");
    expect(JSON.parse(options?.body as string)).toEqual({ answers: { "0": "Yes" } });
  });
});

describe("declineQuestion", () => {
  it("sends decline request", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("", 200));

    await declineQuestion("q1");

    const [url, options] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe(`${API_BASE}/api/questions/q1/decline`);
    expect(options?.method).toBe("POST");
  });
});

describe("error handling", () => {
  it("includes error text from response body", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("Bad input data", 400));

    await expect(fetchSessions()).rejects.toThrow("Bad input data");
  });

  it("falls back to status code when body is empty", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(textResponse("", 500));

    await expect(fetchSessions()).rejects.toThrow("Request failed: 500");
  });
});
