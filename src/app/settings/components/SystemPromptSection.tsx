'use client';

import { MessageSquare, Edit3, AlertCircle } from 'lucide-react';

interface SystemPromptSectionProps {
  systemPrompt: string;
  originalSystemPrompt: string;
  openSystemPromptModal: () => void;
}

export function SystemPromptSection({
  systemPrompt,
  originalSystemPrompt,
  openSystemPromptModal,
}: SystemPromptSectionProps) {
  return (
    <div className="bg-secondary-bg rounded-xl p-6 border border-border">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-5 h-5 text-accent" />
          <h2 className="text-lg font-semibold text-text-primary">System Prompt</h2>
        </div>
        <button
          onClick={openSystemPromptModal}
          className="btn btn-secondary text-sm flex items-center gap-2"
        >
          <Edit3 className="w-4 h-4" />
          Edit System Prompt
        </button>
      </div>
      
      <p className="text-sm text-text-secondary mb-4">
        The system prompt instructs the AI how to convert your prompts to JSON format. Customize it to match your preferred output structure.
      </p>

      <div className="bg-primary-bg rounded-lg p-4 border border-border max-h-40 overflow-auto">
        <pre className="text-sm text-text-secondary whitespace-pre-wrap font-mono">
          {systemPrompt || 'No system prompt configured. Click "Edit System Prompt" to set one.'}
        </pre>
      </div>

      {systemPrompt !== originalSystemPrompt && (
        <p className="text-xs text-yellow-400 mt-2 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          Unsaved changes - click Save to apply
        </p>
      )}
    </div>
  );
}
