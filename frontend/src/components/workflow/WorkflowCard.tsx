import type { AgentFile } from "@/types/claude";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";

interface WorkflowCardProps {
  agent: AgentFile;
  onRun: (name: string) => void;
}

export function WorkflowCard({ agent, onRun }: WorkflowCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {agent.name}
          {agent.model && (
            <Badge variant="outline" className="text-xs font-normal">
              {agent.model}
            </Badge>
          )}
        </CardTitle>
        {agent.description && <CardDescription>{agent.description}</CardDescription>}
      </CardHeader>
      {agent.allowedTools && agent.allowedTools.length > 0 && (
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {agent.allowedTools.map((tool) => (
              <Badge key={tool} variant="secondary" className="text-xs">
                {tool}
              </Badge>
            ))}
          </div>
        </CardContent>
      )}
      <CardFooter>
        <Button size="sm" onClick={() => onRun(agent.name)}>
          <Play className="h-3.5 w-3.5" />
          Run
        </Button>
      </CardFooter>
    </Card>
  );
}
