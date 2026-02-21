import { useCallback, useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Plus, FileArchive } from "lucide-react";
import { fetchAgents, deleteAgent } from "@/services/api";
import type { AgentFile } from "@/types/claude";
import { AgentList } from "@/components/agents/AgentList";
import { AgentEditor } from "@/components/agents/AgentEditor";
import { ZipImport } from "@/components/agents/ZipImport";

export function AgentsPage() {
  const [activeTab, setActiveTab] = useState("commands");
  const [agents, setAgents] = useState<AgentFile[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<AgentFile | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isZipImportOpen, setIsZipImportOpen] = useState(false);

  const loadAgents = useCallback(async () => {
    const data = await fetchAgents(activeTab);
    setAgents(data);
  }, [activeTab]);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const handleEdit = (agent: AgentFile) => {
    setSelectedAgent(agent);
    setIsEditorOpen(true);
  };

  const handleCreate = () => {
    setSelectedAgent(null);
    setIsEditorOpen(true);
  };

  const handleDelete = async (name: string) => {
    await deleteAgent(activeTab, name);
    await loadAgents();
  };

  const handleEditorClose = () => {
    setIsEditorOpen(false);
    setSelectedAgent(null);
  };

  const handleEditorSave = () => {
    setIsEditorOpen(false);
    setSelectedAgent(null);
    loadAgents();
  };

  const handleZipImported = () => {
    setIsZipImportOpen(false);
    loadAgents();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3">
        <h2 className="text-lg font-semibold">Agents Management</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setIsZipImportOpen(true)}>
            <FileArchive />
            Import Zip
          </Button>
          <Button size="sm" onClick={handleCreate}>
            <Plus />
            New
          </Button>
        </div>
      </div>
      <Separator />
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden">
        <div className="px-4 pt-2">
          <TabsList>
            <TabsTrigger value="commands">Commands</TabsTrigger>
            <TabsTrigger value="agents">Agents</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="commands" className="overflow-auto p-4">
          <AgentList
            type="commands"
            agents={agents}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onRefresh={loadAgents}
          />
        </TabsContent>
        <TabsContent value="agents" className="overflow-auto p-4">
          <AgentList
            type="agents"
            agents={agents}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onRefresh={loadAgents}
          />
        </TabsContent>
      </Tabs>
      <AgentEditor
        type={activeTab}
        agent={selectedAgent}
        isOpen={isEditorOpen}
        onClose={handleEditorClose}
        onSave={handleEditorSave}
      />
      <ZipImport
        isOpen={isZipImportOpen}
        onClose={() => setIsZipImportOpen(false)}
        onImported={handleZipImported}
      />
    </div>
  );
}
