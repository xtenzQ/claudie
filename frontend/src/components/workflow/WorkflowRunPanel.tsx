import { useCallback, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { WorkflowOutput } from "@/components/workflow/WorkflowOutput";
import { uploadWorkflowFile } from "@/services/api";
import { Upload, Play, Square, FileText } from "lucide-react";

interface WorkflowRunPanelProps {
  workflowName: string;
  isStreaming: boolean;
  streamedText: string;
  onRun: (filePath: string) => void;
  onCancel: () => void;
}

export function WorkflowRunPanel({
  workflowName,
  isStreaming,
  streamedText,
  onRun,
  onCancel,
}: WorkflowRunPanelProps) {
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFilePath, setUploadedFilePath] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setIsUploading(true);
    try {
      const { filePath } = await uploadWorkflowFile(file);
      setUploadedFileName(file.name);
      setUploadedFilePath(filePath);
    } finally {
      setIsUploading(false);
    }
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleRun = useCallback(() => {
    onRun(uploadedFilePath ?? "");
  }, [onRun, uploadedFilePath]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3">
        <h2 className="text-lg font-semibold">{workflowName}</h2>
      </div>
      <Separator />
      <div className="px-4 py-4 space-y-4">
        <div
          className={`relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 transition-colors cursor-pointer ${
            isDragging
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/25 hover:border-muted-foreground/50"
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {isUploading ? "Uploading..." : "Drop a file here or click to upload"}
          </p>
          <p className="text-xs text-muted-foreground/70">PDF, images</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/*"
            className="hidden"
            onChange={handleFileInputChange}
          />
        </div>
        {uploadedFileName && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="h-4 w-4" />
            <span className="truncate">{uploadedFileName}</span>
          </div>
        )}
        <div className="flex gap-2">
          <Button onClick={handleRun} disabled={isStreaming}>
            <Play className="h-3.5 w-3.5" />
            Run
          </Button>
          {isStreaming && (
            <Button variant="destructive" onClick={onCancel}>
              <Square className="h-3.5 w-3.5" />
              Cancel
            </Button>
          )}
        </div>
      </div>
      <Separator />
      <div className="flex-1 min-h-0">
        <WorkflowOutput text={streamedText} isStreaming={isStreaming} />
      </div>
    </div>
  );
}
