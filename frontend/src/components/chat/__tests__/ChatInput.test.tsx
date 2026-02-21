import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatInput } from "../ChatInput";

function renderChatInput(overrides: Partial<Parameters<typeof ChatInput>[0]> = {}) {
  const props = {
    onSend: vi.fn(),
    onCancel: vi.fn(),
    isStreaming: false,
    disabled: false,
    ...overrides,
  };
  render(<ChatInput {...props} />);
  return props;
}

describe("ChatInput", () => {
  it("renders a textarea with placeholder", () => {
    renderChatInput();
    expect(screen.getByPlaceholderText("Type a message...")).toBeInTheDocument();
  });

  it("renders a send button when not streaming", () => {
    renderChatInput();
    expect(screen.getByRole("button", { name: "Send message" })).toBeInTheDocument();
  });

  it("renders a cancel button when streaming", () => {
    renderChatInput({ isStreaming: true });
    expect(screen.getByRole("button", { name: "Cancel streaming" })).toBeInTheDocument();
  });

  it("calls onSend with trimmed text on send button click", async () => {
    const user = userEvent.setup();
    const props = renderChatInput();

    const textarea = screen.getByPlaceholderText("Type a message...");
    await user.type(textarea, "  hello world  ");
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(props.onSend).toHaveBeenCalledWith("hello world");
  });

  it("clears textarea after send", async () => {
    const user = userEvent.setup();
    renderChatInput();

    const textarea = screen.getByPlaceholderText("Type a message...") as HTMLTextAreaElement;
    await user.type(textarea, "hello");
    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(textarea.value).toBe("");
  });

  it("does not call onSend when textarea is empty", async () => {
    const user = userEvent.setup();
    const props = renderChatInput();

    await user.click(screen.getByRole("button", { name: "Send message" }));

    expect(props.onSend).not.toHaveBeenCalled();
  });

  it("sends on Enter key (without Shift)", async () => {
    const user = userEvent.setup();
    const props = renderChatInput();

    const textarea = screen.getByPlaceholderText("Type a message...");
    await user.type(textarea, "test message");
    await user.keyboard("{Enter}");

    expect(props.onSend).toHaveBeenCalledWith("test message");
  });

  it("does not send on Shift+Enter", async () => {
    const user = userEvent.setup();
    const props = renderChatInput();

    const textarea = screen.getByPlaceholderText("Type a message...");
    await user.type(textarea, "line one");
    await user.keyboard("{Shift>}{Enter}{/Shift}");

    expect(props.onSend).not.toHaveBeenCalled();
  });

  it("calls onCancel when cancel button is clicked", async () => {
    const user = userEvent.setup();
    const props = renderChatInput({ isStreaming: true });

    await user.click(screen.getByRole("button", { name: "Cancel streaming" }));

    expect(props.onCancel).toHaveBeenCalled();
  });

  it("disables textarea and send button when disabled", () => {
    renderChatInput({ disabled: true });

    expect(screen.getByPlaceholderText("Type a message...")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
  });

  it("does not send on Enter when disabled", async () => {
    const user = userEvent.setup();
    const props = renderChatInput({ disabled: true });

    const textarea = screen.getByPlaceholderText("Type a message...");
    await user.type(textarea, "test{Enter}");

    expect(props.onSend).not.toHaveBeenCalled();
  });

  it("does not send on Enter while streaming", async () => {
    const user = userEvent.setup();
    const props = renderChatInput({ isStreaming: true });

    const textarea = screen.getByPlaceholderText("Type a message...");
    await user.type(textarea, "test{Enter}");

    expect(props.onSend).not.toHaveBeenCalled();
  });
});
