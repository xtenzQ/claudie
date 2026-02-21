import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createAgent, updateAgent } from "@/services/api";
import type { AgentFile } from "@/types/claude";

interface AgentEditorProps {
  type: string;
  agent: AgentFile | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function AgentEditor({ type, agent, isOpen, onClose, onSave }: AgentEditorProps) {
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const isCreateMode = agent === null;

  useEffect(() => {
    if (isOpen) {
      setName(agent?.name ?? "");
      setContent(agent?.content ?? "");
    }
  }, [isOpen, agent]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (isCreateMode) {
        await createAgent(type, name, content);
      } else {
        await updateAgent(type, agent.name, content);
      }
      onSave();
    } finally {
      setIsSaving(false);
    }
  };

  const isSaveDisabled = isSaving || !name.trim() || !content.trim();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isCreateMode ? "Create" : "Edit"} Agent</DialogTitle>
          <DialogDescription>
            {isCreateMode
              ? "Create a new agent file with markdown content and frontmatter."
              : `Editing "${agent.name}".`}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <Input
            placeholder="Agent name (e.g. my-agent.md)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={!isCreateMode}
          />
          <Textarea
            placeholder="Paste your .md content here (including frontmatter)..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[300px] font-mono text-sm"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaveDisabled}>
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
