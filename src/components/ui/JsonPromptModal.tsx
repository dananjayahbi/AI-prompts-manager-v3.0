"use client";

import { useState, useEffect } from "react";
import { X, Loader2, Check, XCircle, Sparkles, Clock, AlertTriangle, BarChart3 } from "lucide-react";
import Editor from "@monaco-editor/react";
import ModelSelectorDropdown from "./ModelSelectorDropdown";
import UsageDetailsModal from "./UsageDetailsModal";
import { 
  recordRequest, 
  getRateLimitStatus, 
  estimateTokens,
  formatWaitTime,
  type RateLimitStatus 
} from "@/lib/utils/rateLimitTracker";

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
  const [rateLimitStatus, setRateLimitStatus] = useState<RateLimitStatus | null>(null);
  const [waitingForRateLimit, setWaitingForRateLimit] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [showUsageDetails, setShowUsageDetails] = useState(false);

  // Fetch active models when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep("select");
      setJsonPrompt("");
      setError(null);
      setIsLoadingModels(true);
      setShowUsageDetails(false);
      setWaitingForRateLimit(false);
      setCountdown(0);
      
      fetch("/api/ai-models")
        .then((res) => res.json())
        .then((models) => {
          const activeModels = models.filter((m: AIModel) => m.isActive);
          setAvailableModels(activeModels);
          if (activeModels.length > 0) {
            setSelectedModel(activeModels[0].modelId);
            // Check rate limit for the first model
            const status = getRateLimitStatus(activeModels[0].modelId);
            setRateLimitStatus(status);
          }
        })
        .catch((err) => {
          console.error("Failed to fetch models:", err);
          setError("Failed to load AI models");
        })
        .finally(() => setIsLoadingModels(false));
    }
  }, [isOpen]);

  // Update rate limit status when selected model changes
  useEffect(() => {
    if (selectedModel) {
      const status = getRateLimitStatus(selectedModel);
      setRateLimitStatus(status);
    }
  }, [selectedModel]);

  // Countdown timer for rate limit wait
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1000);
        // Refresh rate limit status
        if (selectedModel) {
          const status = getRateLimitStatus(selectedModel);
          setRateLimitStatus(status);
          
          // If now available, trigger conversion
          if (status.available && waitingForRateLimit) {
            setWaitingForRateLimit(false);
            setCountdown(0);
            startConversion();
          }
        }
      }, 1000);
      return () => clearTimeout(timer);
    } else if (waitingForRateLimit) {
      // Final check when countdown ends
      if (selectedModel) {
        const status = getRateLimitStatus(selectedModel);
        setRateLimitStatus(status);
        if (status.available) {
          setWaitingForRateLimit(false);
          startConversion();
        }
      }
    }
  }, [countdown, waitingForRateLimit, selectedModel]);

  const startConversion = async () => {
    if (!selectedModel) return;
    
    // Check rate limit status before proceeding
    const status = getRateLimitStatus(selectedModel);
    setRateLimitStatus(status);
    
    if (!status.available) {
      // Model is rate limited, show waiting state
      setWaitingForRateLimit(true);
      setCountdown(status.waitTime);
      setStep("loading");
      return;
    }
    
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

      // Estimate tokens for the prompt
      const estimatedTokens = estimateTokens(originalPrompt);
      
      // Record this request for rate limiting tracking
      recordRequest(selectedModel, estimatedTokens);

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
      
      // Update rate limit status after successful request
      setRateLimitStatus(getRateLimitStatus(selectedModel));
    } catch (err) {
      console.error("Conversion error:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
      setStep("result");
    }
  };

  // Handle model selection change
  const handleModelSelect = (modelId: string) => {
    setSelectedModel(modelId);
    const status = getRateLimitStatus(modelId);
    setRateLimitStatus(status);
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
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowUsageDetails(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary-bg border border-border text-text-secondary hover:text-text-primary hover:border-accent/50 transition-colors"
              title="View API Usage Details"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="text-sm">Usage</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-primary-bg text-text-muted hover:text-text-primary transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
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
                      <ModelSelectorDropdown
                        models={availableModels}
                        selectedModelId={selectedModel}
                        onSelect={handleModelSelect}
                        isLoading={isLoadingModels}
                      />
                    </div>

                    {/* Rate Limit Status Indicator */}
                    {rateLimitStatus && (
                      <div className={`p-3 rounded-lg border ${
                        !rateLimitStatus.available 
                          ? "bg-red-500/10 border-red-500/30" 
                          : Math.max(rateLimitStatus.percentUsed.rpm, rateLimitStatus.percentUsed.rpd) >= 70
                            ? "bg-yellow-500/10 border-yellow-500/30"
                            : "bg-green-500/10 border-green-500/30"
                      }`}>
                        <div className="flex items-center gap-2 mb-2">
                          {!rateLimitStatus.available ? (
                            <>
                              <Clock className="w-4 h-4 text-red-400" />
                              <span className="text-sm font-medium text-red-400">
                                Rate limit reached
                              </span>
                            </>
                          ) : Math.max(rateLimitStatus.percentUsed.rpm, rateLimitStatus.percentUsed.rpd) >= 70 ? (
                            <>
                              <AlertTriangle className="w-4 h-4 text-yellow-400" />
                              <span className="text-sm font-medium text-yellow-400">
                                Approaching rate limit
                              </span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4 text-green-400" />
                              <span className="text-sm font-medium text-green-400">
                                Model available
                              </span>
                            </>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs text-text-muted">
                          <div>
                            RPM: {rateLimitStatus.current.rpm}/{rateLimitStatus.limits.rpm === Infinity ? "∞" : rateLimitStatus.limits.rpm}
                          </div>
                          <div>
                            RPD: {rateLimitStatus.current.rpd}/{rateLimitStatus.limits.rpd === Infinity ? "∞" : rateLimitStatus.limits.rpd}
                          </div>
                        </div>
                        {!rateLimitStatus.available && (
                          <p className="text-xs text-red-400 mt-2">
                            Available in {formatWaitTime(rateLimitStatus.waitTime)}
                          </p>
                        )}
                      </div>
                    )}

                    <button
                      onClick={startConversion}
                      disabled={!selectedModel || Boolean(rateLimitStatus && !rateLimitStatus.available)}
                      className="w-full py-3 bg-accent hover:bg-accent-hover text-white rounded-lg font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {rateLimitStatus && !rateLimitStatus.available ? (
                        <>
                          <Clock className="w-5 h-5" />
                          Wait {formatWaitTime(rateLimitStatus.waitTime)}
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5" />
                          Generate JSON Prompt
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {step === "loading" && (
            <div className="flex flex-col items-center justify-center h-full">
              {waitingForRateLimit ? (
                <>
                  <Clock className="w-16 h-16 text-yellow-400 mb-4" />
                  <p className="text-text-primary text-lg font-medium">Waiting for rate limit...</p>
                  <p className="text-sm text-text-muted mt-2">
                    {formatWaitTime(countdown)} remaining
                  </p>
                  <p className="text-xs text-text-muted mt-4">
                    Using {availableModels.find((m) => m.modelId === selectedModel)?.name || selectedModel}
                  </p>
                  <button
                    onClick={() => {
                      setWaitingForRateLimit(false);
                      setCountdown(0);
                      setStep("select");
                    }}
                    className="mt-4 px-4 py-2 text-sm text-text-muted hover:text-text-primary transition-colors"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <Loader2 className="w-16 h-16 text-accent animate-spin mb-4" />
                  <p className="text-text-primary text-lg font-medium">Converting prompt to JSON...</p>
                  <p className="text-sm text-text-muted mt-2">
                    Using {availableModels.find((m) => m.modelId === selectedModel)?.name || selectedModel}
                  </p>
                </>
              )}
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

      {/* Usage Details Modal */}
      <UsageDetailsModal 
        isOpen={showUsageDetails} 
        onClose={() => setShowUsageDetails(false)} 
      />
    </div>
  );
}
