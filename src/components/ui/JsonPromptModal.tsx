"use client";

import { useState, useEffect } from "react";
import { X, Loader2, Check, XCircle, Sparkles } from "lucide-react";
import Editor from "@monaco-editor/react";

interface JsonPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalPrompt: string;
  onAccept: (jsonPrompt: string) => void;
}

export default function JsonPromptModal({
  isOpen,
  onClose,
  originalPrompt,
  onAccept,
}: JsonPromptModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [jsonPrompt, setJsonPrompt] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isValid, setIsValid] = useState(true);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setJsonPrompt("");
      setError(null);
      setIsLoading(true);
      convertToJson();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const convertToJson = async () => {
    try {
      // First, get the API key from settings
      const settingsResponse = await fetch("/api/settings?key=gemini_api_key");
      if (!settingsResponse.ok) {
        throw new Error("Failed to fetch API key");
      }
      const settingsData = await settingsResponse.json();
      const apiKey = settingsData.value;

      if (!apiKey) {
        setError("Gemini API key not configured. Please add your API key in Settings.");
        setIsLoading(false);
        return;
      }

      // Call the conversion API
      const response = await fetch("/api/convert-to-json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: originalPrompt,
          apiKey,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to convert prompt");
      }

      setJsonPrompt(data.jsonPrompt);
      setIsValid(data.isValid !== false);
      if (data.message) {
        setError(data.message);
      }
    } catch (err) {
      console.error("Conversion error:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditorChange = (value: string | undefined) => {
    if (value !== undefined) {
      setJsonPrompt(value);
      // Validate JSON
      try {
        JSON.parse(value);
        setIsValid(true);
      } catch {
        setIsValid(false);
      }
    }
  };

  const handleAccept = () => {
    onAccept(jsonPrompt);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-secondary-bg rounded-xl border border-border shadow-2xl w-[90vw] max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">
              JSON Prompt Conversion
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-primary-bg text-text-muted hover:text-text-primary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden p-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-96">
              <Loader2 className="w-12 h-12 text-accent animate-spin mb-4" />
              <p className="text-text-secondary">Converting prompt to JSON...</p>
              <p className="text-sm text-text-muted mt-2">
                Using Gemini AI to structure your prompt
              </p>
            </div>
          ) : error && !jsonPrompt ? (
            <div className="flex flex-col items-center justify-center h-96">
              <XCircle className="w-12 h-12 text-red-400 mb-4" />
              <p className="text-text-primary font-medium mb-2">Conversion Failed</p>
              <p className="text-sm text-text-muted text-center max-w-md">
                {error}
              </p>
              {error.includes("API key") && (
                <a
                  href="/settings"
                  className="mt-4 text-accent hover:underline text-sm"
                >
                  Go to Settings →
                </a>
              )}
            </div>
          ) : (
            <div className="h-[50vh]">
              {error && (
                <div className="mb-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                  <p className="text-sm text-yellow-300">{error}</p>
                </div>
              )}
              <div className="h-full border border-border rounded-lg overflow-hidden">
                <Editor
                  height="100%"
                  defaultLanguage="json"
                  value={jsonPrompt}
                  onChange={handleEditorChange}
                  theme="vs-dark"
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbers: "on",
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    formatOnPaste: true,
                    formatOnType: true,
                    tabSize: 2,
                    wordWrap: "on",
                  }}
                />
              </div>
              {!isValid && (
                <p className="mt-2 text-sm text-red-400 flex items-center gap-2">
                  <XCircle className="w-4 h-4" />
                  Invalid JSON - please fix before accepting
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {!isLoading && jsonPrompt && (
          <div className="flex items-center justify-end gap-3 p-4 border-t border-border">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-primary-bg border border-border text-text-primary hover:bg-border transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleAccept}
              disabled={!isValid}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                isValid
                  ? "bg-accent hover:bg-accent-hover text-white"
                  : "bg-gray-600 text-gray-400 cursor-not-allowed"
              }`}
            >
              <Check className="w-4 h-4" />
              Accept & Replace
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
