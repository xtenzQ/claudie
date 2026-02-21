import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuestionPrompt } from "../QuestionPrompt";
import type { PendingQuestion } from "@/types/claude";

vi.mock("@/services/api", () => ({
  answerQuestion: vi.fn().mockResolvedValue(undefined),
  declineQuestion: vi.fn().mockResolvedValue(undefined),
}));

import { answerQuestion, declineQuestion } from "@/services/api";

function makeQuestion(overrides: Partial<PendingQuestion> = {}): PendingQuestion {
  return {
    questionId: "q-1",
    questions: [
      {
        question: "Which option do you prefer?",
        header: "Preferences",
        options: [
          { label: "Option A", description: "First option" },
          { label: "Option B", description: "Second option" },
        ],
        multiSelect: false,
      },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("QuestionPrompt", () => {
  it("renders the question title", () => {
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);
    expect(screen.getByText("Claude has a question")).toBeInTheDocument();
  });

  it("renders question text", () => {
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);
    expect(screen.getByText("Which option do you prefer?")).toBeInTheDocument();
  });

  it("renders all option labels", () => {
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);
    expect(screen.getByText("Option A")).toBeInTheDocument();
    expect(screen.getByText("Option B")).toBeInTheDocument();
  });

  it("renders option descriptions", () => {
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);
    expect(screen.getByText("First option")).toBeInTheDocument();
    expect(screen.getByText("Second option")).toBeInTheDocument();
  });

  it("renders Submit and Decline buttons", () => {
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);
    expect(screen.getByRole("button", { name: /submit/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /decline/i })).toBeInTheDocument();
  });

  it("submit button is disabled initially when nothing is selected", () => {
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);
    expect(screen.getByRole("button", { name: /submit/i })).toBeDisabled();
  });

  it("enables submit after selecting an option", async () => {
    const user = userEvent.setup();
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);

    await user.click(screen.getByText("Option A"));

    expect(screen.getByRole("button", { name: /submit/i })).toBeEnabled();
  });

  it("calls answerQuestion and onAnswered on submit", async () => {
    const user = userEvent.setup();
    const onAnswered = vi.fn();
    render(<QuestionPrompt question={makeQuestion()} onAnswered={onAnswered} />);

    await user.click(screen.getByText("Option A"));
    await user.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(answerQuestion).toHaveBeenCalledWith("q-1", { "0": "Option A" });
    });
    expect(onAnswered).toHaveBeenCalled();
  });

  it("shows answered status after submit", async () => {
    const user = userEvent.setup();
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);

    await user.click(screen.getByText("Option B"));
    await user.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(screen.getByText("Question Answered")).toBeInTheDocument();
    });
  });

  it("calls declineQuestion and onAnswered on decline", async () => {
    const user = userEvent.setup();
    const onAnswered = vi.fn();
    render(<QuestionPrompt question={makeQuestion()} onAnswered={onAnswered} />);

    await user.click(screen.getByRole("button", { name: /decline/i }));

    await waitFor(() => {
      expect(declineQuestion).toHaveBeenCalledWith("q-1");
    });
    expect(onAnswered).toHaveBeenCalled();
  });

  it("shows declined status after decline", async () => {
    const user = userEvent.setup();
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /decline/i }));

    await waitFor(() => {
      expect(screen.getByText("Question Declined")).toBeInTheDocument();
    });
  });

  it("hides buttons after resolution", async () => {
    const user = userEvent.setup();
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);

    await user.click(screen.getByText("Option A"));
    await user.click(screen.getByRole("button", { name: /submit/i }));

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /submit/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /decline/i })).not.toBeInTheDocument();
    });
  });

  it("renders Other option", () => {
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);
    expect(screen.getByText("Other")).toBeInTheDocument();
  });

  it("toggles selection off when clicking same option again", async () => {
    const user = userEvent.setup();
    render(<QuestionPrompt question={makeQuestion()} onAnswered={vi.fn()} />);

    await user.click(screen.getByText("Option A"));
    expect(screen.getByRole("button", { name: /submit/i })).toBeEnabled();

    await user.click(screen.getByText("Option A"));
    expect(screen.getByRole("button", { name: /submit/i })).toBeDisabled();
  });
});
