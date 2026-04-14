"use client";

import { useState, useEffect } from "react";
import { Project } from "@/generated/prisma";
import Modal from "../ui/Modal";
import IconPicker from "../ui/IconPicker";
import EmojiPicker from "../ui/EmojiPicker";

interface ProjectFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; description: string; icon: string }) => void;
  project?: Project | null;
}

export default function ProjectForm({
  isOpen,
  onClose,
  onSubmit,
  project,
}: ProjectFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("Folder");

  useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description || "");
      setIcon(project.icon || "Folder");
    } else {
      setName("");
      setDescription("");
      setIcon("Folder");
    }
  }, [project, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), description: description.trim(), icon });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={project ? "Edit Project" : "Create Project"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            Icon
          </label>
          <IconPicker value={icon} onChange={setIcon} />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            Project Name
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input flex-1"
              placeholder="Enter project name"
            />
            <EmojiPicker
              onEmojiSelect={(emoji) => setName(name + emoji)}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            Description (Optional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="textarea"
            placeholder="Enter project description"
            rows={3}
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {project ? "Update" : "Create"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
