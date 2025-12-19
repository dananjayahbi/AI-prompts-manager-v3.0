"use client";

import { useState, useEffect } from "react";
import { Prompt, Project } from "@/generated/prisma";
import Modal from "../ui/Modal";

interface PromptFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    contentRegularPrompt: string;
    contentJsonPrompt: string | null;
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
  const [contentRegularPrompt, setContentRegularPrompt] = useState("");

  useEffect(() => {
    if (prompt) {
      setTitle(prompt.title);
      setContentRegularPrompt(prompt.contentRegularPrompt);
    } else {
      setTitle("");
      setContentRegularPrompt("");
    }
  }, [prompt, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    const projectId = selectedProjectId || projects[0]?.id;
    if (!projectId) return;

    onSubmit({
      title: title.trim(),
      contentRegularPrompt: contentRegularPrompt.trim() || "Enter your prompt content here...",
      contentJsonPrompt: null,
      projectId,
      highlightColor: null,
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
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input"
            placeholder="Enter prompt title"
            autoFocus
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            Initial Content (Optional)
          </label>
          <textarea
            value={contentRegularPrompt}
            onChange={(e) => setContentRegularPrompt(e.target.value)}
            className="textarea"
            placeholder="You can add content later in the editor..."
            rows={3}
          />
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
