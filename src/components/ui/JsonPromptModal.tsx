"use client";

import { useState, useEffect } from "react";
import { X, Loader2, Check, XCircle, Sparkles, ChevronDown } from "lucide-react";
import Editor from "@monaco-editor/react";

interface AIModel {
  id: string;
  name: string;
  modelId: string;
  provider: string;
  isActive: boolean;
  description: string | null;
}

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
  const [step, setStep] = useState<"select" | "loading" | "result">("select");
  const [availableModels, setAvailableModels] = useState<AIModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [isLoadingModels, setIsLoadingModels] = useState(true);
  const [jsonPrompt, setJsonPrompt] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isValid, setIsValid] = useState(true);

  // Fetch active models when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep("select");
      setJsonPrompt("");
      setError(null);
      setIsLoadingModels(true);
      
      fetch("/api/ai-models")
        .then((res) => res.json())
        .then((models) => {
          const activeModels = models.filter((m: AIModel) => m.isActive);
          setAvailableModels(activeModels);
          if (activeModels.length > 0) {
            setSelectedModel(activeModels[0].modelId);
          }
        })
        .catch((err) => {
          console.error("Failed to fetch models:", err);
          setError("Failed to load AI models");
        })
        .finally(() => setIsLoadingModels(false));
    }
  }, [isOpen]);

  const startConversion = async () => {
    if (!selectedModel) return;
    
    setStep("loading");
    setError(null);
    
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
        setStep("result");
        return;
      }

      // Call the conversion API with selected model
      const response = await fetch("/api/convert-to-json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: originalPrompt,
          apiKey,
          modelId: selectedModel,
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
      setStep("result");
    } catch (err) {
      console.error("Conversion error:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
      setStep("result");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal - Full screen with padding */}
      <div className="relative bg-secondary-bg rounded-xl border border-border shadow-2xl w-full h-full max-w-[95vw] max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">
              JSON Prompt Conversion
            </h2>
            {step !== "select" && (
              <span className="text-sm text-text-muted">
                using {availableModels.find((m) => m.modelId === selectedModel)?.name || selectedModel}
              </span>
            )}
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
          {step === "select" && (
            <div className="flex flex-col items-center justify-center h-full">
              <div className="max-w-md w-full space-y-6">
                <div className="text-center">
                  <Sparkles className="w-12 h-12 text-accent mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-text-primary mb-2">
                    Convert to JSON Prompt
                  </h3>
                  <p className="text-text-secondary">
                    Select an AI model to convert your prompt into a structured JSON format
                  </p>
                </div>

                {isLoadingModels ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 text-accent animate-spin" />
                  </div>
                ) : availableModels.length === 0 ? (
                  <div className="text-center py-8">
                    <XCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
                    <p className="text-text-primary font-medium">No Active Models</p>
                    <p className="text-sm text-text-muted mt-1">
                      Please enable at least one AI model in Settings
                    </p>
                    <a href="/settings" className="text-accent hover:underline text-sm mt-3 inline-block">
                      Go to Settings →
                    </a>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-text-primary">
                        AI Model
                      </label>
                      <div className="relative">
                        <select
                          value={selectedModel}
                          onChange={(e) => setSelectedModel(e.target.value)}
                          className="w-full px-4 py-3 pr-10 bg-primary-bg border border-border rounded-lg text-text-primary appearance-none focus:outline-none focus:border-accent cursor-pointer"
                        >
                          {availableModels.map((model) => (
                            <option key={model.id} value={model.modelId}>
                              {model.name} {model.description ? `- ${model.description}` : ""}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted pointer-events-none" />
                      </div>
                    </div>

                    <button
                      onClick={startConversion}
                      disabled={!selectedModel}
                      className="w-full py-3 bg-accent hover:bg-accent-hover text-white rounded-lg font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Sparkles className="w-5 h-5" />
                      Generate JSON Prompt
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {step === "loading" && (
            <div className="flex flex-col items-center justify-center h-full">
              <Loader2 className="w-16 h-16 text-accent animate-spin mb-4" />
              <p className="text-text-primary text-lg font-medium">Converting prompt to JSON...</p>
              <p className="text-sm text-text-muted mt-2">
                Using {availableModels.find((m) => m.modelId === selectedModel)?.name || selectedModel}
              </p>
            </div>
          )}

          {step === "result" && (
            <div className="h-full flex flex-col">
              {error && !jsonPrompt ? (
                <div className="flex flex-col items-center justify-center h-full">
                  <XCircle className="w-16 h-16 text-red-400 mb-4" />
                  <p className="text-text-primary font-medium text-lg mb-2">Conversion Failed</p>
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
                  <button
                    onClick={() => setStep("select")}
                    className="mt-4 px-4 py-2 bg-secondary-bg border border-border rounded-lg text-text-primary hover:bg-border transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              ) : (
                <>
                  {error && (
                    <div className="mb-3 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg shrink-0">
                      <p className="text-sm text-yellow-300">{error}</p>
                    </div>
                  )}
                  <div className="flex-1 border border-border rounded-lg overflow-hidden">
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
                    <p className="mt-2 text-sm text-red-400 flex items-center gap-2 shrink-0">
                      <XCircle className="w-4 h-4" />
                      Invalid JSON - please fix before accepting
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {step === "result" && jsonPrompt && (
          <div className="flex items-center justify-between gap-3 p-4 border-t border-border shrink-0">
            <button
              onClick={() => setStep("select")}
              className="px-4 py-2 rounded-lg bg-primary-bg border border-border text-text-secondary hover:text-text-primary hover:bg-border transition-colors"
            >
              ← Back to Model Selection
            </button>
            <div className="flex items-center gap-3">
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
          </div>
        )}
      </div>
    </div>
  );
}
