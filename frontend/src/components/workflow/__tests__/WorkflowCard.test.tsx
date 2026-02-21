import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WorkflowCard } from "../WorkflowCard";
import type { AgentFile } from "@/types/claude";

function makeAgent(overrides: Partial<AgentFile> = {}): AgentFile {
  return {
    type: "workflow",
    name: "my-workflow",
    description: "A test workflow",
    allowedTools: null,
    model: null,
    content: "# Workflow",
    ...overrides,
  };
}

describe("WorkflowCard", () => {
  it("renders agent name", () => {
    render(<WorkflowCard agent={makeAgent()} onRun={vi.fn()} />);
    expect(screen.getByText("my-workflow")).toBeInTheDocument();
  });

  it("renders description when provided", () => {
    render(<WorkflowCard agent={makeAgent({ description: "Do stuff" })} onRun={vi.fn()} />);
    expect(screen.getByText("Do stuff")).toBeInTheDocument();
  });

  it("does not render description when null", () => {
    render(<WorkflowCard agent={makeAgent({ description: null })} onRun={vi.fn()} />);
    expect(screen.queryByText("A test workflow")).not.toBeInTheDocument();
  });

  it("renders model badge when model is set", () => {
    render(<WorkflowCard agent={makeAgent({ model: "claude-sonnet-4" })} onRun={vi.fn()} />);
    expect(screen.getByText("claude-sonnet-4")).toBeInTheDocument();
  });

  it("does not render model badge when model is null", () => {
    render(<WorkflowCard agent={makeAgent({ model: null })} onRun={vi.fn()} />);
    expect(screen.queryByText("claude-sonnet-4")).not.toBeInTheDocument();
  });

  it("renders allowed tools as badges", () => {
    render(
      <WorkflowCard
        agent={makeAgent({ allowedTools: ["Read", "Write", "Bash"] })}
        onRun={vi.fn()}
      />,
    );
    expect(screen.getByText("Read")).toBeInTheDocument();
    expect(screen.getByText("Write")).toBeInTheDocument();
    expect(screen.getByText("Bash")).toBeInTheDocument();
  });

  it("does not render tools section when allowedTools is null", () => {
    render(<WorkflowCard agent={makeAgent({ allowedTools: null })} onRun={vi.fn()} />);
    expect(screen.queryByText("Read")).not.toBeInTheDocument();
  });

  it("does not render tools section when allowedTools is empty", () => {
    render(<WorkflowCard agent={makeAgent({ allowedTools: [] })} onRun={vi.fn()} />);
    expect(screen.queryByText("Read")).not.toBeInTheDocument();
  });

  it("renders a Run button", () => {
    render(<WorkflowCard agent={makeAgent()} onRun={vi.fn()} />);
    expect(screen.getByRole("button", { name: /run/i })).toBeInTheDocument();
  });

  it("calls onRun with agent name when Run is clicked", async () => {
    const user = userEvent.setup();
    const onRun = vi.fn();
    render(<WorkflowCard agent={makeAgent({ name: "deploy" })} onRun={onRun} />);

    await user.click(screen.getByRole("button", { name: /run/i }));

    expect(onRun).toHaveBeenCalledWith("deploy");
  });
});
