"use client";

import { Prompt, Project } from "@/generated/prisma";
import FavoriteButton from "../ui/FavoriteButton";

interface PromptCardProps {
  prompt: Prompt & { project?: Project };
  onEdit: (prompt: Prompt) => void;
  onDelete: (promptId: string) => void;
  onToggleFavorite: (promptId: string, isFavorite: boolean) => void;
  showProject?: boolean;
}

export default function PromptCard({
  prompt,
  onEdit,
  onDelete,
  onToggleFavorite,
  showProject = false,
}: PromptCardProps) {
  const handleCopyRegular = () => {
    navigator.clipboard.writeText(prompt.contentRegularPrompt);
  };

  const handleCopyJson = () => {
    if (prompt.contentJsonPrompt) {
      navigator.clipboard.writeText(prompt.contentJsonPrompt);
    }
  };

  return (
    <div
      className="card group transition-all hover:border-accent"
      style={{
        borderLeftWidth: prompt.highlightColor ? "4px" : "1px",
        borderLeftColor: prompt.highlightColor || undefined,
      }}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <h3 className="text-base font-semibold text-text-primary">
            {prompt.title}
          </h3>
          {showProject && prompt.project && (
            <span className="text-xs text-text-muted bg-primary-bg px-2 py-0.5 rounded mt-1 inline-block">
              {prompt.project.name}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <FavoriteButton
            isFavorite={prompt.isFavorite}
            onToggle={() => onToggleFavorite(prompt.id, !prompt.isFavorite)}
          />
        </div>
      </div>

      <p className="text-sm text-text-muted line-clamp-2 mb-3">
        {prompt.contentRegularPrompt}
      </p>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyRegular}
            className="text-xs text-text-muted hover:text-accent transition-colors flex items-center gap-1"
            title="Copy Regular Prompt"
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            Copy
          </button>
          {prompt.contentJsonPrompt && (
            <button
              onClick={handleCopyJson}
              className="text-xs text-text-muted hover:text-accent transition-colors flex items-center gap-1"
              title="Copy JSON Prompt"
            >
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                />
              </svg>
              JSON
            </button>
          )}
        </div>

        <div className="hidden group-hover:flex items-center gap-2">
          <button
            onClick={() => onEdit(prompt)}
            className="text-xs text-text-muted hover:text-accent transition-colors"
          >
            Edit
          </button>
          <button
            onClick={() => onDelete(prompt.id)}
            className="text-xs text-text-muted hover:text-danger transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
