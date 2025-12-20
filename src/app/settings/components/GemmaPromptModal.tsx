'use client';

import Editor from '@monaco-editor/react';
import { Sparkles, X, Check, RotateCcw } from 'lucide-react';

const DEFAULT_GEMMA_TEMPLATE = `{{SYSTEM_PROMPT}}

---

User Request:
{{USER_INPUT}}`;

interface GemmaPromptModalProps {
  isOpen: boolean;
  tempGemmaPromptTemplate: string;
  setTempGemmaPromptTemplate: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export function GemmaPromptModal({
  isOpen,
  tempGemmaPromptTemplate,
  setTempGemmaPromptTemplate,
  onClose,
  onSave,
}: GemmaPromptModalProps) {
  if (!isOpen) return null;

  const handleResetToDefault = () => {
    setTempGemmaPromptTemplate(DEFAULT_GEMMA_TEMPLATE);
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="fixed inset-4 bg-secondary-bg rounded-xl border border-border flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">Edit Gemma Prompt Template</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-primary-bg text-text-muted hover:text-text-primary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Help Text */}
        <div className="px-4 py-3 bg-primary-bg border-b border-border shrink-0">
          <p className="text-sm text-text-secondary">
            Use these placeholders in your template:
          </p>
          <div className="flex flex-wrap gap-4 mt-2">
            <code className="px-2 py-1 bg-secondary-bg rounded text-accent text-xs font-mono">{"{{SYSTEM_PROMPT}}"}</code>
            <span className="text-xs text-text-muted">— Your system prompt from settings</span>
            <code className="px-2 py-1 bg-secondary-bg rounded text-accent text-xs font-mono">{"{{USER_INPUT}}"}</code>
            <span className="text-xs text-text-muted">— The actual prompt to convert</span>
          </div>
        </div>

        {/* Modal Body - Monaco Editor */}
        <div className="flex-1 min-h-0">
          <Editor
            height="100%"
            defaultLanguage="markdown"
            value={tempGemmaPromptTemplate}
            onChange={(value) => setTempGemmaPromptTemplate(value || '')}
            theme="vs-dark"
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              lineNumbers: 'on',
              wordWrap: 'on',
              scrollBeyondLastLine: false,
              padding: { top: 16, bottom: 16 },
            }}
          />
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between p-4 border-t border-border shrink-0 bg-primary-bg">
          <button
            onClick={handleResetToDefault}
            className="btn btn-secondary flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Default
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={onSave}
              className="btn btn-primary flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              Apply Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Export the default template for use in other components
export { DEFAULT_GEMMA_TEMPLATE };
