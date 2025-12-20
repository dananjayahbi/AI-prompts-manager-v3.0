"use client";

import { useMemo } from "react";
import Editor from "@monaco-editor/react";

interface PromptEditorProps {
  content: string;
  onChange: (content: string) => void;
  isLoading: boolean;
  hasProject: boolean;
  hasPrompt: boolean;
}

// Helper to detect if content is JSON
function isJsonContent(content: string): boolean {
  if (!content || typeof content !== "string") return false;
  const trimmed = content.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return false;
  try {
    JSON.parse(trimmed);
    return true;
  } catch {
    return false;
  }
}

export default function PromptEditor({
  content,
  onChange,
  isLoading,
  hasProject,
  hasPrompt,
}: PromptEditorProps) {
  const isJson = useMemo(() => isJsonContent(content), [content]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-primary-bg">
        <div className="text-text-muted">Loading...</div>
      </div>
    );
  }

  if (!hasProject) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-primary-bg text-center p-8">
        <svg
          className="w-20 h-20 text-text-secondary mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
          />
        </svg>
        <h2 className="text-xl font-semibold text-text-primary mb-2">
          Welcome to AI Prompts Manager
        </h2>
        <p className="text-text-muted max-w-md">
          Select a project from the sidebar to view and manage your prompts, or create a new project to get started.
        </p>
      </div>
    );
  }

  if (!hasPrompt) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-primary-bg text-center p-8">
        <svg
          className="w-20 h-20 text-text-secondary mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <h2 className="text-xl font-semibold text-text-primary mb-2">
          Select a Prompt
        </h2>
        <p className="text-text-muted max-w-md">
          Choose a prompt from the list to view and edit, or click the + button to create a new prompt.
        </p>
      </div>
    );
  }

  const handleEditorChange = (value: string | undefined) => {
    if (value !== undefined) {
      onChange(value);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-primary-bg overflow-hidden">
      {isJson ? (
        <Editor
          height="100%"
          defaultLanguage="json"
          value={content}
          onChange={handleEditorChange}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            formatOnPaste: true,
            formatOnType: true,
            tabSize: 2,
            wordWrap: "on",
            padding: { top: 16, bottom: 16 },
          }}
        />
      ) : (
        <textarea
          value={content}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 w-full p-6 bg-primary-bg text-text-primary resize-none outline-none text-sm leading-relaxed font-mono"
          placeholder="Enter your prompt content here..."
          spellCheck={false}
        />
      )}
    </div>
  );
}
