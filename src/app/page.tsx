"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Project, Prompt, PromptSeriesItem } from "@/generated/prisma";
import Sidebar from "@/components/layout/Sidebar";
import PromptsPanel from "@/components/layout/PromptsPanel";
import PromptEditor, { type PromptEditorHandle, type UndoState } from "@/components/layout/PromptEditor";
import PromptForm from "@/components/shared/PromptForm";
import CommandPalette from "@/components/ui/CommandPalette";
import PromptHistory from "@/components/ui/PromptHistory";
import TrashModal from "@/components/ui/TrashModal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import RadialMenu, { type RadialMenuItem } from "@/components/ui/RadialMenu";
import PromptSeriesView from "@/components/ui/PromptSeriesView";
import { type SeriesVariable } from "@/components/ui/VariablesModal";
import { Copy, Check, Terminal, History, Trash2, Loader2, X, Undo2, Redo2, Lock, Unlock, Save, Settings, Plus, PanelLeftClose, PanelLeftOpen, EyeOff, Eye } from "lucide-react";
import EditorTabBar, { type EditorTab } from "@/components/ui/EditorTabBar";
import EmojiPicker from "@/components/ui/EmojiPicker";

type PromptWithProject = Prompt & { project?: Project; seriesItems?: PromptSeriesItem[] };

// Auto-save interval in milliseconds (2 minutes)
const AUTO_SAVE_INTERVAL = 2 * 60 * 1000;

