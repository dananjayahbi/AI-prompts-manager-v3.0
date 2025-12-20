"use client";

import { Prompt } from "@/generated/prisma";
import FavoriteButton from "../ui/FavoriteButton";
import { Pencil } from "lucide-react";

interface PromptsPanelProps {
  prompts: Prompt[];
  selectedPromptId: string | null;
  projectName: string;
  onSelectPrompt: (promptId: string) => void;
  onCreatePrompt: () => void;
  onDeletePrompt: (promptId: string) => void;
  onToggleFavorite: (promptId: string, isFavorite: boolean) => void;
  onEditPrompt?: (prompt: Prompt) => void;
}

export default function PromptsPanel({
  prompts,
  selectedPromptId,
  projectName,
  onSelectPrompt,
  onCreatePrompt,
  onDeletePrompt,
  onToggleFavorite,
  onEditPrompt,
}: PromptsPanelProps) {
  return (
    <aside className="w-64 h-screen bg-primary-bg border-r border-border flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-border">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text-primary truncate">
            {projectName}
          </h2>
          <button
            onClick={onCreatePrompt}
            className="p-1.5 hover:bg-secondary-bg rounded transition-colors"
            title="Add Prompt"
          >
            <svg
              className="w-4 h-4 text-text-muted hover:text-accent"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
          </button>
        </div>
        <p className="text-xs text-text-muted mt-1">
          {prompts.length} prompt{prompts.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Prompts List */}
      <div className="flex-1 overflow-y-auto">
        {prompts.length === 0 ? (
          <div className="p-4 text-center">
            <p className="text-sm text-text-muted mb-3">No prompts yet</p>
            <button
              onClick={onCreatePrompt}
              className="text-xs text-accent hover:text-accent-hover transition-colors"
            >
              + Add your first prompt
            </button>
          </div>
        ) : (
          <div className="py-1">
            {prompts.map((prompt) => (
              <div
                key={prompt.id}
                className={`group flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors ${
                  selectedPromptId === prompt.id
                    ? "bg-accent/20 border-l-2 border-accent"
                    : "hover:bg-secondary-bg border-l-2 border-transparent"
                }`}
                onClick={() => onSelectPrompt(prompt.id)}
              >
                {/* Highlight color indicator */}
                {prompt.highlightColor && (
                  <div
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: prompt.highlightColor }}
                  />
                )}
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary truncate">
                    {prompt.title}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {onEditPrompt && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditPrompt(prompt);
                      }}
                      className="p-1 rounded hover:bg-border transition-colors"
                      title="Edit prompt details"
                    >
                      <Pencil className="w-3.5 h-3.5 text-text-muted hover:text-text-primary" />
                    </button>
                  )}
                  <FavoriteButton
                    isFavorite={prompt.isFavorite}
                    onToggle={() => onToggleFavorite(prompt.id, !prompt.isFavorite)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
