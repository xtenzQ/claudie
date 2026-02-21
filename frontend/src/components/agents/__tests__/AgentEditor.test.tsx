import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AgentEditor } from "../AgentEditor";
import type { AgentFile } from "@/types/claude";

vi.mock("@/services/api", () => ({
  createAgent: vi.fn().mockResolvedValue({
    type: "agent",
    name: "new.md",
    description: null,
    allowedTools: null,
    model: null,
    content: "# New",
  }),
  updateAgent: vi.fn().mockResolvedValue({
    type: "agent",
    name: "existing.md",
    description: null,
    allowedTools: null,
    model: null,
    content: "# Updated",
  }),
}));

import { createAgent, updateAgent } from "@/services/api";

const existing: AgentFile = {
  type: "agent",
  name: "existing.md",
  description: "An existing agent",
  allowedTools: ["Read"],
  model: "claude-sonnet-4",
  content: "# Existing\nSome content",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AgentEditor", () => {
  describe("create mode", () => {
    it("shows Create Agent title", () => {
      render(
        <AgentEditor type="agent" agent={null} isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />,
      );
      expect(screen.getByText("Create Agent")).toBeInTheDocument();
    });

    it("renders empty name and content fields", () => {
      render(
        <AgentEditor type="agent" agent={null} isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />,
      );
      const nameInput = screen.getByPlaceholderText(/agent name/i) as HTMLInputElement;
      const contentArea = screen.getByPlaceholderText(
        /paste your .md content/i,
      ) as HTMLTextAreaElement;
      expect(nameInput.value).toBe("");
      expect(contentArea.value).toBe("");
    });

    it("allows editing the name field", async () => {
      const user = userEvent.setup();
      render(
        <AgentEditor type="agent" agent={null} isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />,
      );
      const nameInput = screen.getByPlaceholderText(/agent name/i);
      await user.type(nameInput, "my-agent.md");
      expect(nameInput).toHaveValue("my-agent.md");
    });

    it("disables Save when name is empty", async () => {
      const user = userEvent.setup();
      render(
        <AgentEditor type="agent" agent={null} isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />,
      );
      const contentArea = screen.getByPlaceholderText(/paste your .md content/i);
      await user.type(contentArea, "some content");
      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    });

    it("disables Save when content is empty", async () => {
      const user = userEvent.setup();
      render(
        <AgentEditor type="agent" agent={null} isOpen={true} onClose={vi.fn()} onSave={vi.fn()} />,
      );
      const nameInput = screen.getByPlaceholderText(/agent name/i);
      await user.type(nameInput, "my-agent.md");
      expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    });

    it("calls createAgent and onSave when Save is clicked", async () => {
      const user = userEvent.setup();
      const onSave = vi.fn();
      render(
        <AgentEditor type="agent" agent={null} isOpen={true} onClose={vi.fn()} onSave={onSave} />,
      );

      await user.type(screen.getByPlaceholderText(/agent name/i), "new.md");
      await user.type(screen.getByPlaceholderText(/paste your .md content/i), "# New");
      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() => {
        expect(createAgent).toHaveBeenCalledWith("agent", "new.md", "# New");
      });
      expect(onSave).toHaveBeenCalled();
    });

    it("calls onClose when Cancel is clicked", async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      render(
        <AgentEditor type="agent" agent={null} isOpen={true} onClose={onClose} onSave={vi.fn()} />,
      );
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      expect(onClose).toHaveBeenCalled();
    });
  });

  describe("edit mode", () => {
    it("shows Edit Agent title", () => {
      render(
        <AgentEditor
          type="agent"
          agent={existing}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />,
      );
      expect(screen.getByText("Edit Agent")).toBeInTheDocument();
    });

    it("populates name and content from agent", () => {
      render(
        <AgentEditor
          type="agent"
          agent={existing}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />,
      );
      const nameInput = screen.getByPlaceholderText(/agent name/i) as HTMLInputElement;
      const contentArea = screen.getByPlaceholderText(
        /paste your .md content/i,
      ) as HTMLTextAreaElement;
      expect(nameInput.value).toBe("existing.md");
      expect(contentArea.value).toBe("# Existing\nSome content");
    });

    it("disables name field in edit mode", () => {
      render(
        <AgentEditor
          type="agent"
          agent={existing}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />,
      );
      expect(screen.getByPlaceholderText(/agent name/i)).toBeDisabled();
    });

    it("calls updateAgent and onSave on save", async () => {
      const user = userEvent.setup();
      const onSave = vi.fn();
      render(
        <AgentEditor
          type="agent"
          agent={existing}
          isOpen={true}
          onClose={vi.fn()}
          onSave={onSave}
        />,
      );

      const contentArea = screen.getByPlaceholderText(/paste your .md content/i);
      await user.clear(contentArea);
      await user.type(contentArea, "# Updated");
      await user.click(screen.getByRole("button", { name: "Save" }));

      await waitFor(() => {
        expect(updateAgent).toHaveBeenCalledWith("agent", "existing.md", "# Updated");
      });
      expect(onSave).toHaveBeenCalled();
    });

    it("shows editing description with agent name", () => {
      render(
        <AgentEditor
          type="agent"
          agent={existing}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />,
      );
      expect(screen.getByText(/editing "existing.md"/i)).toBeInTheDocument();
    });
  });

  describe("dialog closed", () => {
    it("does not render content when isOpen is false", () => {
      render(
        <AgentEditor type="agent" agent={null} isOpen={false} onClose={vi.fn()} onSave={vi.fn()} />,
      );
      expect(screen.queryByText("Create Agent")).not.toBeInTheDocument();
    });
  });
});
