"use client";

import { Prompt } from "@/generated/prisma";
import { PromptsPanelSkeleton } from "../ui/Skeleton";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import SortablePromptItem from "../ui/SortablePromptItem";

interface PromptsPanelProps {
  prompts: Prompt[];
  selectedPromptId: string | null;
  projectName: string;
  onSelectPrompt: (promptId: string) => void;
  onCreatePrompt: () => void;
  onDeletePrompt: (promptId: string) => void;
  onToggleFavorite: (promptId: string, isFavorite: boolean) => void;
  onEditPrompt?: (prompt: Prompt) => void;
  onPromptsReordered?: (prompts: Prompt[]) => void;
  isLoading?: boolean;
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
  onPromptsReordered,
  isLoading = false,
}: PromptsPanelProps) {
  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = prompts.findIndex((p) => p.id === active.id);
      const newIndex = prompts.findIndex((p) => p.id === over.id);

      const reorderedPrompts = arrayMove(prompts, oldIndex, newIndex);

      // Update local state immediately for smooth UX
      if (onPromptsReordered) {
        onPromptsReordered(reorderedPrompts);
      }

      // Persist to database
      try {
        await fetch("/api/reorder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "prompts",
            items: reorderedPrompts.map((p, index) => ({ id: p.id, order: index })),
          }),
        });
      } catch (error) {
        console.error("Failed to save prompt order:", error);
      }
    }
  };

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
        {isLoading ? (
          <PromptsPanelSkeleton />
        ) : prompts.length === 0 ? (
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
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={prompts.map((p) => p.id)}
                strategy={verticalListSortingStrategy}
              >
                {prompts.map((prompt) => (
                  <SortablePromptItem
                    key={prompt.id}
                    prompt={prompt}
                    isSelected={selectedPromptId === prompt.id}
                    onSelect={() => onSelectPrompt(prompt.id)}
                    onEdit={
                      onEditPrompt
                        ? (e) => {
                            e.stopPropagation();
                            onEditPrompt(prompt);
                          }
                        : undefined
                    }
                    onToggleFavorite={() =>
                      onToggleFavorite(prompt.id, !prompt.isFavorite)
                    }
                  />
                ))}
              </SortableContext>
            </DndContext>
          </div>
        )}
      </div>
    </aside>
  );
}