// Setting keys
const GLOBAL_COMMAND_KEY = "global_command";

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [prompts, setPrompts] = useState<PromptWithProject[]>([]);
  const [allPrompts, setAllPrompts] = useState<PromptWithProject[]>([]); // For command palette
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPromptsLoading, setIsPromptsLoading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isGlobalCommandCopied, setIsGlobalCommandCopied] = useState(false);
  
  // Global command state
  const [globalCommand, setGlobalCommand] = useState<string>("");

  // Auto-save ref to track if save is in progress
  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  // Undo/redo state
  const editorRef = useRef<PromptEditorHandle>(null);
  const [undoState, setUndoState] = useState<UndoState>({ undoCount: 0, redoCount: 0 });

  // Multi-tab editing state
  const [openTabs, setOpenTabs] = useState<EditorTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

  // Derived state from tabs
  const activeTab = openTabs.find((t) => t.promptId === activeTabId);
  const hasUnsavedChanges = activeTab?.hasUnsavedChanges ?? false;
  const hasAnyUnsavedChanges = openTabs.some((t) => t.hasUnsavedChanges);
  const editingContent = activeTab?.content ?? "";
  const editingTitle = activeTab?.title ?? "";

  // For backward compat: selectedPromptId is the active tab
  const selectedPromptId = activeTabId;

  // Modal states
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isTrashOpen, setIsTrashOpen] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<PromptWithProject | null>(null);

  // Close tab confirmation state
  const [closeTabConfirmation, setCloseTabConfirmation] = useState<{
    isOpen: boolean;
    promptId: string | null;
    title: string;
  }>({ isOpen: false, promptId: null, title: "" });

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

  // Quick Control Panel state
  const [isQuickPanelOpen, setIsQuickPanelOpen] = useState(false);
  const [fabPosition, setFabPosition] = useState({ x: 0, y: 0 });
  const [isTabBarHidden, setIsTabBarHidden] = useState(false);
  const [isPromptsPanelCollapsed, setIsPromptsPanelCollapsed] = useState(false);
  const [isSidebarHidden, setIsSidebarHidden] = useState(false);

  // Restore UI preferences from localStorage on mount
  const hasMountedRef = useRef(false);
  const tabsRestoredRef = useRef(false);
  useEffect(() => {
    if (hasMountedRef.current) return;
    hasMountedRef.current = true;
    const savedProject = localStorage.getItem("pm-selected-project");
    if (savedProject) setSelectedProjectId(savedProject);
    const savedTabBarHidden = localStorage.getItem("pm-tab-bar-hidden");
    if (savedTabBarHidden === "true") setIsTabBarHidden(true);
    const savedPromptsCollapsed = localStorage.getItem("pm-prompts-collapsed");
    if (savedPromptsCollapsed === "true") setIsPromptsPanelCollapsed(true);
    const savedSidebarHidden = localStorage.getItem("pm-sidebar-hidden");
    if (savedSidebarHidden === "true") setIsSidebarHidden(true);
  }, []);

  // Persist UI state to localStorage (only after tabs have been restored to avoid overwriting)
  useEffect(() => {
    if (selectedProjectId) {
      localStorage.setItem("pm-selected-project", selectedProjectId);
    } else if (hasMountedRef.current) {
      localStorage.removeItem("pm-selected-project");
    }
  }, [selectedProjectId]);

  useEffect(() => {
    if (!tabsRestoredRef.current) return;
    if (activeTabId) {
      localStorage.setItem("pm-active-tab", activeTabId);
    } else {
      localStorage.removeItem("pm-active-tab");
    }
  }, [activeTabId]);

  useEffect(() => {
    if (!tabsRestoredRef.current) return;
    // Save open tab IDs so they can be restored on refresh
    const tabIds = openTabs.map((t) => t.promptId);
    localStorage.setItem("pm-open-tabs", JSON.stringify(tabIds));
  }, [openTabs]);

  useEffect(() => {
    localStorage.setItem("pm-tab-bar-hidden", String(isTabBarHidden));
  }, [isTabBarHidden]);

  useEffect(() => {
    localStorage.setItem("pm-prompts-collapsed", String(isPromptsPanelCollapsed));
  }, [isPromptsPanelCollapsed]);

  useEffect(() => {
    localStorage.setItem("pm-sidebar-hidden", String(isSidebarHidden));
  }, [isSidebarHidden]);

  // Get selected prompt
  const selectedPrompt = prompts.find((p) => p.id === selectedPromptId) || allPrompts.find((p) => p.id === selectedPromptId);
  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  // Tab management functions
  const openTab = useCallback((prompt: PromptWithProject) => {
    setOpenTabs((prev) => {
      const existing = prev.find((t) => t.promptId === prompt.id);
      if (existing) {
        setActiveTabId(prompt.id);
        return prev;
      }
      const newTab: EditorTab = {
        promptId: prompt.id,
        title: prompt.title,
        content: prompt.contentRegularPrompt,
        originalContent: prompt.contentRegularPrompt,
        originalTitle: prompt.title,
        hasUnsavedChanges: false,
      };
      setActiveTabId(prompt.id);
      return [...prev, newTab];
    });
  }, []);

  const removeTab = useCallback((promptId: string) => {
    setOpenTabs((prev) => {
      const index = prev.findIndex((t) => t.promptId === promptId);
      const filtered = prev.filter((t) => t.promptId !== promptId);
      if (activeTabId === promptId) {
        const next = prev[index + 1] || prev[index - 1];
        setActiveTabId(next?.promptId || null);
      }
      return filtered;
    });
  }, [activeTabId]);

  const closeTab = useCallback((promptId: string) => {
    const tab = openTabs.find((t) => t.promptId === promptId);
    if (tab?.hasUnsavedChanges) {
      setCloseTabConfirmation({ isOpen: true, promptId, title: tab.title });
      return;
    }
    removeTab(promptId);
  }, [openTabs, removeTab]);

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

  // Restore open tabs from localStorage after all prompts are loaded
  useEffect(() => {
    if (tabsRestoredRef.current || allPrompts.length === 0) return;
    tabsRestoredRef.current = true;
    try {
      const savedTabIds = JSON.parse(localStorage.getItem("pm-open-tabs") || "[]") as string[];
      const savedActiveTab = localStorage.getItem("pm-active-tab");
      if (savedTabIds.length > 0) {
        const restoredTabs: EditorTab[] = [];
        for (const id of savedTabIds) {
          const prompt = allPrompts.find((p) => p.id === id);
          if (prompt) {
            restoredTabs.push({
              promptId: prompt.id,
              title: prompt.title,
              content: prompt.contentRegularPrompt,
              originalContent: prompt.contentRegularPrompt,
              originalTitle: prompt.title,
              hasUnsavedChanges: false,
            });
          }
        }
        if (restoredTabs.length > 0) {
          setOpenTabs(restoredTabs);
          const validActiveTab = restoredTabs.find((t) => t.promptId === savedActiveTab);
          setActiveTabId(validActiveTab ? savedActiveTab : restoredTabs[0].promptId);
        }
      }
    } catch {
      // Ignore corrupted localStorage
    }
  }, [allPrompts]);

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
  }, [selectedProjectId, fetchPrompts]);

  // Handle content change (updates active tab)
  const handleContentChange = (newContent: string) => {
    setOpenTabs((prev) =>
      prev.map((t) =>
        t.promptId === activeTabId
          ? {
              ...t,
              content: newContent,
              hasUnsavedChanges: newContent !== t.originalContent || t.title !== t.originalTitle,
            }
          : t
      )
    );
  };

  // Handle title change (updates active tab)
  const handleTitleChange = (newTitle: string) => {
    setOpenTabs((prev) =>
      prev.map((t) =>
        t.promptId === activeTabId
          ? {
              ...t,
              title: newTitle,
              hasUnsavedChanges: t.content !== t.originalContent || newTitle !== t.originalTitle,
            }
          : t
      )
    );
  };

  // Universal Save function (saves active tab)
  const handleSaveAll = useCallback(async () => {
    if (!activeTab || !activeTab.hasUnsavedChanges || isSavingRef.current) return;

    isSavingRef.current = true;
    setIsSaving(true);
    try {
      const response = await fetch(`/api/prompts/${activeTab.promptId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: activeTab.title,
          contentRegularPrompt: activeTab.content,
        }),
      });
      if (response.ok) {
        await fetchPrompts(false);
        // Update the tab's original state to mark it as saved
        setOpenTabs((prev) =>
          prev.map((t) =>
            t.promptId === activeTab.promptId
              ? { ...t, originalContent: t.content, originalTitle: t.title, hasUnsavedChanges: false }
              : t
          )
        );
      }
    } catch (error) {
      console.error("Failed to save prompt:", error);
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  }, [activeTab, fetchPrompts]);

  // Auto-save effect
  useEffect(() => {
    const autoSaveTimer = setInterval(() => {
      if (activeTab?.hasUnsavedChanges && !isSavingRef.current) {
        handleSaveAll();
      }
    }, AUTO_SAVE_INTERVAL);

    return () => clearInterval(autoSaveTimer);
  }, [activeTab, handleSaveAll]);

  // Keyboard shortcuts for tabs
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'w') {
        e.preventDefault();
        if (activeTabId) closeTab(activeTabId);
      } else if (e.ctrlKey && e.key === 'Tab') {
        e.preventDefault();
        if (openTabs.length > 1 && activeTabId) {
          const idx = openTabs.findIndex((t) => t.promptId === activeTabId);
          const nextIdx = e.shiftKey ? (idx - 1 + openTabs.length) % openTabs.length : (idx + 1) % openTabs.length;
          setActiveTabId(openTabs[nextIdx].promptId);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeTabId, openTabs, closeTab]);

  // Warn before unload with unsaved changes
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (hasAnyUnsavedChanges) e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasAnyUnsavedChanges]);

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
    projectId: string;
    highlightColor: string | null;
    isSeries?: boolean;
    allowedInFlow?: boolean;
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
            allowedInFlow: data.allowedInFlow,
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
          openTab(newPrompt as PromptWithProject);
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
        removeTab(deleteConfirmation.id!);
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

  const handleToggleLock = async () => {
    if (!selectedPrompt) return;
    if (hasUnsavedChanges && !selectedPrompt.isLocked) {
      await handleSaveAll();
    }
    try {
      const response = await fetch(`/api/prompts/${selectedPrompt.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isLocked: !selectedPrompt.isLocked }),
      });
      if (response.ok) {
        await fetchPrompts(false);
      }
    } catch (error) {
      console.error("Failed to toggle lock:", error);
    }
  };

  const handleVariablesChange = async (vars: SeriesVariable[]) => {
    if (!selectedPrompt) return;
    try {
      const response = await fetch(`/api/prompts/${selectedPrompt.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seriesVariables: vars }),
      });
      if (response.ok) {
        await fetchPrompts(false);
      }
    } catch (error) {
      console.error("Failed to save variables:", error);
    }
  };

  // Quick Control Panel actions
  const quickActions: RadialMenuItem[] = useMemo(() => [
    {
      id: "toggle-tabs",
      icon: isTabBarHidden ? <Eye size={20} /> : <EyeOff size={20} />,
      label: isTabBarHidden ? "Show Tabs" : "Hide Tabs",
      onClick: () => { setIsTabBarHidden((v) => !v); setIsQuickPanelOpen(false); },
      color: "#3b82f6",
    },
    {
      id: "toggle-prompts-panel",
      icon: isPromptsPanelCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />,
      label: isPromptsPanelCollapsed ? "Show Prompts" : "Hide Prompts",
      onClick: () => { setIsPromptsPanelCollapsed((v) => !v); setIsQuickPanelOpen(false); },
      color: "#a855f7",
    },
    {
      id: "toggle-sidebar",
      icon: isSidebarHidden ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />,
      label: isSidebarHidden ? "Show Projects" : "Hide Projects",
      onClick: () => { setIsSidebarHidden((v) => !v); setIsQuickPanelOpen(false); },
      color: "#f59e0b",
    },
  ], [isTabBarHidden, isPromptsPanelCollapsed, isSidebarHidden]);

  return (
    <div className="flex h-screen bg-primary-bg overflow-hidden">
      {/* Projects Sidebar */}
      {!isSidebarHidden && (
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
      )}

      {/* Prompts Panel (sub-sidebar) */}
      {selectedProjectId && !isPromptsPanelCollapsed && (
        <PromptsPanel
          prompts={prompts}
          selectedPromptId={selectedPromptId}
          projectName={selectedProject?.name || ""}
          onSelectPrompt={(promptId) => {
            const p = prompts.find((pr) => pr.id === promptId);
            if (p) openTab(p);
          }}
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

        {/* Header with Save Button - hidden for series prompts (controls are in PromptSeriesView toolbar) */}
        {!selectedPrompt?.isSeries && (
        <header className="flex items-center justify-between px-6 py-3 bg-secondary-bg border-b border-border">
          <div className="flex items-center gap-2">
            {selectedPrompt ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={editingTitle}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  readOnly={selectedPrompt?.isLocked}
                  className={`text-lg font-semibold bg-transparent border-none outline-none text-text-primary ${selectedPrompt?.isLocked ? "cursor-not-allowed opacity-75" : ""}`}
                  placeholder="Prompt title"
                />
                {!selectedPrompt?.isLocked && (
                  <EmojiPicker
                    onEmojiSelect={(emoji) => handleTitleChange(editingTitle + emoji)}
                  />
                )}
              </div>
            ) : (
              <h1 className="text-lg font-semibold text-text-primary">
                {selectedProjectId ? "Select a prompt" : "Select a project to get started"}
              </h1>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Undo/Redo Buttons - only for regular prompts (series has its own) */}
            {selectedPrompt && !selectedPrompt.isSeries && (
              <>
                <button
                  onClick={() => editorRef.current?.undo()}
                  disabled={undoState.undoCount === 0}
                  className="btn btn-secondary text-sm flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                  title={`Undo (${undoState.undoCount} steps)`}
                >
                  <Undo2 className="w-4 h-4" />
                  {undoState.undoCount > 0 && (
                    <span className="text-xs bg-accent/20 text-accent px-1.5 rounded-full">
                      {undoState.undoCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => editorRef.current?.redo()}
                  disabled={undoState.redoCount === 0}
                  className="btn btn-secondary text-sm flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                  title={`Redo (${undoState.redoCount} steps)`}
                >
                  <Redo2 className="w-4 h-4" />
                  {undoState.redoCount > 0 && (
                    <span className="text-xs bg-accent/20 text-accent px-1.5 rounded-full">
                      {undoState.redoCount}
                    </span>
                  )}
                </button>
              </>
            )}
            {/* History Button - only for regular prompts */}
            {selectedPrompt && !selectedPrompt.isSeries && (
              <button
                onClick={() => setIsHistoryOpen(true)}
                className="btn btn-secondary text-sm flex items-center gap-2"
                title="View version history"
              >
                <History className="w-4 h-4" />
                History
              </button>
            )}
            {/* Copy to Clipboard Button - only for regular prompts (series has its own copy) */}
            {selectedPrompt && !selectedPrompt.isSeries && (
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
                onClick={handleToggleLock}
                className={`btn text-sm flex items-center gap-2 ${
                  selectedPrompt.isLocked
                    ? "btn-secondary border-amber-500/50 text-amber-400"
                    : "btn-secondary"
                }`}
                title={selectedPrompt.isLocked ? "Unlock prompt for editing" : "Lock prompt (read-only)"}
              >
                {selectedPrompt.isLocked ? (
                  <>
                    <Lock className="w-4 h-4" />
                    Locked
                  </>
                ) : (
                  <>
                    <Unlock className="w-4 h-4" />
                    Lock
                  </>
                )}
              </button>
            )}
            {selectedPrompt && !selectedPrompt.isLocked && (
              <button
                onClick={() => handleDeletePrompt(selectedPrompt.id)}
                className="btn btn-danger text-sm"
              >
                Delete
              </button>
            )}
            {/* Save Button with Status Indicator - only for regular prompts */}
            {!selectedPrompt?.isSeries && (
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
            )}
          </div>
        </header>
        )}

        {/* Tab Bar */}
        {!isTabBarHidden && (
          <EditorTabBar
            tabs={openTabs}
            activeTabId={activeTabId}
            onSelectTab={setActiveTabId}
            onCloseTab={closeTab}
          />
        )}

        {/* Lock Banner - not shown for series (lock indicator is in series toolbar) */}
        {selectedPrompt?.isLocked && !selectedPrompt?.isSeries && (
          <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 border-b border-amber-500/30 text-amber-400 text-sm">
            <Lock className="w-4 h-4" />
            <span>This prompt is locked. Click &quot;Locked&quot; to unlock and edit.</span>
          </div>
        )}

        {/* Series View or Regular Editor */}
        {selectedPrompt?.isSeries ? (
          <PromptSeriesView
            items={selectedPrompt.seriesItems ?? []}
            promptId={selectedPrompt.id}
            isLocked={selectedPrompt.isLocked}
            onItemsChange={() => fetchPrompts(false)}
            title={editingTitle}
            onTitleChange={handleTitleChange}
            onToggleLock={handleToggleLock}
            onDelete={() => handleDeletePrompt(selectedPrompt.id)}
            variables={((selectedPrompt as any).seriesVariables as SeriesVariable[] | null) ?? []}
            onVariablesChange={handleVariablesChange}
          />
        ) : (
          <PromptEditor
            ref={editorRef}
            content={editingContent}
            onChange={handleContentChange}
            isLoading={isLoading}
            hasProject={!!selectedProjectId}
            hasPrompt={!!selectedPrompt}
            onUndoStateChange={setUndoState}
            isLocked={selectedPrompt?.isLocked ?? false}
          />
        )}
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
          const p = allPrompts.find((pr) => pr.id === promptId);
          if (p) setTimeout(() => openTab(p), 100);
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
          if (selectedPromptId) {
            fetch(`/api/prompts/${selectedPromptId}`)
              .then(res => res.json())
              .then(data => {
                setOpenTabs((prev) =>
                  prev.map((t) =>
                    t.promptId === selectedPromptId
                      ? { ...t, title: data.title, content: data.contentRegularPrompt, originalTitle: data.title, originalContent: data.contentRegularPrompt, hasUnsavedChanges: false }
                      : t
                  )
                );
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

      {/* Close Tab Confirmation Modal */}
      <ConfirmModal
        isOpen={closeTabConfirmation.isOpen}
        onClose={() => setCloseTabConfirmation({ isOpen: false, promptId: null, title: "" })}
        onConfirm={() => {
          if (closeTabConfirmation.promptId) removeTab(closeTabConfirmation.promptId);
          setCloseTabConfirmation({ isOpen: false, promptId: null, title: "" });
        }}
        title="Close Tab"
        message={`"${closeTabConfirmation.title}" has unsaved changes. Close anyway?`}
        confirmText="Close"
        cancelText="Cancel"
        variant="danger"
      />

      {/* Quick Control Panel */}
      <FloatingActionButton
        onClick={() => setIsQuickPanelOpen(!isQuickPanelOpen)}
        isOpen={isQuickPanelOpen}
        onPositionChange={setFabPosition}
      />
      <RadialMenu
        isOpen={isQuickPanelOpen}
        onClose={() => setIsQuickPanelOpen(false)}
        items={quickActions}
        anchorX={fabPosition.x + 24}
        anchorY={fabPosition.y + 24}
      />
    </div>
  );
}
