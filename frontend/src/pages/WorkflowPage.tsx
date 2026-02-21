import { useCallback, useEffect, useState } from "react";
import type { AgentFile } from "@/types/claude";
import { fetchAgents } from "@/services/api";
import { useClaudeWebSocket } from "@/hooks/useClaudeWebSocket";
import { WorkflowCard } from "@/components/workflow/WorkflowCard";
import { WorkflowRunPanel } from "@/components/workflow/WorkflowRunPanel";

export function WorkflowPage() {
  const [workflows, setWorkflows] = useState<AgentFile[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<string | null>(null);
  const [streamedOutput, setStreamedOutput] = useState("");

  const { isStreaming, send, cancel } = useClaudeWebSocket({
    onTextDelta: useCallback((text: string) => setStreamedOutput((prev) => prev + text), []),
    onStreamEnd: useCallback(() => {}, []),
  });

  useEffect(() => {
    fetchAgents("commands").then(setWorkflows);
  }, []);

  const handleRun = useCallback((name: string) => {
    setSelectedWorkflow(name);
    setStreamedOutput("");
  }, []);

  const handleExecute = useCallback(
    (filePath: string) => {
      if (!selectedWorkflow) return;
      setStreamedOutput("");
      send({
        action: "workflow",
        workflow: selectedWorkflow,
        uploadedFilePath: filePath,
      });
    },
    [selectedWorkflow, send],
  );

  const handleCancel = useCallback(() => {
    cancel();
  }, [cancel]);

  if (selectedWorkflow) {
    return (
      <div className="h-full flex flex-col">
        <div className="px-4 pt-2">
          <button
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setSelectedWorkflow(null)}
          >
            &larr; Back to workflows
          </button>
        </div>
        <div className="flex-1 min-h-0">
          <WorkflowRunPanel
            workflowName={selectedWorkflow}
            isStreaming={isStreaming}
            streamedText={streamedOutput}
            onRun={handleExecute}
            onCancel={handleCancel}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Workflows</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {workflows.map((workflow) => (
          <WorkflowCard key={workflow.name} agent={workflow} onRun={handleRun} />
        ))}
      </div>
      {workflows.length === 0 && (
        <p className="text-muted-foreground text-center mt-12">
          No workflows found. Add <code>.md</code> files to <code>.claude/commands/</code> to create
          workflows.
        </p>
      )}
    </div>
  );
}
