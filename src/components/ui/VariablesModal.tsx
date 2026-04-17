"use client";

import { useState, useEffect, useRef } from "react";
import {
  X,
  Plus,
  Trash2,
  Variable,
  Hash,
  Type,
  Calendar,
  Clock,
  Shuffle,
  List,
  Fingerprint,
  ArrowUpDown,
  LetterText,
  Copy,
  Check,
  Save,
  Undo2,
} from "lucide-react";

// ── Variable Type Definitions ──────────────────────────────────

export type VariableType =
  | "text"
  | "increment_number"
  | "increment_letter"
  | "date"
  | "time"
  | "datetime"
  | "random_number"
  | "sequence"
  | "prompt_index"
  | "uuid"
  | "prefix_number"
  | "padded_number";

export interface SeriesVariable {
  id: string;
  name: string;
  type: VariableType;
  // Type-specific config
  value?: string; // text
  start?: number; // increment_number, padded_number
  step?: number; // increment_number
  format?: string; // date, time, datetime, prefix_number, padded_number
  min?: number; // random_number
  max?: number; // random_number
  values?: string[]; // sequence
  prefix?: string; // prefix_number
  padLength?: number; // padded_number
  uppercase?: boolean; // increment_letter
}

const VARIABLE_TYPES: { type: VariableType; label: string; description: string; icon: React.ReactNode }[] = [
  { type: "text", label: "Static Text", description: "Fixed text value reused across prompts", icon: <Type className="w-4 h-4" /> },
  { type: "increment_number", label: "Auto Number", description: "Auto-increments per prompt (1, 2, 3...)", icon: <Hash className="w-4 h-4" /> },
  { type: "increment_letter", label: "Auto Letter", description: "Auto-increments alphabetically (A, B, C...)", icon: <LetterText className="w-4 h-4" /> },
  { type: "date", label: "Current Date", description: "Today's date in custom format", icon: <Calendar className="w-4 h-4" /> },
  { type: "time", label: "Current Time", description: "Current time in custom format", icon: <Clock className="w-4 h-4" /> },
  { type: "datetime", label: "Date + Time", description: "Combined date and time", icon: <Calendar className="w-4 h-4" /> },
  { type: "random_number", label: "Random Number", description: "Random number within a range", icon: <Shuffle className="w-4 h-4" /> },
  { type: "sequence", label: "Sequence / Cycle", description: "Cycles through a list of values", icon: <List className="w-4 h-4" /> },
  { type: "prompt_index", label: "Prompt Index", description: "Current prompt number (1-based)", icon: <ArrowUpDown className="w-4 h-4" /> },
  { type: "uuid", label: "Unique ID", description: "Generates a unique identifier", icon: <Fingerprint className="w-4 h-4" /> },
  { type: "prefix_number", label: "Prefix + Number", description: "Prefix with auto-increment (IMG-001)", icon: <Hash className="w-4 h-4" /> },
  { type: "padded_number", label: "Padded Number", description: "Zero-padded auto-increment (001, 002)", icon: <Hash className="w-4 h-4" /> },
];

// ── Variable Resolution ────────────────────────────────────────

