"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import * as LucideIcons from "lucide-react";
import { LucideIcon, GripVertical } from "lucide-react";
import { Project } from "@/generated/prisma";

// Helper to get icon component by name
const getIconComponent = (iconName: string | null): LucideIcon => {
  if (!iconName) return LucideIcons.Folder;
  const IconComponent = (LucideIcons as unknown as Record<string, LucideIcon>)[
    iconName
  ];
  return IconComponent || LucideIcons.Folder;
};

interface SortableProjectItemProps {
  project: Project;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
}

export default function SortableProjectItem({
  project,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
}: SortableProjectItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: project.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const IconComponent = getIconComponent(project.icon);

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group flex items-center gap-2 p-2.5 rounded-lg cursor-pointer transition-all ${
        isSelected
          ? "bg-accent text-white"
          : "hover:bg-secondary-bg text-text-primary"
      }`}
    >
      {/* Drag Handle */}
      <div
        {...attributes}
        {...listeners}
        className={`cursor-grab active:cursor-grabbing p-0.5 rounded ${
          isSelected
            ? "hover:bg-white/20 text-white/70"
            : "hover:bg-border text-text-muted"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="w-4 h-4" />
      </div>

      <IconComponent className="w-5 h-5 shrink-0" />
      <span className="flex-1 truncate text-sm font-medium">{project.name}</span>

      {/* Action Buttons */}
      <div
        className={`flex items-center gap-1 ${
          isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        } transition-opacity`}
      >
        <button
          onClick={onEdit}
          className={`p-1 rounded ${
            isSelected ? "hover:bg-white/20" : "hover:bg-border"
          }`}
          title="Edit Project"
        >
          <LucideIcons.Pencil className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={onDelete}
          className={`p-1 rounded ${
            isSelected
              ? "hover:bg-white/20 text-white"
              : "hover:bg-red-500/20 text-red-400"
          }`}
          title="Delete Project"
        >
          <LucideIcons.Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
