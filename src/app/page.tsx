"use client";

import { useState, useEffect, useCallback } from "react";
import { Project, Prompt } from "@/generated/prisma";
import Sidebar from "@/components/layout/Sidebar";
import SearchInput from "@/components/ui/SearchInput";
import ProjectForm from "@/components/shared/ProjectForm";
import PromptForm from "@/components/shared/PromptForm";
import PromptCard from "@/components/shared/PromptCard";

type PromptWithProject = Prompt & { project?: Project };

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [prompts, setPrompts] = useState<PromptWithProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editingPrompt, setEditingPrompt] = useState<Prompt | null>(null);

  // Fetch projects
  const fetchProjects = useCallback(async () => {
    try {
      const response = await fetch("/api/projects");
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
      }
    } catch (error) {
      console.error("Failed to fetch projects:", error);
    }
  }, []);

  // Fetch prompts
  const fetchPrompts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedProjectId) {
        params.set("projectId", selectedProjectId);
      }
      if (searchQuery) {
        params.set("search", searchQuery);
      }

      const response = await fetch(`/api/prompts?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setPrompts(data);
      }
    } catch (error) {
      console.error("Failed to fetch prompts:", error);
    }
  }, [selectedProjectId, searchQuery]);

  // Initial data load
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await fetchProjects();
      await fetchPrompts();
      setIsLoading(false);
    };
    loadData();
  }, [fetchProjects, fetchPrompts]);

  // Refetch prompts when filters change
  useEffect(() => {
    fetchPrompts();
  }, [selectedProjectId, searchQuery, fetchPrompts]);

  // Project handlers
  const handleCreateProject = () => {
    setEditingProject(null);
    setIsProjectModalOpen(true);
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setIsProjectModalOpen(true);
  };

  const handleProjectSubmit = async (data: { name: string; description: string }) => {
    try {
      if (editingProject) {
        const response = await fetch(`/api/projects/${editingProject.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (response.ok) {
          fetchProjects();
        }
      } else {
        const response = await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (response.ok) {
          fetchProjects();
        }
      }
    } catch (error) {
      console.error("Failed to save project:", error);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!confirm("Are you sure you want to delete this project? All prompts in this project will also be deleted.")) {
      return;
    }

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE",
      });
      if (response.ok) {
        if (selectedProjectId === projectId) {
          setSelectedProjectId(null);
        }
        fetchProjects();
        fetchPrompts();
      }
    } catch (error) {
      console.error("Failed to delete project:", error);
    }
  };

  // Prompt handlers
  const handleCreatePrompt = () => {
    setEditingPrompt(null);
    setIsPromptModalOpen(true);
  };

  const handleEditPrompt = (prompt: Prompt) => {
    setEditingPrompt(prompt);
    setIsPromptModalOpen(true);
  };

  const handlePromptSubmit = async (data: {
    title: string;
    contentRegularPrompt: string;
    contentJsonPrompt: string | null;
    projectId: string;
    highlightColor: string | null;
  }) => {
    try {
      if (editingPrompt) {
        const response = await fetch(`/api/prompts/${editingPrompt.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (response.ok) {
          fetchPrompts();
        }
      } else {
        const response = await fetch("/api/prompts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (response.ok) {
          fetchPrompts();
        }
      }
    } catch (error) {
      console.error("Failed to save prompt:", error);
    }
  };

  const handleDeletePrompt = async (promptId: string) => {
    if (!confirm("Are you sure you want to delete this prompt?")) {
      return;
    }

    try {
      const response = await fetch(`/api/prompts/${promptId}`, {
        method: "DELETE",
      });
      if (response.ok) {
        fetchPrompts();
      }
    } catch (error) {
      console.error("Failed to delete prompt:", error);
    }
  };

  const handleToggleFavorite = async (promptId: string, isFavorite: boolean) => {
    try {
      const response = await fetch(`/api/prompts/${promptId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFavorite }),
      });
      if (response.ok) {
        fetchPrompts();
      }
    } catch (error) {
      console.error("Failed to toggle favorite:", error);
    }
  };

  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  return (
    <div className="flex min-h-screen bg-primary-bg">
      <Sidebar
        projects={projects}
        selectedProjectId={selectedProjectId}
        onSelectProject={setSelectedProjectId}
        onCreateProject={handleCreateProject}
        onEditProject={handleEditProject}
        onDeleteProject={handleDeleteProject}
      />

      <main className="flex-1 p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-text-primary">
              {selectedProject ? selectedProject.name : "All Prompts"}
            </h1>
            {selectedProject?.description && (
              <p className="text-sm text-text-muted mt-1">
                {selectedProject.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="w-64">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search prompts..."
              />
            </div>
            <button
              onClick={handleCreatePrompt}
              className="btn btn-primary"
              disabled={projects.length === 0}
            >
              <svg
                className="w-4 h-4"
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
              New Prompt
            </button>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-text-muted">Loading...</div>
          </div>
        ) : prompts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <svg
              className="w-16 h-16 text-text-secondary mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <h3 className="text-lg font-medium text-text-primary mb-2">
              No prompts yet
            </h3>
            <p className="text-text-muted mb-4">
              {projects.length === 0
                ? "Create a project first, then add prompts to it."
                : "Create your first prompt to get started."}
            </p>
            {projects.length === 0 ? (
              <button onClick={handleCreateProject} className="btn btn-primary">
                Create Project
              </button>
            ) : (
              <button onClick={handleCreatePrompt} className="btn btn-primary">
                Create Prompt
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {prompts.map((prompt) => (
              <PromptCard
                key={prompt.id}
                prompt={prompt}
                onEdit={handleEditPrompt}
                onDelete={handleDeletePrompt}
                onToggleFavorite={handleToggleFavorite}
                showProject={!selectedProjectId}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modals */}
      <ProjectForm
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
        onSubmit={handleProjectSubmit}
        project={editingProject}
      />

      <PromptForm
        isOpen={isPromptModalOpen}
        onClose={() => setIsPromptModalOpen(false)}
        onSubmit={handlePromptSubmit}
        prompt={editingPrompt}
        projects={projects}
        selectedProjectId={selectedProjectId}
      />
    </div>
  );
}
