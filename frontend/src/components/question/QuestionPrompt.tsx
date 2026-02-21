import { useState } from "react";
import type { PendingQuestion, QuestionItem } from "@/types/claude";
import { answerQuestion, declineQuestion } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  XCircle,
  Send,
  CircleDot,
  Square,
  CheckSquare,
  Circle,
  PenLine,
} from "lucide-react";

interface QuestionPromptProps {
  question: PendingQuestion;
  onAnswered: () => void;
}

type ResolvedStatus = "answered" | "declined" | null;

interface SingleSelectState {
  selectedIndex: number | null;
  otherText: string;
}

interface MultiSelectState {
  selectedIndices: Set<number>;
  otherSelected: boolean;
  otherText: string;
}

type SelectionState = SingleSelectState | MultiSelectState;

function isSingleSelect(state: SelectionState): state is SingleSelectState {
  return "selectedIndex" in state;
}

function isRecommended(label: string): boolean {
  return label.endsWith("(Recommended)");
}

function buildInitialSelections(questions: QuestionItem[]): SelectionState[] {
  return questions.map((q) =>
    q.multiSelect
      ? { selectedIndices: new Set<number>(), otherSelected: false, otherText: "" }
      : { selectedIndex: null, otherText: "" },
  );
}

function buildAnswers(
  questions: QuestionItem[],
  selections: SelectionState[],
): Record<string, string> {
  const answers: Record<string, string> = {};

  questions.forEach((q, idx) => {
    const state = selections[idx];
    const OTHER_LABEL = "Other";

    if (isSingleSelect(state)) {
      if (state.selectedIndex === null) return;
      const isOther = state.selectedIndex === q.options.length;
      const label = isOther
        ? `${OTHER_LABEL}: ${state.otherText}`
        : q.options[state.selectedIndex].label;
      answers[String(idx)] = label;
    } else {
      const labels: string[] = [];
      state.selectedIndices.forEach((i) => {
        labels.push(q.options[i].label);
      });
      if (state.otherSelected && state.otherText.trim()) {
        labels.push(`${OTHER_LABEL}: ${state.otherText}`);
      }
      if (labels.length === 0) return;
      answers[String(idx)] = JSON.stringify(labels);
    }
  });

  return answers;
}

function hasAnySelection(questions: QuestionItem[], selections: SelectionState[]): boolean {
  return questions.some((q, idx) => {
    const state = selections[idx];
    if (isSingleSelect(state)) {
      if (state.selectedIndex === null) return false;
      if (state.selectedIndex === q.options.length && !state.otherText.trim()) return false;
      return true;
    }
    if (state.otherSelected && state.otherText.trim()) return true;
    return state.selectedIndices.size > 0;
  });
}

