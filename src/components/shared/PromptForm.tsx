"use client";

import { useState, useEffect } from "react";
import { Prompt, Project } from "@/generated/prisma";
import Modal from "../ui/Modal";
import ColorPicker from "../ui/ColorPicker";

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
  const [contentJsonPrompt, setContentJsonPrompt] = useState<string | null>(null);
  const [projectId, setProjectId] = useState("");
  const [highlightColor, setHighlightColor] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState(false);

  useEffect(() => {
    if (prompt) {
      setTitle(prompt.title);
      setContentRegularPrompt(prompt.contentRegularPrompt);
      setContentJsonPrompt(prompt.contentJsonPrompt);
      setProjectId(prompt.projectId);
      setHighlightColor(prompt.highlightColor);
    } else {
      setTitle("");
      setContentRegularPrompt("");
      setContentJsonPrompt(null);
      setProjectId(selectedProjectId || (projects[0]?.id || ""));
      setHighlightColor(null);
    }
  }, [prompt, isOpen, projects, selectedProjectId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !contentRegularPrompt.trim() || !projectId) return;
    onSubmit({
      title: title.trim(),
      contentRegularPrompt: contentRegularPrompt.trim(),
      contentJsonPrompt,
      projectId,
      highlightColor,
    });
    onClose();
  };

  const handleConvertToJson = async () => {
    if (!contentRegularPrompt.trim()) return;
    
    setIsConverting(true);
    try {
      const response = await fetch("/api/convert-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: contentRegularPrompt }),
      });
      
      if (response.ok) {
        const data = await response.json();
        setContentJsonPrompt(data.jsonPrompt);
      }
    } catch (error) {
      console.error("Failed to convert prompt:", error);
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={prompt ? "Edit Prompt" : "Create Prompt"}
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
            Project
          </label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="input"
          >
            <option value="">Select a project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            Regular Prompt
          </label>
          <textarea
            value={contentRegularPrompt}
            onChange={(e) => setContentRegularPrompt(e.target.value)}
            className="textarea"
            placeholder="Enter your prompt text"
            rows={4}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium text-text-primary">
              JSON Prompt (AI Converted)
            </label>
            <button
              type="button"
              onClick={handleConvertToJson}
              disabled={isConverting || !contentRegularPrompt.trim()}
              className="btn btn-secondary text-xs py-1 px-2 disabled:opacity-50"
            >
              {isConverting ? "Converting..." : "Convert to JSON"}
            </button>
          </div>
          <textarea
            value={contentJsonPrompt || ""}
            onChange={(e) => setContentJsonPrompt(e.target.value || null)}
            className="textarea font-mono text-xs"
            placeholder="JSON format will appear here after conversion"
            rows={4}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-2">
            Highlight Color
          </label>
          <ColorPicker value={highlightColor} onChange={setHighlightColor} />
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
