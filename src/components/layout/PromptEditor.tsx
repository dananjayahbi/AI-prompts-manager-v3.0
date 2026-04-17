"use client";

import { useEffect, useMemo, useRef, useCallback, useState, forwardRef, useImperativeHandle } from "react";
import { getEditorStats } from "@/lib/utils/editorStats";
import { BarChart3, Variable, Eye, EyeOff } from "lucide-react";
import { type SeriesVariable, resolveVariable } from "@/components/ui/VariablesModal";

export interface UndoState {
  undoCount: number;
  redoCount: number;
}

export interface PromptEditorHandle {
  undo: () => void;
  redo: () => void;
  insertAtCursor: (text: string) => void;
}

interface PromptEditorProps {
  content: string;
  onChange: (content: string) => void;
  isLoading: boolean;
  hasProject: boolean;
  hasPrompt: boolean;
  onUndoStateChange?: (state: UndoState) => void;
  isLocked?: boolean;
  isSeries?: boolean;
  onSeriesStats?: () => void;
  onVariables?: () => void;
  variables?: SeriesVariable[];
  currentIndex?: number;
  totalItems?: number;
}

const PromptEditor = forwardRef<PromptEditorHandle, PromptEditorProps>(({
  content,
  onChange,
  isLoading,
  hasProject,
  hasPrompt,
  onUndoStateChange,
  isLocked = false,
  isSeries = false,
  onSeriesStats,
  onVariables,
  variables = [],
  currentIndex = 0,
  totalItems = 0,
}, ref) => {
  const stats = useMemo(() => getEditorStats(content), [content]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Custom undo/redo stack
  const undoStackRef = useRef<string[]>([]);
  const redoStackRef = useRef<string[]>([]);
  const lastContentRef = useRef<string>(content);
  const snapshotTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isUndoRedoRef = useRef(false);
  const highlightRef = useRef<HTMLDivElement>(null);
  const [showVarValues, setShowVarValues] = useState(false);

  // Check if content has any variable patterns
  const hasVariablePatterns = useMemo(() => {
    return isSeries && variables.length > 0 && /\{\{[^}]+\}\}/.test(content);
  }, [isSeries, variables, content]);

  // Build highlighted HTML content
  const highlightedContent = useMemo(() => {
    if (!hasVariablePatterns) return null;
    // Escape HTML first
    let html = content
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    // Replace {{varName}} with highlighted spans
    for (const v of variables) {
      const escapedName = v.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp(`\\{\\{${escapedName}\\}\\}`, "g");
      if (showVarValues) {
        const resolved = resolveVariable(v, currentIndex, totalItems);
        const escapedResolved = resolved
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        html = html.replace(
          pattern,
          `<span class="variable-highlight-resolved">${escapedResolved}</span>`
        );
      } else {
        html = html.replace(
          pattern,
          `<span class="variable-highlight">{{${v.name}}}</span>`
        );
      }
    }
    // Add trailing newline so overlay height matches textarea
    return html + "\n";
  }, [content, variables, hasVariablePatterns, showVarValues, currentIndex, totalItems]);

  // Sync scroll between textarea and highlight overlay
  const handleScroll = useCallback(() => {
    if (textareaRef.current && highlightRef.current) {
      highlightRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  }, []);

  const updateUndoState = useCallback(() => {
    onUndoStateChange?.({
      undoCount: undoStackRef.current.length,
      redoCount: redoStackRef.current.length,
    });
  }, [onUndoStateChange]);

  // Capture snapshot on content change (debounced)
  useEffect(() => {
    if (isUndoRedoRef.current) {
      isUndoRedoRef.current = false;
      return;
    }
    if (snapshotTimeoutRef.current) clearTimeout(snapshotTimeoutRef.current);
    snapshotTimeoutRef.current = setTimeout(() => {
      if (content !== lastContentRef.current) {
        undoStackRef.current.push(lastContentRef.current);
        if (undoStackRef.current.length > 100) undoStackRef.current.shift();
        redoStackRef.current = [];
        lastContentRef.current = content;
        updateUndoState();
      }
    }, 500);
    return () => {
      if (snapshotTimeoutRef.current) clearTimeout(snapshotTimeoutRef.current);
    };
  }, [content, updateUndoState]);

  // Reset stacks when switching prompts
  useEffect(() => {
    undoStackRef.current = [];
    redoStackRef.current = [];
    lastContentRef.current = content;
    updateUndoState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPrompt]);

  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    // Flush any pending snapshot
    if (snapshotTimeoutRef.current) clearTimeout(snapshotTimeoutRef.current);
    if (content !== lastContentRef.current) {
      undoStackRef.current.push(lastContentRef.current);
      if (undoStackRef.current.length > 100) undoStackRef.current.shift();
      lastContentRef.current = content;
    }
    const previous = undoStackRef.current.pop()!;
    redoStackRef.current.push(lastContentRef.current);
    lastContentRef.current = previous;
    isUndoRedoRef.current = true;
    onChange(previous);
    updateUndoState();
  }, [content, onChange, updateUndoState]);

  const handleRedo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    const next = redoStackRef.current.pop()!;
    undoStackRef.current.push(lastContentRef.current);
    if (undoStackRef.current.length > 100) undoStackRef.current.shift();
    lastContentRef.current = next;
    isUndoRedoRef.current = true;
    onChange(next);
    updateUndoState();
  }, [onChange, updateUndoState]);

  const handleInsertAtCursor = useCallback((text: string) => {
    const ta = textareaRef.current;
    if (!ta) {
      onChange(content + text);
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const newContent = content.slice(0, start) + text + content.slice(end);
    onChange(newContent);
    // Restore cursor position after the inserted text
    requestAnimationFrame(() => {
      ta.selectionStart = ta.selectionEnd = start + text.length;
      ta.focus();
    });
  }, [content, onChange]);

  useImperativeHandle(ref, () => ({
    undo: handleUndo,
    redo: handleRedo,
    insertAtCursor: handleInsertAtCursor,
  }), [handleUndo, handleRedo, handleInsertAtCursor]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-primary-bg">
        <div className="text-text-muted">Loading...</div>
      </div>
    );
  }

  if (!hasProject) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-primary-bg text-center p-8">
        <svg
          className="w-20 h-20 text-text-secondary mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
          />
        </svg>
        <h2 className="text-xl font-semibold text-text-primary mb-2">
          Welcome to AI Prompts Manager
        </h2>
        <p className="text-text-muted max-w-md">
          Select a project from the sidebar to view and manage your prompts, or create a new project to get started.
        </p>
      </div>
    );
  }

  if (!hasPrompt) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-primary-bg text-center p-8">
        <svg
          className="w-20 h-20 text-text-secondary mb-4"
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
        <h2 className="text-xl font-semibold text-text-primary mb-2">
          Select a Prompt
        </h2>
        <p className="text-text-muted max-w-md">
          Choose a prompt from the list to view and edit, or click the + button to create a new prompt.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-primary-bg overflow-hidden relative">
      <div className="flex-1 relative overflow-hidden">
        {/* Highlight overlay - behind textarea */}
        {highlightedContent && (
          <div
            ref={highlightRef}
            className="absolute inset-0 p-6 text-sm leading-relaxed font-mono whitespace-pre-wrap wrap-break-word overflow-auto pointer-events-none text-text-primary"
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: highlightedContent }}
          />
        )}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => onChange(e.target.value)}
          readOnly={isLocked}
          onScroll={handleScroll}
          onKeyDown={(e) => {
            if (e.ctrlKey && e.key === "z" && !e.shiftKey) {
              e.preventDefault();
              handleUndo();
            } else if (e.ctrlKey && e.key === "z" && e.shiftKey) {
              e.preventDefault();
              handleRedo();
            }
          }}
          className={`relative z-10 flex-1 w-full h-full p-6 ${highlightedContent ? "bg-transparent text-transparent caret-text-primary" : "bg-primary-bg text-text-primary"} resize-none outline-none text-sm leading-relaxed font-mono ${isLocked ? "cursor-not-allowed opacity-75" : ""}`}
          placeholder="Enter your prompt content here..."
          spellCheck={false}
        />
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-secondary-bg border-t border-border text-xs text-text-muted font-mono">
        <div className="flex items-center gap-4">
          <span>Lines: {stats.lines}</span>
          <span className="text-border">|</span>
          <span>Words: {stats.words}</span>
          <span className="text-border">|</span>
          <span>Chars: {stats.characters}</span>
        </div>
        <div className="flex items-center gap-2">
          {isSeries && hasVariablePatterns && (
            <button
              onClick={() => setShowVarValues(!showVarValues)}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded transition-colors ${showVarValues ? "bg-purple-500/20 text-purple-400" : "hover:bg-border text-text-muted hover:text-purple-400"}`}
              title={showVarValues ? "Hide variable values" : "Show variable values"}
            >
              {showVarValues ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>Values</span>
            </button>
          )}
          {isSeries && onSeriesStats && (
            <button
              onClick={onSeriesStats}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded hover:bg-border transition-colors text-text-muted hover:text-accent"
              title="Series Stats"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Stats</span>
            </button>
          )}
          {isSeries && onVariables && (
            <button
              onClick={onVariables}
              className="flex items-center gap-1.5 px-2 py-0.5 rounded hover:bg-border transition-colors text-text-muted hover:text-purple-400"
              title="Variables"
            >
              <Variable className="w-3.5 h-3.5" />
              <span>Variables</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
});

PromptEditor.displayName = "PromptEditor";
export default PromptEditor;