function QuestionItemBlock({
  item,
  questionIndex,
  selection,
  onSelectionChange,
  disabled,
}: {
  item: QuestionItem;
  questionIndex: number;
  selection: SelectionState;
  onSelectionChange: (index: number, newState: SelectionState) => void;
  disabled: boolean;
}) {
  const otherIndex = item.options.length;

  function handleOptionClick(optionIndex: number) {
    if (disabled) return;

    if (isSingleSelect(selection)) {
      onSelectionChange(questionIndex, {
        ...selection,
        selectedIndex: selection.selectedIndex === optionIndex ? null : optionIndex,
      });
    } else {
      const next = new Set(selection.selectedIndices);
      if (next.has(optionIndex)) {
        next.delete(optionIndex);
      } else {
        next.add(optionIndex);
      }
      onSelectionChange(questionIndex, { ...selection, selectedIndices: next });
    }
  }

  function handleOtherClick() {
    if (disabled) return;

    if (isSingleSelect(selection)) {
      onSelectionChange(questionIndex, {
        ...selection,
        selectedIndex: selection.selectedIndex === otherIndex ? null : otherIndex,
      });
    } else {
      onSelectionChange(questionIndex, {
        ...selection,
        otherSelected: !selection.otherSelected,
      });
    }
  }

  function handleOtherTextChange(text: string) {
    if (disabled) return;
    onSelectionChange(questionIndex, { ...selection, otherText: text });
  }

  function isOptionSelected(optionIndex: number): boolean {
    if (isSingleSelect(selection)) return selection.selectedIndex === optionIndex;
    return selection.selectedIndices.has(optionIndex);
  }

  function isOtherSelected(): boolean {
    if (isSingleSelect(selection)) return selection.selectedIndex === otherIndex;
    return selection.otherSelected;
  }

  const SelectIcon = item.multiSelect ? CheckSquare : CircleDot;
  const UnselectIcon = item.multiSelect ? Square : Circle;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="text-xs font-medium">
          {item.header.slice(0, 12)}
        </Badge>
        <p className="text-sm font-medium text-foreground">{item.question}</p>
      </div>

      <div className="space-y-1.5 pl-1">
        {item.options.map((option, optIdx) => {
          const selected = isOptionSelected(optIdx);
          const recommended = isRecommended(option.label);

          return (
            <button
              key={optIdx}
              type="button"
              disabled={disabled}
              onClick={() => handleOptionClick(optIdx)}
              className={cn(
                "flex items-start gap-3 w-full rounded-lg border px-3 py-2.5 text-left transition-colors",
                selected
                  ? "border-primary/50 bg-primary/5"
                  : "border-border hover:border-muted-foreground/30 hover:bg-muted/50",
                disabled && "opacity-60 cursor-default",
              )}
            >
              <span className="mt-0.5 shrink-0">
                {selected ? (
                  <SelectIcon className="size-4 text-primary" />
                ) : (
                  <UnselectIcon className="size-4 text-muted-foreground" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <span
                  className={cn(
                    "text-sm font-medium",
                    recommended && "text-primary",
                    selected && "text-foreground",
                  )}
                >
                  {option.label}
                </span>
                {option.description && (
                  <p className="text-xs text-muted-foreground mt-0.5">{option.description}</p>
                )}
              </div>
              {recommended && (
                <Badge variant="default" className="shrink-0 text-[10px] mt-0.5">
                  Recommended
                </Badge>
              )}
            </button>
          );
        })}

        <button
          type="button"
          disabled={disabled}
          onClick={handleOtherClick}
          className={cn(
            "flex items-start gap-3 w-full rounded-lg border px-3 py-2.5 text-left transition-colors",
            isOtherSelected()
              ? "border-primary/50 bg-primary/5"
              : "border-border hover:border-muted-foreground/30 hover:bg-muted/50",
            disabled && "opacity-60 cursor-default",
          )}
        >
          <span className="mt-0.5 shrink-0">
            {isOtherSelected() ? (
              <SelectIcon className="size-4 text-primary" />
            ) : (
              <UnselectIcon className="size-4 text-muted-foreground" />
            )}
          </span>
          <div className="min-w-0 flex-1 flex items-center gap-2">
            <PenLine className="size-3.5 text-muted-foreground shrink-0" />
            <span className="text-sm text-muted-foreground">Other</span>
          </div>
        </button>

        {isOtherSelected() && (
          <div className="pl-7">
            <Input
              placeholder="Type your answer..."
              value={selection.otherText}
              onChange={(e) => handleOtherTextChange(e.target.value)}
              disabled={disabled}
              className="text-sm"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function QuestionPrompt({ question, onAnswered }: QuestionPromptProps) {
  const [selections, setSelections] = useState<SelectionState[]>(() =>
    buildInitialSelections(question.questions),
  );
  const [resolvedStatus, setResolvedStatus] = useState<ResolvedStatus>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isResolved = resolvedStatus !== null;

  function handleSelectionChange(index: number, newState: SelectionState) {
    setSelections((prev) => {
      const next = [...prev];
      next[index] = newState;
      return next;
    });
  }

  async function handleSubmit() {
    if (isSubmitting || isResolved) return;
    const answers = buildAnswers(question.questions, selections);
    if (Object.keys(answers).length === 0) return;

    setIsSubmitting(true);
    try {
      await answerQuestion(question.questionId, answers);
      setResolvedStatus("answered");
      onAnswered();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDecline() {
    if (isSubmitting || isResolved) return;

    setIsSubmitting(true);
    try {
      await declineQuestion(question.questionId);
      setResolvedStatus("declined");
      onAnswered();
    } finally {
      setIsSubmitting(false);
    }
  }

  const canSubmit = !isSubmitting && !isResolved && hasAnySelection(question.questions, selections);

  return (
    <Card className={cn("w-full transition-opacity", isResolved && "opacity-60")}>
      <CardHeader className="pb-0">
        <CardTitle className="flex items-center gap-2 text-base">
          {isResolved ? (
            resolvedStatus === "answered" ? (
              <>
                <CheckCircle2 className="size-5 text-green-500" />
                Question Answered
              </>
            ) : (
              <>
                <XCircle className="size-5 text-muted-foreground" />
                Question Declined
              </>
            )
          ) : (
            "Claude has a question"
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {question.questions.map((item, idx) => (
          <div key={idx}>
            {idx > 0 && <Separator className="mb-4" />}
            <QuestionItemBlock
              item={item}
              questionIndex={idx}
              selection={selections[idx]}
              onSelectionChange={handleSelectionChange}
              disabled={isResolved}
            />
          </div>
        ))}
      </CardContent>

      {!isResolved && (
        <CardFooter className="gap-2">
          <Button onClick={handleSubmit} disabled={!canSubmit} size="sm">
            <Send className="size-4" />
            Submit
          </Button>
          <Button variant="ghost" onClick={handleDecline} disabled={isSubmitting} size="sm">
            <XCircle className="size-4" />
            Decline
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
