import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChatMessage } from "../ChatMessage";
import type { ChatMessage as ChatMessageType } from "@/types/claude";

function makeMessage(overrides: Partial<ChatMessageType> = {}): ChatMessageType {
  return {
    id: "msg-1",
    role: "user",
    content: "Hello there",
    timestamp: new Date("2025-06-15T10:30:00").getTime(),
    ...overrides,
  };
}

describe("ChatMessage", () => {
  it("renders user message content as plain text", () => {
    render(<ChatMessage message={makeMessage({ content: "Hi from user" })} />);
    expect(screen.getByText("Hi from user")).toBeInTheDocument();
  });

  it("renders assistant message content as markdown", () => {
    render(<ChatMessage message={makeMessage({ role: "assistant", content: "**bold text**" })} />);
    const bold = screen.getByText("bold text");
    expect(bold.tagName).toBe("STRONG");
  });

  it("displays formatted timestamp", () => {
    const ts = new Date("2025-06-15T14:05:00").getTime();
    const msg = makeMessage({ timestamp: ts });
    render(<ChatMessage message={msg} />);
    const timeEl = screen.getByText(
      new Date(msg.timestamp).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    );
    expect(timeEl).toBeInTheDocument();
  });

  it("applies right-aligned layout for user messages", () => {
    const { container } = render(<ChatMessage message={makeMessage({ role: "user" })} />);
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).toContain("justify-end");
  });

  it("applies left-aligned layout for assistant messages", () => {
    const { container } = render(<ChatMessage message={makeMessage({ role: "assistant" })} />);
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).toContain("justify-start");
  });

  it("renders user content in a paragraph, not markdown", () => {
    render(<ChatMessage message={makeMessage({ role: "user", content: "**not bold**" })} />);
    const el = screen.getByText("**not bold**");
    expect(el.tagName).toBe("P");
  });
});
