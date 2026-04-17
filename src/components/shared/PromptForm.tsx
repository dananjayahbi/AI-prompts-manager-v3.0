"use client";

import { useState, useEffect } from "react";
import { Prompt, Project } from "@/generated/prisma";
import Modal from "../ui/Modal";
import EmojiPicker from "../ui/EmojiPicker";
import { ListOrdered, Zap } from "lucide-react";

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
    isSeries?: boolean;
    allowedInFlow?: boolean;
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
  const [isSeries, setIsSeries] = useState(false);
  const [allowedInFlow, setAllowedInFlow] = useState(false);

  useEffect(() => {
    if (prompt) {
      setTitle(prompt.title);
      setHighlightColor(prompt.highlightColor);
      setIsSeries(prompt.isSeries);
      setAllowedInFlow(prompt.allowedInFlow);
    } else {
      setTitle("");
      setHighlightColor(null);
      setIsSeries(false);
      setAllowedInFlow(false);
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
      isSeries: isSeries || undefined,
      allowedInFlow,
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

        {/* Series Toggle - only show for new prompts */}
        {!prompt && (
          <div>
            <button
              type="button"
              onClick={() => setIsSeries(!isSeries)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all text-sm w-full ${
                isSeries
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-text-muted hover:border-accent/50"
              }`}
            >
              <ListOrdered className="w-4 h-4" />
              <span className="font-medium">Prompt Series</span>
              <span className="text-xs ml-auto">
                {isSeries ? "ON" : "OFF"}
              </span>
            </button>
            {isSeries && (
              <p className="text-xs text-text-muted mt-1">
                Creates an empty series. Add items after creation.
              </p>
            )}
          </div>
        )}

        {/* Allow in Flow Toggle - shown for all prompts */}
        <div>
          <button
            type="button"
            onClick={() => setAllowedInFlow(!allowedInFlow)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all text-sm w-full ${
              allowedInFlow
                ? "border-amber-500 bg-amber-500/10 text-amber-400"
                : "border-border text-text-muted hover:border-amber-500/50"
            }`}
          >
            <Zap className="w-4 h-4" />
            <span className="font-medium">Allow in Flow Tool</span>
            <span className="text-xs ml-auto">
              {allowedInFlow ? "ON" : "OFF"}
            </span>
          </button>
          <p className="text-xs text-text-muted mt-1">
            When enabled, this prompt can be fetched by the Advanced Flow desktop tool.
          </p>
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
