'use client';

import { Edit3, AlertCircle, Sparkles } from 'lucide-react';

interface GemmaPromptSectionProps {
  gemmaPromptTemplate: string;
  originalGemmaPromptTemplate: string;
  openGemmaPromptModal: () => void;
}

export function GemmaPromptSection({
  gemmaPromptTemplate,
  originalGemmaPromptTemplate,
  openGemmaPromptModal,
}: GemmaPromptSectionProps) {
  return (
    <div className="bg-secondary-bg rounded-xl p-6 border border-border">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-accent" />
          <h2 className="text-lg font-semibold text-text-primary">Gemma Prompt Template</h2>
        </div>
        <button
          onClick={openGemmaPromptModal}
          className="btn btn-secondary text-sm flex items-center gap-2"
        >
          <Edit3 className="w-4 h-4" />
          Edit Template
        </button>
      </div>
      
      <p className="text-sm text-text-secondary mb-4">
        Gemma models don&apos;t support system instructions. This template defines how the system prompt and user input are combined into a single message.
        Use <code className="px-1 py-0.5 bg-primary-bg rounded text-accent text-xs">{"{{SYSTEM_PROMPT}}"}</code> and <code className="px-1 py-0.5 bg-primary-bg rounded text-accent text-xs">{"{{USER_INPUT}}"}</code> as placeholders.
      </p>

      <div className="bg-primary-bg rounded-lg p-4 border border-border max-h-40 overflow-auto">
        <pre className="text-sm text-text-secondary whitespace-pre-wrap font-mono">
          {gemmaPromptTemplate || 'No template configured. Click "Edit Template" to set one.'}
        </pre>
      </div>

      {gemmaPromptTemplate !== originalGemmaPromptTemplate && (
        <p className="text-xs text-yellow-400 mt-2 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          Unsaved changes - click Save to apply
        </p>
      )}
    </div>
  );
}
