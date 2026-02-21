import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createQuestion, pollForAnswer } from "../index.js";

const BACKEND_URL = "http://localhost:8080";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.spyOn(globalThis, "fetch").mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("createQuestion", () => {
  it("sends POST request with questions payload", async () => {
    const created = { id: "q-1", status: "PENDING" };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(created));

    const questions = [
      {
        question: "Proceed?",
        header: "Confirm",
        options: [
          { label: "Yes", description: "Confirm" },
          { label: "No", description: "Cancel" },
        ],
        multiSelect: false,
      },
    ];

    const result = await createQuestion({ questions });

    expect(fetch).toHaveBeenCalledWith(`${BACKEND_URL}/api/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions }),
    });
    expect(result).toEqual(created);
  });

  it("throws when server returns an error", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response("Server Error", { status: 500, statusText: "Internal Server Error" }),
    );

    await expect(
      createQuestion({
        questions: [
          {
            question: "Q?",
            header: "H",
            options: [
              { label: "A", description: "a" },
              { label: "B", description: "b" },
            ],
            multiSelect: false,
          },
        ],
      }),
    ).rejects.toThrow("Failed to create question: 500 Internal Server Error");
  });
});

describe("pollForAnswer", () => {
  it("returns immediately when question is already answered", async () => {
    const answered = { id: "q-1", status: "ANSWERED", answers: { "0": "Yes" } };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(answered));

    const result = await pollForAnswer("q-1");

    expect(result).toEqual(answered);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("returns immediately when question is declined", async () => {
    const declined = { id: "q-1", status: "DECLINED" };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(declined));

    const result = await pollForAnswer("q-1");

    expect(result).toEqual(declined);
  });

  it("polls until answer is received", async () => {
    const pending = { id: "q-1", status: "PENDING" };
    const answered = { id: "q-1", status: "ANSWERED", answers: { "0": "A" } };

    vi.mocked(fetch)
      .mockResolvedValueOnce(jsonResponse(pending))
      .mockResolvedValueOnce(jsonResponse(pending))
      .mockResolvedValueOnce(jsonResponse(answered));

    const resultPromise = pollForAnswer("q-1");

    const result = await resultPromise;
    expect(result).toEqual(answered);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("throws on poll fetch failure", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response("Not Found", { status: 404, statusText: "Not Found" }),
    );

    await expect(pollForAnswer("bad-id")).rejects.toThrow("Failed to poll question: 404 Not Found");
  });

  it("calls the correct polling URL", async () => {
    const answered = { id: "q-42", status: "ANSWERED", answers: {} };
    vi.mocked(fetch).mockResolvedValueOnce(jsonResponse(answered));

    await pollForAnswer("q-42");

    expect(fetch).toHaveBeenCalledWith(`${BACKEND_URL}/api/questions/q-42`);
  });
});