export function resolveVariable(
  variable: SeriesVariable,
  promptIndex: number, // 0-based
  totalItems: number
): string {
  switch (variable.type) {
    case "text":
      return variable.value ?? "";

    case "increment_number": {
      const start = variable.start ?? 1;
      const step = variable.step ?? 1;
      return String(start + promptIndex * step);
    }

    case "increment_letter": {
      const idx = promptIndex % 26;
      const letter = String.fromCharCode(65 + idx);
      return variable.uppercase !== false ? letter : letter.toLowerCase();
    }

    case "date": {
      const fmt = variable.format || "YYYY-MM-DD";
      return formatDate(new Date(), fmt);
    }

    case "time": {
      const fmt = variable.format || "HH:mm:ss";
      return formatTime(new Date(), fmt);
    }

    case "datetime": {
      const fmt = variable.format || "YYYY-MM-DD HH:mm";
      return formatDateTime(new Date(), fmt);
    }

    case "random_number": {
      const min = variable.min ?? 1;
      const max = variable.max ?? 100;
      return String(Math.floor(Math.random() * (max - min + 1)) + min);
    }

    case "sequence": {
      if (!variable.values?.length) return "";
      return variable.values[promptIndex % variable.values.length];
    }

    case "prompt_index":
      return String(promptIndex + 1);

    case "uuid":
      return crypto.randomUUID();

    case "prefix_number": {
      const prefix = variable.prefix ?? "ITEM-";
      const start = variable.start ?? 1;
      const padLen = variable.padLength ?? 3;
      const num = start + promptIndex;
      return prefix + String(num).padStart(padLen, "0");
    }

    case "padded_number": {
      const start = variable.start ?? 1;
      const step = variable.step ?? 1;
      const padLen = variable.padLength ?? 3;
      const num = start + promptIndex * step;
      return String(num).padStart(padLen, "0");
    }

    default:
      return "";
  }
}

