"use client";

import { useState, useEffect } from "react";
import { Prompt, Project } from "@/generated/prisma";
import Modal from "../ui/Modal";
import EmojiPicker from "../ui/EmojiPicker";

// Predefined color palette for prompt dots
const COLOR_PALETTE = [
  { name: "None", value: null },
  { name: "Red", value: "#ef4444" },
  { name: "Orange", value: "#f97316" },
  { name: "Amber", value: "#f59e0b" },
  { name: "Yellow", value: "#eab308" },
  { name: "Lime", value: "#84cc16" },
  { name: "Green", value: "#22c55e" },
  { name: "Emerald", value: "#10b981" },
  { name: "Teal", value: "#14b8a6" },
  { name: "Cyan", value: "#06b6d4" },
  { name: "Sky", value: "#0ea5e9" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Indigo", value: "#6366f1" },
  { name: "Violet", value: "#8b5cf6" },
  { name: "Purple", value: "#a855f7" },
  { name: "Fuchsia", value: "#d946ef" },
  { name: "Pink", value: "#ec4899" },
  { name: "Rose", value: "#f43f5e" },
];

interface PromptFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    contentRegularPrompt: string;
    projectId: string;
    highlightColor: string | null;
  }) => void;
  prompt?: Prompt | null;
  projects: Project[];
  selectedProjectId: string | null;
}

export default function PromptForm({
  isOpen,
  onClose,
  onSubmit,
  prompt,
  projects,
  selectedProjectId,
}: PromptFormProps) {
  const [title, setTitle] = useState("");
  const [highlightColor, setHighlightColor] = useState<string | null>(null);

  useEffect(() => {
    if (prompt) {
      setTitle(prompt.title);
      setHighlightColor(prompt.highlightColor);
    } else {
      setTitle("");
      setHighlightColor(null);
    }
  }, [prompt, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    const projectId = selectedProjectId || projects[0]?.id;
    if (!projectId) return;

    onSubmit({
      title: title.trim(),
      contentRegularPrompt: prompt?.contentRegularPrompt || "Enter your prompt content here...",
      projectId,
      highlightColor,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={prompt ? "Edit Prompt" : "New Prompt"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            Title
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input flex-1"
              placeholder="Enter prompt title"
              autoFocus
            />
            <EmojiPicker
              onEmojiSelect={(emoji) => setTitle(title + emoji)}
            />
          </div>
        </div>

        {/* Color Picker */}
        <div>
          <label className="block text-sm font-medium text-text-primary mb-2">
            Color Tag (Optional)
          </label>
          <div className="flex flex-wrap gap-2">
            {COLOR_PALETTE.map((color) => (
              <button
                key={color.name}
                type="button"
                onClick={() => setHighlightColor(color.value)}
                className={`w-7 h-7 rounded-full border-2 transition-all flex items-center justify-center ${
                  highlightColor === color.value
                    ? "border-white scale-110"
                    : "border-transparent hover:border-white/50"
                }`}
                style={{ backgroundColor: color.value || "#374151" }}
                title={color.name}
              >
                {color.value === null && (
                  <span className="text-xs text-text-muted">✕</span>
                )}
              </button>
            ))}
          </div>
          {highlightColor && (
            <p className="text-xs text-text-muted mt-2">
              Selected: {COLOR_PALETTE.find(c => c.value === highlightColor)?.name}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {prompt ? "Update" : "Create"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
