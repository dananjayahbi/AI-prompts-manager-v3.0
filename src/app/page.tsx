"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Project, Prompt } from "@/generated/prisma";
import Sidebar from "@/components/layout/Sidebar";
import PromptsPanel from "@/components/layout/PromptsPanel";
import PromptEditor from "@/components/layout/PromptEditor";
import PromptForm from "@/components/shared/PromptForm";
import CommandPalette from "@/components/ui/CommandPalette";
import PromptHistory from "@/components/ui/PromptHistory";
import TrashModal from "@/components/ui/TrashModal";
import JsonPromptModal from "@/components/ui/JsonPromptModal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { Copy, Check, Terminal, History, Trash2, Sparkles, Loader2 } from "lucide-react";

type PromptWithProject = Prompt & { project?: Project };

// Auto-save interval in milliseconds (2 minutes)
const AUTO_SAVE_INTERVAL = 2 * 60 * 1000;

// Setting keys
const GLOBAL_COMMAND_KEY = "global_command";

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [prompts, setPrompts] = useState<PromptWithProject[]>([]);
  const [allPrompts, setAllPrompts] = useState<PromptWithProject[]>([]); // For command palette
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPromptsLoading, setIsPromptsLoading] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isGlobalCommandCopied, setIsGlobalCommandCopied] = useState(false);
  
  // Global command state
  const [globalCommand, setGlobalCommand] = useState<string>("");

  // Auto-save ref to track if save is in progress
  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  // Current prompt content for editing
  const [editingContent, setEditingContent] = useState("");
  const [editingTitle, setEditingTitle] = useState("");

  // Modal states
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<PromptWithProject | null>(null);

  // Delete confirmation modal state
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    type: "prompt" | null;
    id: string | null;
    title: string;
    isDeleting: boolean;
  }>({
    isOpen: false,
    type: null,
    id: null,
    title: "",
    isDeleting: false,
  });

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

  // Fetch all prompts for command palette
  const fetchAllPrompts = useCallback(async () => {
    try {
      const response = await fetch("/api/prompts");
      if (response.ok) {
        const data = await response.json();
        setAllPrompts(data);
      }
    } catch (error) {
      console.error("Failed to fetch all prompts:", error);
    }
  }, []);

  // Fetch prompts for selected project
  const fetchPrompts = useCallback(async (showLoading = true) => {
    if (!selectedProjectId) {
      setPrompts([]);
      return;
    }
    
    if (showLoading) {
      setIsPromptsLoading(true);
    }
    try {
      const response = await fetch(`/api/prompts?projectId=${selectedProjectId}`);
      if (response.ok) {
        const data = await response.json();
        setPrompts(data);
      }
      // Also refresh all prompts for command palette
      const allResponse = await fetch("/api/prompts");
      if (allResponse.ok) {
        const allData = await allResponse.json();
        setAllPrompts(allData);
      }
    } catch (error) {
      console.error("Failed to fetch prompts:", error);
    } finally {
      if (showLoading) {
        setIsPromptsLoading(false);
      }
    }
  }, [selectedProjectId]);

  // Fetch global command setting
  const fetchGlobalCommand = useCallback(async () => {
    try {
      const response = await fetch(`/api/settings?key=${GLOBAL_COMMAND_KEY}`);
      if (response.ok) {
        const data = await response.json();
        setGlobalCommand(data.value || "");
      }
    } catch (error) {
      console.error("Failed to fetch global command:", error);
    }
  }, []);

  // Initial data load
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([fetchProjects(), fetchGlobalCommand(), fetchAllPrompts()]);
      setIsLoading(false);
    };
    loadData();
  }, [fetchProjects, fetchGlobalCommand, fetchAllPrompts]);

  // Refresh global command when window gets focus (user might have updated it in settings)
  useEffect(() => {
    const handleFocus = () => {
      fetchGlobalCommand();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchGlobalCommand]);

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
  const handleSaveAll = useCallback(async () => {
    if (!selectedPrompt || !hasUnsavedChanges || isSavingRef.current) return;

    isSavingRef.current = true;
    setIsSaving(true);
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
        await fetchPrompts(false);
        setHasUnsavedChanges(false);
      }
    } catch (error) {
      console.error("Failed to save prompt:", error);
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  }, [selectedPrompt, hasUnsavedChanges, editingTitle, editingContent, fetchPrompts]);

  // Auto-save effect
  useEffect(() => {
    const autoSaveTimer = setInterval(() => {
      if (hasUnsavedChanges && selectedPrompt && !isSavingRef.current) {
        handleSaveAll();
      }
    }, AUTO_SAVE_INTERVAL);

    return () => clearInterval(autoSaveTimer);
  }, [hasUnsavedChanges, selectedPrompt, handleSaveAll]);

  // Copy to clipboard function
  const handleCopyToClipboard = async () => {
    if (!editingContent) return;
    
    try {
      await navigator.clipboard.writeText(editingContent);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy to clipboard:", error);
    }
  };

  // Copy global command to clipboard
  const handleCopyGlobalCommand = async () => {
    if (!globalCommand) return;
    
    try {
      await navigator.clipboard.writeText(globalCommand);
      setIsGlobalCommandCopied(true);
      setTimeout(() => setIsGlobalCommandCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy global command:", error);
    }
  };

  // Prompt handlers
  const handleCreatePrompt = () => {
    setEditingPrompt(null);
    setIsPromptModalOpen(true);
  };

  const handleEditPromptDetails = (prompt: PromptWithProject) => {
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
        // Update existing prompt
        const response = await fetch(`/api/prompts/${editingPrompt.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: data.title,
            highlightColor: data.highlightColor,
          }),
        });
        if (response.ok) {
          await fetchPrompts(false);
          setEditingPrompt(null);
        }
      } else {
        // Create new prompt
        const response = await fetch("/api/prompts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (response.ok) {
          const newPrompt = await response.json();
          await fetchPrompts(false);
          setSelectedPromptId(newPrompt.id);
        }
      }
    } catch (error) {
      console.error("Failed to save prompt:", error);
    }
  };

  // Show delete confirmation modal for prompt
  const showDeletePromptConfirmation = (promptId: string) => {
    const prompt = prompts.find((p) => p.id === promptId);
    setDeleteConfirmation({
      isOpen: true,
      type: "prompt",
      id: promptId,
      title: prompt?.title || "this prompt",
      isDeleting: false,
    });
  };

  // Handle actual deletion after confirmation
  const handleConfirmDelete = async () => {
    if (!deleteConfirmation.id) return;

    setDeleteConfirmation((prev) => ({ ...prev, isDeleting: true }));

    try {
      const response = await fetch(`/api/prompts/${deleteConfirmation.id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        if (selectedPromptId === deleteConfirmation.id) {
          setSelectedPromptId(null);
        }
        fetchPrompts(false);
        setDeleteConfirmation({
          isOpen: false,
          type: null,
          id: null,
          title: "",
          isDeleting: false,
        });
      }
    } catch (error) {
      console.error("Failed to delete prompt:", error);
      setDeleteConfirmation((prev) => ({ ...prev, isDeleting: false }));
    }
  };

  // Legacy function for compatibility (redirects to modal)
  const handleDeletePrompt = (promptId: string) => {
    showDeletePromptConfirmation(promptId);
  };

  const handleToggleFavorite = async (promptId: string, isFavorite: boolean) => {
    try {
      const response = await fetch(`/api/prompts/${promptId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFavorite }),
      });
      if (response.ok) {
        fetchPrompts(false);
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
        onProjectCreated={fetchProjects}
        onProjectUpdated={fetchProjects}
        onProjectDeleted={() => {
          fetchProjects();
          // Clear selection if the deleted project was selected
          // The Sidebar handles deletion internally
        }}
        onOpenTrash={() => setIsTrashOpen(true)}
        onProjectsReordered={setProjects}
        isLoading={isLoading}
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
          onEditPrompt={handleEditPromptDetails}
          onPromptsReordered={setPrompts}
          isLoading={isPromptsLoading}
        />
      )}

      {/* Main Content - Prompt Editor */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Global Command Bar */}
        {globalCommand && (
          <div className="flex items-center gap-3 px-6 py-2 bg-accent/10 border-b border-accent/30">
            <Terminal className="w-4 h-4 text-accent shrink-0" />
            <code className="flex-1 text-sm text-text-primary font-mono truncate">
              {globalCommand}
            </code>
            <button
              onClick={handleCopyGlobalCommand}
              className="p-1.5 rounded hover:bg-accent/20 text-accent transition-colors shrink-0"
              title="Copy command to clipboard"
            >
              {isGlobalCommandCopied ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
        )}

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
          </div>
          <div className="flex items-center gap-2">
            {/* JSON Prompt Button */}
            {selectedPrompt && (
              <button
                onClick={() => setIsJsonModalOpen(true)}
                className="btn btn-secondary text-sm flex items-center gap-2"
                title="Convert to JSON Prompt using AI"
              >
                <Sparkles className="w-4 h-4 text-accent" />
                JSON Prompt
              </button>
            )}
            {/* History Button */}
            {selectedPrompt && (
              <button
                onClick={() => setIsHistoryOpen(true)}
                className="btn btn-secondary text-sm flex items-center gap-2"
                title="View version history"
              >
                <History className="w-4 h-4" />
                History
              </button>
            )}
            {/* Copy to Clipboard Button */}
            {selectedPrompt && (
              <button
                onClick={handleCopyToClipboard}
                className="btn btn-secondary text-sm flex items-center gap-2"
                title="Copy prompt to clipboard"
              >
                {isCopied ? (
                  <>
                    <Check className="w-4 h-4 text-green-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy
                  </>
                )}
              </button>
            )}
            {selectedPrompt && (
              <button
                onClick={() => handleDeletePrompt(selectedPrompt.id)}
                className="btn btn-danger text-sm"
              >
                Delete
              </button>
            )}
            {/* Save Button with Status Indicator */}
            <button
              onClick={handleSaveAll}
              disabled={!hasUnsavedChanges || isSaving}
              className={`btn text-sm flex items-center gap-2 ${
                hasUnsavedChanges && !isSaving
                  ? "btn-primary" 
                  : "bg-secondary-bg border border-border text-text-secondary cursor-not-allowed opacity-70"
              }`}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  {/* Status Dot */}
                  <span className={`w-2 h-2 rounded-full ${
                    hasUnsavedChanges ? "bg-red-500" : "bg-green-500"
                  }`} />
                  {hasUnsavedChanges ? "Save" : "All Saved"}
                </>
              )}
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
      <PromptForm
        isOpen={isPromptModalOpen}
        onClose={() => {
          setIsPromptModalOpen(false);
          setEditingPrompt(null);
        }}
        onSubmit={handlePromptSubmit}
        prompt={editingPrompt}
        projects={projects}
        selectedProjectId={selectedProjectId}
      />

      {/* Command Palette */}
      <CommandPalette
        projects={projects.map(p => ({
          ...p,
          prompts: allPrompts.filter(pr => pr.projectId === p.id)
        }))}
        onSelectProject={setSelectedProjectId}
        onSelectPrompt={(projectId, promptId) => {
          setSelectedProjectId(projectId);
          setTimeout(() => setSelectedPromptId(promptId), 100);
        }}
        onNewPrompt={handleCreatePrompt}
        onSave={handleSaveAll}
        onCopy={handleCopyToClipboard}
      />

      {/* Prompt History Modal */}
      <PromptHistory
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        promptId={selectedPromptId}
        promptTitle={selectedPrompt?.title || ''}
        onRestore={() => {
          fetchPrompts(false);
          // Refresh the editing content
          if (selectedPromptId) {
            fetch(`/api/prompts/${selectedPromptId}`)
              .then(res => res.json())
              .then(data => {
                setEditingTitle(data.title);
                setEditingContent(data.contentRegularPrompt);
              });
          }
        }}
      />

      {/* Trash Modal */}
      <TrashModal
        isOpen={isTrashOpen}
        onClose={() => setIsTrashOpen(false)}
        onRestore={() => {
          fetchPrompts(false);
        }}
      />

      {/* JSON Prompt Modal */}
      <JsonPromptModal
        isOpen={isJsonModalOpen}
        onClose={() => setIsJsonModalOpen(false)}
        originalPrompt={editingContent}
        onAccept={(jsonPrompt) => {
          setEditingContent(jsonPrompt);
          setHasUnsavedChanges(true);
        }}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteConfirmation.isOpen}
        onClose={() =>
          setDeleteConfirmation({
            isOpen: false,
            type: null,
            id: null,
            title: "",
            isDeleting: false,
          })
        }
        onConfirm={handleConfirmDelete}
        title="Delete Prompt"
        message={`Are you sure you want to delete "${deleteConfirmation.title}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        isLoading={deleteConfirmation.isDeleting}
      />
    </div>
  );
}
