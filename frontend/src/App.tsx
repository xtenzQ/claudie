import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChatPage } from "@/pages/ChatPage";
import { WorkflowPage } from "@/pages/WorkflowPage";
import { AgentsPage } from "@/pages/AgentsPage";
import { MessageSquare, Workflow, Bot } from "lucide-react";

export default function App() {
  return (
    <div className="h-screen flex flex-col bg-background text-foreground">
      <Tabs defaultValue="chat" className="flex flex-col flex-1 overflow-hidden">
        <div className="border-b px-4">
          <TabsList className="h-12">
            <TabsTrigger value="chat" className="gap-2">
              <MessageSquare className="h-4 w-4" />
              Chat
            </TabsTrigger>
            <TabsTrigger value="workflows" className="gap-2">
              <Workflow className="h-4 w-4" />
              Workflows
            </TabsTrigger>
            <TabsTrigger value="agents" className="gap-2">
              <Bot className="h-4 w-4" />
              Agents
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="chat" className="flex-1 overflow-hidden m-0">
          <ChatPage />
        </TabsContent>
        <TabsContent value="workflows" className="flex-1 overflow-hidden m-0">
          <WorkflowPage />
        </TabsContent>
        <TabsContent value="agents" className="flex-1 overflow-hidden m-0">
          <AgentsPage />
        </TabsContent>
      </Tabs>
    </div>
  );
}
