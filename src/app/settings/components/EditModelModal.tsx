'use client';

import { Bot, X, Check } from 'lucide-react';
import { AIModel } from './types';

interface EditModelModalProps {
  editingModel: AIModel | null;
  editModelName: string;
  setEditModelName: (name: string) => void;
  editModelId: string;
  setEditModelId: (id: string) => void;
  editModelDescription: string;
  setEditModelDescription: (desc: string) => void;
  isSavingModel: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function EditModelModal({
  editingModel,
  editModelName,
  setEditModelName,
  editModelId,
  setEditModelId,
  editModelDescription,
  setEditModelDescription,
  isSavingModel,
  onClose,
  onSave,
}: EditModelModalProps) {
  if (!editingModel) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-secondary-bg rounded-xl border border-border w-full max-w-lg mx-4 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <Bot className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">Edit AI Model</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-primary-bg text-text-muted hover:text-text-primary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              Display Name *
            </label>
            <input
              type="text"
              value={editModelName}
              onChange={(e) => setEditModelName(e.target.value)}
              placeholder="e.g., Gemini 2.5 Flash"
              className="w-full px-4 py-3 bg-primary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              Model ID *
            </label>
            <input
              type="text"
              value={editModelId}
              onChange={(e) => setEditModelId(e.target.value)}
              placeholder="e.g., gemini-2.5-flash"
              className="w-full px-4 py-3 bg-primary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent font-mono"
            />
            <p className="text-xs text-text-muted mt-1">
              This must match the exact model ID from the Gemini API
            </p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">
              Description
            </label>
            <input
              type="text"
              value={editModelDescription}
              onChange={(e) => setEditModelDescription(e.target.value)}
              placeholder="e.g., Fast and efficient model"
              className="w-full px-4 py-3 bg-primary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-3 p-4 border-t border-border bg-primary-bg">
          <button
            onClick={onClose}
            className="btn btn-secondary"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={!editModelName.trim() || !editModelId.trim() || isSavingModel}
            className="btn btn-primary flex items-center gap-2"
          >
            {isSavingModel ? (
              <>
                <span className="animate-spin">⏳</span>
                Saving...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