export function resolveAllVariables(
  content: string,
  variables: SeriesVariable[],
  promptIndex: number,
  totalItems: number
): string {
  let result = content;
  for (const v of variables) {
    const pattern = new RegExp(`\\{\\{${escapeRegex(v.name)}\\}\\}`, "g");
    result = result.replace(pattern, resolveVariable(v, promptIndex, totalItems));
  }
  return result;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatDate(d: Date, fmt: string): string {
  return fmt
    .replace("YYYY", String(d.getFullYear()))
    .replace("MM", String(d.getMonth() + 1).padStart(2, "0"))
    .replace("DD", String(d.getDate()).padStart(2, "0"));
}

function formatTime(d: Date, fmt: string): string {
  return fmt
    .replace("HH", String(d.getHours()).padStart(2, "0"))
    .replace("mm", String(d.getMinutes()).padStart(2, "0"))
    .replace("ss", String(d.getSeconds()).padStart(2, "0"));
}

function formatDateTime(d: Date, fmt: string): string {
  return formatTime(d, formatDate(d, fmt));
}

// ── Modal Component ────────────────────────────────────────────

interface VariablesModalProps {
  isOpen: boolean;
  onClose: () => void;
  variables: SeriesVariable[];
  onVariablesChange: (variables: SeriesVariable[]) => void;
  onInsertVariable: (variableName: string) => void;
  currentIndex: number;
  totalItems: number;
}

export default function VariablesModal({
  isOpen,
  onClose,
  variables,
  onVariablesChange,
  onInsertVariable,
  currentIndex,
  totalItems,
}: VariablesModalProps) {
  const [animateIn, setAnimateIn] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [draftVariables, setDraftVariables] = useState<SeriesVariable[]>(variables);
  const [isDirty, setIsDirty] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Sync draft with props when modal opens or variables change externally
  useEffect(() => {
    if (isOpen) {
      setDraftVariables(variables);
      setIsDirty(false);
    }
  }, [isOpen, variables]);

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => setAnimateIn(true));
    } else {
      setAnimateIn(false);
      setEditingId(null);
      setShowTypeSelector(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showTypeSelector) setShowTypeSelector(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose, showTypeSelector]);

  const handleSave = () => {
    onVariablesChange(draftVariables);
    setIsDirty(false);
  };

  const handleDiscard = () => {
    setDraftVariables(variables);
    setIsDirty(false);
    setEditingId(null);
  };

  const addVariable = (type: VariableType) => {
    const existing = draftVariables.map((v) => v.name);
    let name = "var";
    let i = 1;
    while (existing.includes(name + i)) i++;
    name = name + i;

    const newVar: SeriesVariable = {
      id: crypto.randomUUID(),
      name,
      type,
      ...(type === "text" ? { value: "" } : {}),
      ...(type === "increment_number" ? { start: 1, step: 1 } : {}),
      ...(type === "increment_letter" ? { uppercase: true } : {}),
      ...(type === "date" ? { format: "YYYY-MM-DD" } : {}),
      ...(type === "time" ? { format: "HH:mm:ss" } : {}),
      ...(type === "datetime" ? { format: "YYYY-MM-DD HH:mm" } : {}),
      ...(type === "random_number" ? { min: 1, max: 100 } : {}),
      ...(type === "sequence" ? { values: ["value1", "value2", "value3"] } : {}),
      ...(type === "prefix_number" ? { prefix: "ITEM-", start: 1, padLength: 3 } : {}),
      ...(type === "padded_number" ? { start: 1, step: 1, padLength: 3 } : {}),
    };

    setDraftVariables([...draftVariables, newVar]);
    setIsDirty(true);
    setShowTypeSelector(false);
    setEditingId(newVar.id);
    setTimeout(() => nameInputRef.current?.focus(), 100);
  };

  const updateVariable = (id: string, updates: Partial<SeriesVariable>) => {
    setDraftVariables(
      draftVariables.map((v) => (v.id === id ? { ...v, ...updates } : v))
    );
    setIsDirty(true);
  };

  const deleteVariable = (id: string) => {
    setDraftVariables(draftVariables.filter((v) => v.id !== id));
    setIsDirty(true);
    if (editingId === id) setEditingId(null);
  };

  const handleCopyTag = (name: string) => {
    navigator.clipboard.writeText(`{{${name}}}`);
    setCopiedTag(name);
    setTimeout(() => setCopiedTag(null), 1500);
  };

  const handleInsertAndClose = (name: string) => {
    onInsertVariable(name);
    onClose();
  };

  if (!isOpen) return null;

  const editingVar = draftVariables.find((v) => v.id === editingId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 ${
          animateIn ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className={`relative z-10 w-full max-w-6xl h-[85vh] mx-4 bg-secondary-bg border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
          animateIn
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-4"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
              <Variable className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-text-primary">Series Variables</h2>
              <p className="text-xs text-text-muted">
                Use <code className="text-accent">{`{{name}}`}</code> in your prompts - resolved when copying
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isDirty && (
              <>
                <button
                  onClick={handleDiscard}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border hover:bg-border/50 transition-colors text-text-muted text-xs"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Discard
                </button>
                <button
                  onClick={handleSave}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/15 border border-accent/30 text-accent text-xs hover:bg-accent/25 transition-all"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-border transition-colors text-text-muted hover:text-text-primary"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 min-h-0">
          {/* Left: Variable list */}
          <div className="w-1/2 border-r border-border flex flex-col">
            <div className="flex items-center justify-between px-4 py-2 border-b border-border/50">
              <span className="text-[10px] text-text-muted uppercase tracking-wider">
                {draftVariables.length} variable{draftVariables.length !== 1 ? "s" : ""}
                {isDirty && <span className="ml-1 text-amber-400">(unsaved)</span>}
              </span>
              <button
                onClick={() => setShowTypeSelector(true)}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-accent/15 border border-accent/30 text-accent text-xs hover:bg-accent/25 transition-all"
              >
                <Plus className="w-3 h-3" />
                Add
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {draftVariables.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-text-muted">
                  <Variable className="w-8 h-8 mb-2 opacity-30" />
                  <p className="text-sm">No variables yet</p>
                  <p className="text-xs mt-1">Click "Add" to create one</p>
                </div>
              ) : (
                draftVariables.map((v) => {
                  const typeInfo = VARIABLE_TYPES.find((t) => t.type === v.type);
                  const preview = resolveVariable(v, currentIndex, totalItems);
                  const isSelected = editingId === v.id;

                  return (
                    <div
                      key={v.id}
                      onClick={() => setEditingId(v.id)}
                      className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer border-l-2 transition-all duration-150 hover:bg-border/30 ${
                        isSelected
                          ? "bg-accent/5 border-accent"
                          : "border-transparent"
                      }`}
                    >
                      <div className="text-text-muted shrink-0">{typeInfo?.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-text-primary truncate">
                            {v.name}
                          </span>
                          <code className="text-[10px] text-accent bg-accent/10 px-1 rounded">
                            {`{{${v.name}}}`}
                          </code>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-text-muted">{typeInfo?.label}</span>
                          <span className="text-[10px] text-text-muted">→</span>
                          <span className="text-[10px] text-accent truncate">{preview}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleInsertAndClose(v.name);
                          }}
                          className="p-1 rounded hover:bg-accent/20 text-accent transition-colors"
                          title="Insert into editor"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyTag(v.name);
                          }}
                          className="p-1 rounded hover:bg-border text-text-muted transition-colors"
                          title="Copy tag"
                        >
                          {copiedTag === v.name ? (
                            <Check className="w-3 h-3 text-green-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteVariable(v.id);
                          }}
                          className="p-1 rounded hover:bg-danger/20 text-text-muted hover:text-danger transition-colors"
                          title="Delete variable"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Editor panel */}
          <div className="w-1/2 flex flex-col">
            {editingVar ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <h3 className="text-xs font-medium text-text-muted uppercase tracking-wider mb-3">
                  Configure Variable
                </h3>

                {/* Name */}
                <div>
                  <label className="block text-xs text-text-muted mb-1">Name</label>
                  <input
                    ref={nameInputRef}
                    type="text"
                    value={editingVar.name}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[^a-zA-Z0-9_]/g, "");
                      updateVariable(editingVar.id, { name: val });
                    }}
                    className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors"
                  />
                  <p className="text-[10px] text-text-muted mt-1">
                    Use as: <code className="text-accent">{`{{${editingVar.name}}}`}</code>
                  </p>
                </div>

                {/* Type label */}
                <div>
                  <label className="block text-xs text-text-muted mb-1">Type</label>
                  <span className="text-sm text-text-primary">
                    {VARIABLE_TYPES.find((t) => t.type === editingVar.type)?.label}
                  </span>
                </div>

                {/* Type-specific config */}
                {editingVar.type === "text" && (
                  <div>
                    <label className="block text-xs text-text-muted mb-1">Value</label>
                    <textarea
                      value={editingVar.value ?? ""}
                      onChange={(e) => updateVariable(editingVar.id, { value: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent transition-colors resize-none"
                      rows={3}
                      placeholder="Enter text value..."
                    />
                  </div>
                )}

                {editingVar.type === "increment_number" && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-text-muted mb-1">Start</label>
                        <input
                          type="number"
                          value={editingVar.start ?? 1}
                          onChange={(e) => updateVariable(editingVar.id, { start: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-text-muted mb-1">Step</label>
                        <input
                          type="number"
                          value={editingVar.step ?? 1}
                          onChange={(e) => updateVariable(editingVar.id, { step: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                        />
                      </div>
                    </div>
                  </>
                )}

                {editingVar.type === "increment_letter" && (
                  <div>
                    <label className="flex items-center gap-2 text-xs text-text-muted">
                      <input
                        type="checkbox"
                        checked={editingVar.uppercase !== false}
                        onChange={(e) => updateVariable(editingVar.id, { uppercase: e.target.checked })}
                        className="accent-accent"
                      />
                      Uppercase (A, B, C vs a, b, c)
                    </label>
                  </div>
                )}

                {(editingVar.type === "date" || editingVar.type === "time" || editingVar.type === "datetime") && (
                  <div>
                    <label className="block text-xs text-text-muted mb-1">Format</label>
                    <input
                      type="text"
                      value={editingVar.format ?? ""}
                      onChange={(e) => updateVariable(editingVar.id, { format: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                    />
                    <p className="text-[10px] text-text-muted mt-1">
                      Tokens: YYYY, MM, DD, HH, mm, ss
                    </p>
                  </div>
                )}

                {editingVar.type === "random_number" && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-text-muted mb-1">Min</label>
                      <input
                        type="number"
                        value={editingVar.min ?? 1}
                        onChange={(e) => updateVariable(editingVar.id, { min: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-text-muted mb-1">Max</label>
                      <input
                        type="number"
                        value={editingVar.max ?? 100}
                        onChange={(e) => updateVariable(editingVar.id, { max: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                      />
                    </div>
                  </div>
                )}

                {editingVar.type === "sequence" && (
                  <div>
                    <label className="block text-xs text-text-muted mb-1">Values (one per line)</label>
                    <textarea
                      value={(editingVar.values ?? []).join("\n")}
                      onChange={(e) =>
                        updateVariable(editingVar.id, { values: e.target.value.split("\n") })
                      }
                      className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent resize-none font-mono"
                      rows={5}
                      placeholder={"value1\nvalue2\nvalue3"}
                    />
                    <p className="text-[10px] text-text-muted mt-1">
                      Cycles through values: prompt 1 → value1, prompt 2 → value2, etc.
                    </p>
                  </div>
                )}

                {editingVar.type === "prefix_number" && (
                  <>
                    <div>
                      <label className="block text-xs text-text-muted mb-1">Prefix</label>
                      <input
                        type="text"
                        value={editingVar.prefix ?? "ITEM-"}
                        onChange={(e) => updateVariable(editingVar.id, { prefix: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-text-muted mb-1">Start</label>
                        <input
                          type="number"
                          value={editingVar.start ?? 1}
                          onChange={(e) => updateVariable(editingVar.id, { start: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-text-muted mb-1">Pad Length</label>
                        <input
                          type="number"
                          value={editingVar.padLength ?? 3}
                          onChange={(e) => updateVariable(editingVar.id, { padLength: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                          min={1}
                          max={10}
                        />
                      </div>
                    </div>
                  </>
                )}

                {editingVar.type === "padded_number" && (
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-text-muted mb-1">Start</label>
                      <input
                        type="number"
                        value={editingVar.start ?? 1}
                        onChange={(e) => updateVariable(editingVar.id, { start: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-text-muted mb-1">Step</label>
                      <input
                        type="number"
                        value={editingVar.step ?? 1}
                        onChange={(e) => updateVariable(editingVar.id, { step: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-text-muted mb-1">Pad Length</label>
                      <input
                        type="number"
                        value={editingVar.padLength ?? 3}
                        onChange={(e) => updateVariable(editingVar.id, { padLength: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 rounded-md bg-primary-bg border border-border text-sm text-text-primary outline-none focus:border-accent"
                        min={1}
                        max={10}
                      />
                    </div>
                  </div>
                )}

                {/* Preview */}
                <div className="pt-2 border-t border-border/50">
                  <label className="block text-xs text-text-muted mb-1">Preview (current prompt)</label>
                  <div className="px-3 py-2 rounded-md bg-primary-bg border border-border text-sm font-mono text-accent">
                    {resolveVariable(editingVar, currentIndex, totalItems) || <span className="text-text-muted italic">empty</span>}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-text-muted">
                <Variable className="w-8 h-8 mb-2 opacity-30" />
                <p className="text-sm">Select a variable to configure</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Type selector overlay */}
      {showTypeSelector && (
        <div className="fixed inset-0 z-60 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowTypeSelector(false)}
          />
          <div className="relative z-10 w-full max-w-sm mx-4 bg-secondary-bg border border-border rounded-xl shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-semibold text-text-primary">Choose Variable Type</h3>
              <button
                onClick={() => setShowTypeSelector(false)}
                className="p-1 rounded hover:bg-border text-text-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {VARIABLE_TYPES.map((t) => (
                <button
                  key={t.type}
                  onClick={() => addVariable(t.type)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-border/30 transition-colors text-left"
                >
                  <div className="text-accent shrink-0">{t.icon}</div>
                  <div>
                    <div className="text-sm text-text-primary">{t.label}</div>
                    <div className="text-[10px] text-text-muted">{t.description}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
