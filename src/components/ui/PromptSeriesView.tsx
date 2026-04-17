"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { PromptSeriesItem } from "@/generated/prisma";
import PromptEditor, { type PromptEditorHandle } from "@/components/layout/PromptEditor";
import EmojiPicker from "@/components/ui/EmojiPicker";
import SeriesStatsModal from "@/components/ui/SeriesStatsModal";
import SeriesNavigatorModal from "@/components/ui/SeriesNavigatorModal";
import VariablesModal, { type SeriesVariable, resolveAllVariables } from "@/components/ui/VariablesModal";
import {
  Copy,
  Check,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  RotateCcw,
  Lock,
  Unlock,
  Save,
  Loader2,
  List,
} from "lucide-react";

interface PromptSeriesViewProps {
  items: PromptSeriesItem[];
  promptId: string;
  isLocked: boolean;
  onItemsChange: () => void;
  title: string;
  onTitleChange: (title: string) => void;
  onToggleLock: () => void;
  onDelete: () => void;
  variables: SeriesVariable[];
  onVariablesChange: (variables: SeriesVariable[]) => void;
}

export default function PromptSeriesView({
  items,
  promptId,
  isLocked,
  onItemsChange,
  title,
  onTitleChange,
  onToggleLock,
  onDelete,
  variables,
  onVariablesChange,
}: PromptSeriesViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingContent, setEditingContent] = useState("");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const editorRef = useRef<PromptEditorHandle>(null);
  const autoSaveIntervalRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const lastFocusRef = useRef<"title" | "editor">("editor");

  const [isMarkingUsed, setIsMarkingUsed] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isNavigatorOpen, setIsNavigatorOpen] = useState(false);
  const [isVariablesOpen, setIsVariablesOpen] = useState(false);
  const [editingItemTitle, setEditingItemTitle] = useState("");

  const totalCount = items.length;
  const usedCount = items.filter((i) => i.usedAt !== null).length;
  const currentItem = items[currentIndex] ?? null;

  // Sync editor content when switching items or items change
  useEffect(() => {
    if (currentItem) {
      setEditingContent(currentItem.content);
      setEditingItemTitle(currentItem.title ?? "");
      setHasUnsavedChanges(false);
    } else {
      setEditingContent("");
      setEditingItemTitle("");
      setHasUnsavedChanges(false);
    }
  }, [currentItem?.id, currentItem?.content]);

  // Auto-navigate to first unused item on initial load
  useEffect(() => {
    if (items.length > 0) {
      const firstUnusedIdx = items.findIndex((i) => i.usedAt === null);
      if (firstUnusedIdx >= 0) {
        setCurrentIndex(firstUnusedIdx);
      }
    }
  }, [items.length === 0]); // Only on transition from 0 -> N items

  // Save content to server
  const saveContent = useCallback(
    async (content: string) => {
      if (!currentItem) return;
      const contentChanged = content !== currentItem.content;
      const titleChanged = editingItemTitle !== (currentItem.title ?? "");
      if (!contentChanged && !titleChanged) {
        setHasUnsavedChanges(false);
        return;
      }
      setIsSaving(true);
      try {
        const payload: Record<string, string> = { itemId: currentItem.id };
        if (contentChanged) payload.content = content;
        if (titleChanged) payload.title = editingItemTitle;
        await fetch(`/api/prompts/${promptId}/series`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        setHasUnsavedChanges(false);
        onItemsChange();
      } finally {
        setIsSaving(false);
      }
    },
    [currentItem, promptId, onItemsChange, editingItemTitle]
  );

  // Manual save handler
  const handleManualSave = useCallback(() => {
    if (hasUnsavedChanges && currentItem) {
      saveContent(editingContent);
    }
  }, [hasUnsavedChanges, currentItem, editingContent, saveContent]);

  const handleContentChange = useCallback(
    (content: string) => {
      setEditingContent(content);
      setHasUnsavedChanges(true);
    },
    []
  );

  // Auto-save every 5 minutes
  useEffect(() => {
    autoSaveIntervalRef.current = setInterval(() => {
      if (hasUnsavedChanges && currentItem) {
        saveContent(editingContent);
      }
    }, 5 * 60 * 1000);
    return () => {
      if (autoSaveIntervalRef.current) clearInterval(autoSaveIntervalRef.current);
    };
  }, [hasUnsavedChanges, currentItem, editingContent, saveContent]);

  // Save before navigating away (background, non-blocking)
  const saveBeforeNav = useCallback(() => {
    if (hasUnsavedChanges && currentItem) {
      // Fire in background — don't block navigation
      saveContent(editingContent);
    }
  }, [hasUnsavedChanges, currentItem, editingContent, saveContent]);

  const handleCopy = async () => {
    if (!currentItem) return;
    const resolved = resolveAllVariables(editingContent, variables, currentIndex, totalCount);
    await navigator.clipboard.writeText(resolved);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleMarkUsed = useCallback(async () => {
    if (!currentItem || isLocked || isMarkingUsed) return;
    setIsMarkingUsed(true);
    // Fire in background — don't await before allowing user to move on
    fetch(`/api/prompts/${promptId}/series`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: currentItem.id,
        usedAt: currentItem.usedAt ? null : new Date().toISOString(),
      }),
    })
      .then(() => onItemsChange())
      .finally(() => setIsMarkingUsed(false));
  }, [currentItem, isLocked, isMarkingUsed, promptId, onItemsChange]);

  // Ctrl+S keybinding for save, Ctrl+M for mark used/unused
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (hasUnsavedChanges && currentItem) {
          saveContent(editingContent);
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === "m") {
        e.preventDefault();
        handleMarkUsed();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [hasUnsavedChanges, currentItem, editingContent, saveContent, handleMarkUsed]);

  const handleNext = () => {
    if (currentIndex < totalCount - 1) {
      saveBeforeNav();
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      saveBeforeNav();
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleAddItem = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await fetch(`/api/prompts/${promptId}/series`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: ["Enter your prompt content here..."] }),
      });
      onItemsChange();
      // Navigate to the new item (will be last)
      setCurrentIndex(items.length);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteItem = async () => {
    if (!currentItem || isLocked) return;
    await fetch(`/api/prompts/${promptId}/series?itemId=${currentItem.id}`, {
      method: "DELETE",
    });
    if (currentIndex >= items.length - 1 && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
    onItemsChange();
  };

  const handleResetAll = async () => {
    for (const item of items) {
      if (item.usedAt) {
        await fetch(`/api/prompts/${promptId}/series`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemId: item.id, usedAt: null }),
        });
      }
    }
    onItemsChange();
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Series header with title + all controls */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-secondary-bg">
        {/* Prev/Next navigation - LEFT side */}
        <div className="flex items-center gap-0.5">
          <button
            onClick={handlePrev}
            disabled={currentIndex === 0 || totalCount === 0}
            className="p-1 rounded hover:bg-border disabled:opacity-30 transition-colors"
            title="Previous item"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs text-text-muted min-w-15 text-center">
            {totalCount > 0 ? `${currentIndex + 1}/${totalCount}` : "0/0"}
          </span>
          <button
            onClick={handleNext}
            disabled={currentIndex >= totalCount - 1 || totalCount === 0}
            className="p-1 rounded hover:bg-border disabled:opacity-30 transition-colors"
            title="Next item"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Used count */}
        <span className="text-xs text-text-muted">
          {usedCount}/{totalCount}
        </span>

        {/* Divider */}
        <div className="w-px h-5 bg-border" />

        {/* Title input */}
        <div className="flex items-center gap-1 min-w-0 flex-1">
          <input
            ref={titleInputRef}
            type="text"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            onFocus={() => { lastFocusRef.current = "title"; }}
            readOnly={isLocked}
            className={`text-sm font-semibold bg-transparent border-none outline-none text-text-primary min-w-0 shrink ${isLocked ? "cursor-not-allowed opacity-75" : ""}`}
            placeholder="Prompt title"
            style={{ width: `${Math.max(4, title.length + 1)}ch` }}
          />
          {/* Arrow + item title */}
          {currentItem && (
            <>
              <span className="text-text-muted/50 text-xs shrink-0">→</span>
              <input
                type="text"
                value={editingItemTitle}
                onChange={(e) => {
                  setEditingItemTitle(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                onFocus={() => { lastFocusRef.current = "title"; }}
                readOnly={isLocked}
                className={`text-xs bg-transparent border-none outline-none text-text-muted min-w-0 flex-1 ${isLocked ? "cursor-not-allowed opacity-75" : ""}`}
                placeholder={`#${currentIndex + 1}`}
              />
            </>
          )}
          {!isLocked && (
            <EmojiPicker
              onEmojiSelect={(emoji) => {
                if (lastFocusRef.current === "title") {
                  const input = titleInputRef.current;
                  if (input) {
                    const start = input.selectionStart ?? title.length;
                    const end = input.selectionEnd ?? title.length;
                    const newTitle = title.slice(0, start) + emoji + title.slice(end);
                    onTitleChange(newTitle);
                    requestAnimationFrame(() => {
                      input.selectionStart = input.selectionEnd = start + emoji.length;
                      input.focus();
                    });
                  } else {
                    onTitleChange(title + emoji);
                  }
                } else {
                  editorRef.current?.insertAtCursor(emoji);
                }
              }}
            />
          )}
          {/* Navigator button */}
          <button
            onClick={() => setIsNavigatorOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-accent/15 border border-accent/30 text-accent hover:bg-accent/25 transition-all"
            title="Browse all items"
          >
            <List className="w-4 h-4" />
            <span className="text-xs font-medium">Browse</span>
          </button>
        </div>

        {/* Unsaved indicator + Save button */}
        {hasUnsavedChanges ? (
          <button
            onClick={handleManualSave}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-400 hover:bg-amber-500/25 hover:text-amber-300 transition-all"
            title="Save (Ctrl+S)"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span className="text-xs font-medium">Save</span>
          </button>
        ) : (
          <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" title="All saved" />
        )}

        {/* Divider */}
        <div className="w-px h-5 bg-border" />

        {/* Action buttons */}
        {/* Copy */}
        {currentItem && (
          <button
            onClick={handleCopy}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition-all ${
              copied
                ? "bg-green-500/15 border-green-500/30 text-green-400"
                : "bg-border/40 border-border text-text-muted hover:bg-border hover:text-text-primary"
            }`}
            title="Copy content"
          >
            {copied ? (
              <Check className="w-4 h-4" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span className="text-xs font-medium">{copied ? "Copied" : "Copy"}</span>
          </button>
        )}

        {/* Mark as used */}
        {currentItem && !isLocked && (
          <button
            onClick={handleMarkUsed}
            disabled={isMarkingUsed}
            className={`p-1.5 rounded hover:bg-border transition-colors ${
              isMarkingUsed
                ? "opacity-50 cursor-wait"
                : currentItem.usedAt
                ? "text-green-400 hover:text-text-primary"
                : "text-text-muted hover:text-green-400"
            }`}
            title={isMarkingUsed ? "Updating..." : currentItem.usedAt ? "Mark as unused" : "Mark as used"}
          >
            <CheckCircle2 className={`w-4 h-4 ${isMarkingUsed ? "animate-pulse" : ""}`} />
          </button>
        )}

        {/* Reset all */}
        {usedCount > 0 && !isLocked && (
          <button
            onClick={handleResetAll}
            className="p-1.5 rounded hover:bg-border transition-colors text-text-muted hover:text-text-primary"
            title="Reset all to unused"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}

        {/* Delete current item */}
        {currentItem && !isLocked && (
          <button
            onClick={handleDeleteItem}
            className="p-1.5 rounded hover:bg-border transition-colors text-text-muted hover:text-danger"
            title="Delete this item"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        {/* Add item */}
        {!isLocked && (
          <button
            onClick={handleAddItem}
            disabled={isSubmitting}
            className={`p-1.5 rounded hover:bg-border transition-colors text-accent ${isSubmitting ? "opacity-50 cursor-wait" : ""}`}
            title="Add new item"
          >
            <Plus className={`w-4 h-4 ${isSubmitting ? "animate-pulse" : ""}`} />
          </button>
        )}

        {/* Divider */}
        <div className="w-px h-5 bg-border" />

        {/* Lock/Unlock */}
        <button
          onClick={onToggleLock}
          className={`p-1.5 rounded hover:bg-border transition-colors ${
            isLocked ? "text-amber-400" : "text-text-muted hover:text-text-primary"
          }`}
          title={isLocked ? "Unlock prompt" : "Lock prompt"}
        >
          {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
        </button>

        {/* Delete entire series */}
        {!isLocked && (
          <button
            onClick={onDelete}
            className="p-1.5 rounded hover:bg-border transition-colors text-text-muted hover:text-danger"
            title="Delete series prompt"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Used banner for current item */}
      {currentItem?.usedAt && (
        <div className="flex items-center gap-1.5 px-4 py-1.5 bg-green-500/10 border-b border-green-500/20 text-green-400 text-xs">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Used on {new Date(currentItem.usedAt).toLocaleString()}
        </div>
      )}

      {/* Editor area - same as regular prompt editing */}
      {totalCount === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center bg-primary-bg text-text-muted">
          <p className="text-sm mb-2">No series items yet.</p>
          {!isLocked && (
            <button
              onClick={handleAddItem}
              disabled={isSubmitting}
              className="text-sm text-accent hover:text-accent/80 flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Add your first item
            </button>
          )}
        </div>
      ) : (
        <div onFocus={() => { lastFocusRef.current = "editor"; }} className="flex-1 flex flex-col overflow-hidden">
        <PromptEditor
          ref={editorRef}
          content={editingContent}
          onChange={handleContentChange}
          isLoading={false}
          hasProject={true}
          hasPrompt={true}
          isLocked={isLocked}
          isSeries={true}
          onSeriesStats={() => setIsStatsOpen(true)}
          onVariables={() => setIsVariablesOpen(true)}
          variables={variables}
          currentIndex={currentIndex}
          totalItems={totalCount}
        />
        </div>
      )}

      {/* Bottom timeline - fisheye effect */}
      {totalCount > 0 && (
        <div className="border-t border-border px-4 py-3 bg-primary-bg">
          <div className="flex items-center w-full py-1.5">
            {items.map((item, idx) => {
              const distance = Math.abs(idx - currentIndex);
              // Fisheye: nearby dots get more space, far dots get compressed
              // Scale from 1.0 (current) down to 0.1 (far away)
              const scale = Math.max(0.1, 1 / (1 + distance * 0.4));
              // Dot size: current = 8px, nearby = 7px, far = 5px
              const dotSize = idx === currentIndex ? 8 : Math.max(5, Math.round(7 * scale));
              // Flex grow for spacing: nearby items get more space
              const flexGrow = idx === items.length - 1 ? 0 : scale;

              return (
                <div
                  key={item.id}
                  className="flex items-center"
                  style={{
                    flex: `${flexGrow} 0 auto`,
                    transition: "flex 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                  }}
                >
                  <button
                    onClick={() => {
                      saveBeforeNav();
                      setCurrentIndex(idx);
                    }}
                    className={`shrink-0 rounded-full ${
                      idx === currentIndex
                        ? "ring-1 ring-offset-1 ring-offset-background"
                        : ""
                    } ${
                      item.usedAt
                        ? idx === currentIndex
                          ? "bg-accent ring-accent/60"
                          : "bg-accent/70"
                        : idx === currentIndex
                        ? "bg-text-muted ring-text-muted/60"
                        : "bg-border hover:bg-text-muted"
                    }`}
                    style={{
                      width: dotSize,
                      height: dotSize,
                      transition: "width 0.4s cubic-bezier(0.4, 0, 0.2, 1), height 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                    }}
                    title={`Item ${idx + 1}${item.usedAt ? " (used)" : ""}`}
                  />
                  {/* Connecting line - only colored if BOTH edge dots are used */}
                  {idx < items.length - 1 && (
                    <div
                      className={`h-px flex-1 ${
                        item.usedAt && items[idx + 1]?.usedAt ? "bg-accent/50" : "bg-border"
                      }`}
                      style={{
                        minWidth: Math.max(2, Math.round(12 * scale)),
                        transition: "min-width 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Series Stats Modal */}
      <SeriesStatsModal
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        items={items}
        title={title}
        currentIndex={currentIndex}
        onNavigate={(idx) => {
          saveBeforeNav();
          setCurrentIndex(idx);
        }}
      />

      {/* Series Navigator Modal */}
      <SeriesNavigatorModal
        isOpen={isNavigatorOpen}
        onClose={() => setIsNavigatorOpen(false)}
        items={items}
        currentIndex={currentIndex}
        onNavigate={(idx) => {
          saveBeforeNav();
          setCurrentIndex(idx);
        }}
      />

      {/* Variables Modal */}
      <VariablesModal
        isOpen={isVariablesOpen}
        onClose={() => setIsVariablesOpen(false)}
        variables={variables}
        onVariablesChange={onVariablesChange}
        onInsertVariable={(name) => {
          editorRef.current?.insertAtCursor(`{{${name}}}`);
        }}
        currentIndex={currentIndex}
        totalItems={totalCount}
      />
    </div>
  );
}
