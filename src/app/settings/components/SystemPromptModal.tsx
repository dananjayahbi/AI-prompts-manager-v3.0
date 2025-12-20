'use client';

import Editor from '@monaco-editor/react';
import { MessageSquare, X, Check } from 'lucide-react';

interface SystemPromptModalProps {
  isOpen: boolean;
  tempSystemPrompt: string;
  setTempSystemPrompt: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export function SystemPromptModal({
  isOpen,
  tempSystemPrompt,
  setTempSystemPrompt,
  onClose,
  onSave,
}: SystemPromptModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="fixed inset-4 bg-secondary-bg rounded-xl border border-border flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <MessageSquare className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">Edit System Prompt</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-primary-bg text-text-muted hover:text-text-primary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - Monaco Editor */}
        <div className="flex-1 min-h-0">
          <Editor
            height="100%"
            defaultLanguage="markdown"
            value={tempSystemPrompt}
            onChange={(value) => setTempSystemPrompt(value || '')}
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
          <p className="text-sm text-text-muted">
            This prompt will be used when converting prompts to JSON format.
          </p>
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
