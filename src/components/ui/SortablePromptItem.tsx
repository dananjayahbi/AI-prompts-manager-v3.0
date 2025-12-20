"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil } from "lucide-react";
import { Prompt } from "@/generated/prisma";
import FavoriteButton from "./FavoriteButton";

interface SortablePromptItemProps {
  prompt: Prompt;
  isSelected: boolean;
  onSelect: () => void;
  onEdit?: (e: React.MouseEvent) => void;
  onToggleFavorite: () => void;
}

export default function SortablePromptItem({
  prompt,
  isSelected,
  onSelect,
  onEdit,
  onToggleFavorite,
}: SortablePromptItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: prompt.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors ${
        isSelected
          ? "bg-accent/20 border-l-2 border-accent"
          : "hover:bg-secondary-bg border-l-2 border-transparent"
      }`}
    >
      {/* Drag Handle */}
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-0.5 rounded hover:bg-border text-text-muted"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="w-3.5 h-3.5" />
      </div>

      {/* Highlight color indicator */}
      {prompt.highlightColor && (
        <div
          className="w-2 h-2 rounded-full shrink-0"
          style={{ backgroundColor: prompt.highlightColor }}
        />
      )}

      <div className="flex-1 min-w-0">
        <p className="text-sm text-text-primary truncate">{prompt.title}</p>
      </div>

      {/* Edit button - only on hover */}
      {onEdit && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit(e);
          }}
          className="p-1 rounded hover:bg-border transition-colors opacity-0 group-hover:opacity-100"
          title="Edit prompt details"
        >
          <Pencil className="w-3.5 h-3.5 text-text-muted hover:text-text-primary" />
        </button>
      )}

      {/* Favorite button - always visible when favorited, otherwise on hover */}
      <div
        className={`transition-opacity ${
          prompt.isFavorite ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      >
        <FavoriteButton
          isFavorite={prompt.isFavorite}
          onToggle={onToggleFavorite}
        />
      </div>
    </div>
  );
}
