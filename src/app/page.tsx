"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Project, Prompt } from "@/generated/prisma";
import Sidebar from "@/components/layout/Sidebar";
import PromptsPanel from "@/components/layout/PromptsPanel";
import PromptEditor from "@/components/layout/PromptEditor";
import ProjectForm from "@/components/shared/ProjectForm";
import PromptForm from "@/components/shared/PromptForm";

type PromptWithProject = Prompt & { project?: Project };

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [prompts, setPrompts] = useState<PromptWithProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Current prompt content for editing
  const [editingContent, setEditingContent] = useState("");
  const [editingTitle, setEditingTitle] = useState("");

  // Modal states
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  // Get selected prompt
  const selectedPrompt = prompts.find((p) => p.id === selectedPromptId);
  const selectedProject = projects.find((p) => p.id === selectedProjectId);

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

  // Fetch prompts for selected project
  const fetchPrompts = useCallback(async () => {
    if (!selectedProjectId) {
      setPrompts([]);
      return;
    }
    
    try {
      const response = await fetch(`/api/prompts?projectId=${selectedProjectId}`);
      if (response.ok) {
        const data = await response.json();
        setPrompts(data);
      }
    } catch (error) {
      console.error("Failed to fetch prompts:", error);
    }
  }, [selectedProjectId]);

  // Initial data load
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await fetchProjects();
      setIsLoading(false);
    };
    loadData();
  }, [fetchProjects]);

  // Fetch prompts when project changes
  useEffect(() => {
    fetchPrompts();
    setSelectedPromptId(null);
    setEditingContent("");
    setEditingTitle("");
    setHasUnsavedChanges(false);
  }, [selectedProjectId, fetchPrompts]);

  // Update editing content when selected prompt changes
  useEffect(() => {
    if (selectedPrompt) {
      setEditingContent(selectedPrompt.contentRegularPrompt);
      setEditingTitle(selectedPrompt.title);
      setHasUnsavedChanges(false);
    } else {
      setEditingContent("");
      setEditingTitle("");
    }
  }, [selectedPromptId, selectedPrompt]);

  // Handle content change
  const handleContentChange = (newContent: string) => {
    setEditingContent(newContent);
    if (selectedPrompt && newContent !== selectedPrompt.contentRegularPrompt) {
      setHasUnsavedChanges(true);
    } else {
      setHasUnsavedChanges(false);
    }
  };

  // Handle title change
  const handleTitleChange = (newTitle: string) => {
    setEditingTitle(newTitle);
    if (selectedPrompt && newTitle !== selectedPrompt.title) {
      setHasUnsavedChanges(true);
    }
  };

  // Universal Save function
  const handleSaveAll = async () => {
    if (!selectedPrompt || !hasUnsavedChanges) return;

    try {
      const response = await fetch(`/api/prompts/${selectedPrompt.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editingTitle,
          contentRegularPrompt: editingContent,
        }),
      });
      if (response.ok) {
        await fetchPrompts();
        setHasUnsavedChanges(false);
      }
    } catch (error) {
      console.error("Failed to save prompt:", error);
    }
  };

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
          const newProject = await response.json();
          fetchProjects();
          setSelectedProjectId(newProject.id);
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
          setSelectedPromptId(null);
        }
        fetchProjects();
      }
    } catch (error) {
      console.error("Failed to delete project:", error);
    }
  };

  // Prompt handlers
  const handleCreatePrompt = () => {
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
      const response = await fetch("/api/prompts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        const newPrompt = await response.json();
        await fetchPrompts();
        setSelectedPromptId(newPrompt.id);
      }
    } catch (error) {
      console.error("Failed to create prompt:", error);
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
        if (selectedPromptId === promptId) {
          setSelectedPromptId(null);
        }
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

  return (
    <div className="flex h-screen bg-primary-bg overflow-hidden">
      {/* Projects Sidebar */}
      <Sidebar
        projects={projects}
        selectedProjectId={selectedProjectId}
        onSelectProject={setSelectedProjectId}
        onCreateProject={handleCreateProject}
        onEditProject={handleEditProject}
        onDeleteProject={handleDeleteProject}
      />

      {/* Prompts Panel (sub-sidebar) */}
      {selectedProjectId && (
        <PromptsPanel
          prompts={prompts}
          selectedPromptId={selectedPromptId}
          projectName={selectedProject?.name || ""}
          onSelectPrompt={setSelectedPromptId}
          onCreatePrompt={handleCreatePrompt}
          onDeletePrompt={handleDeletePrompt}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {/* Main Content - Prompt Editor */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header with Save Button */}
        <header className="flex items-center justify-between px-6 py-3 bg-secondary-bg border-b border-border">
          <div className="flex items-center gap-2">
            {selectedPrompt ? (
              <input
                type="text"
                value={editingTitle}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="text-lg font-semibold bg-transparent border-none outline-none text-text-primary"
                placeholder="Prompt title"
              />
            ) : (
              <h1 className="text-lg font-semibold text-text-primary">
                {selectedProjectId ? "Select a prompt" : "Select a project to get started"}
              </h1>
            )}
            {hasUnsavedChanges && (
              <span className="text-xs text-warning bg-warning/20 px-2 py-0.5 rounded">
                Unsaved
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {selectedPrompt && (
              <button
                onClick={() => handleDeletePrompt(selectedPrompt.id)}
                className="btn btn-danger text-sm"
              >
                Delete
              </button>
            )}
            <button
              onClick={handleSaveAll}
              disabled={!hasUnsavedChanges}
              className={`btn btn-primary text-sm ${!hasUnsavedChanges ? "opacity-50 cursor-not-allowed" : ""}`}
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
                  d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
                />
              </svg>
              Save
            </button>
          </div>
        </header>

        {/* Prompt Editor Area */}
        <PromptEditor
          content={editingContent}
          onChange={handleContentChange}
          isLoading={isLoading}
          hasProject={!!selectedProjectId}
          hasPrompt={!!selectedPrompt}
        />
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
        prompt={null}
        projects={projects}
        selectedProjectId={selectedProjectId}
      />
    </div>
  );
}
