'use client';

import { Key, Eye, EyeOff } from 'lucide-react';

interface GeminiApiKeySectionProps {
  geminiApiKey: string;
  setGeminiApiKey: (value: string) => void;
  showApiKey: boolean;
  setShowApiKey: (value: boolean) => void;
}

export function GeminiApiKeySection({
  geminiApiKey,
  setGeminiApiKey,
  showApiKey,
  setShowApiKey,
}: GeminiApiKeySectionProps) {
  return (
    <div className="bg-secondary-bg rounded-xl p-6 border border-border">
      <div className="flex items-center gap-3 mb-4">
        <Key className="w-5 h-5 text-accent" />
        <h2 className="text-lg font-semibold text-text-primary">Gemini API Key</h2>
      </div>
      
      <p className="text-sm text-text-secondary mb-4">
        Enter your Google Gemini API key to enable AI-powered features like JSON prompt conversion.
        Get your API key from{' '}
        <a 
          href="https://aistudio.google.com/apikey" 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-accent hover:underline"
        >
          Google AI Studio
        </a>.
      </p>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-text-primary">
          API Key
        </label>
        <div className="relative">
          <input
            type={showApiKey ? 'text' : 'password'}
            value={geminiApiKey}
            onChange={(e) => setGeminiApiKey(e.target.value)}
            placeholder="Enter your Gemini API key"
            className="w-full px-4 py-3 pr-12 bg-primary-bg border border-border rounded-lg text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent font-mono"
          />
          <button
            type="button"
            onClick={() => setShowApiKey(!showApiKey)}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text-primary transition-colors"
          >
            {showApiKey ? (
              <EyeOff className="w-5 h-5" />
            ) : (
              <Eye className="w-5 h-5" />
            )}
          </button>
        </div>
        <p className="text-xs text-text-muted">
          Your API key is stored locally and never shared.
        </p>
      </div>
    </div>
  );
}
