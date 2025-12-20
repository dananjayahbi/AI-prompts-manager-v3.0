"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Clock, AlertTriangle, CheckCircle, Loader2 } from "lucide-react";
import { 
  getRateLimitStatus, 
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

interface ModelSelectorDropdownProps {
  models: AIModel[];
  selectedModelId: string;
  onSelect: (modelId: string) => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export default function ModelSelectorDropdown({
  models,
  selectedModelId,
  onSelect,
  isLoading = false,
  disabled = false,
}: ModelSelectorDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [rateLimitStatuses, setRateLimitStatuses] = useState<Record<string, RateLimitStatus>>({});
  const dropdownRef = useRef<HTMLDivElement>(null);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Get selected model details
  const selectedModel = models.find(m => m.modelId === selectedModelId);

  // Update rate limit statuses
  const updateStatuses = () => {
    const statuses: Record<string, RateLimitStatus> = {};
    for (const model of models) {
      statuses[model.modelId] = getRateLimitStatus(model.modelId);
    }
    setRateLimitStatuses(statuses);
  };

  // Update statuses on mount and when models change
  useEffect(() => {
    updateStatuses();
    
    // Refresh statuses every 5 seconds when dropdown is open
    if (isOpen) {
      refreshIntervalRef.current = setInterval(updateStatuses, 5000);
    }
    
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [models, isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, []);

  const handleSelect = (modelId: string) => {
    const status = rateLimitStatuses[modelId];
    
    // Don't allow selection of blocked models
    if (status && !status.available) {
      return;
    }
    
    onSelect(modelId);
    setIsOpen(false);
  };

  const getStatusIndicator = (status: RateLimitStatus | undefined) => {
    if (!status) {
      return <div className="w-2 h-2 rounded-full bg-gray-400" />;
    }

    if (!status.available) {
      return (
        <div className="flex items-center gap-1 text-red-400">
          <Clock className="w-3 h-3" />
          <span className="text-xs">{formatWaitTime(status.waitTime)}</span>
        </div>
      );
    }

    // Show warning if close to limits (>70% used)
    const maxUsage = Math.max(status.percentUsed.rpm, status.percentUsed.rpd);
    
    if (maxUsage >= 70) {
      return (
        <div className="flex items-center gap-1 text-yellow-400">
          <AlertTriangle className="w-3 h-3" />
        </div>
      );
    }

    return <CheckCircle className="w-3 h-3 text-green-400" />;
  };

  const getUsageBar = (status: RateLimitStatus | undefined) => {
    if (!status) return null;

    const maxUsage = Math.max(status.percentUsed.rpm, status.percentUsed.rpd);
    const barColor = !status.available 
      ? "bg-red-500" 
      : maxUsage >= 70 
        ? "bg-yellow-500" 
        : "bg-green-500";

    return (
      <div className="w-full h-1 bg-gray-700 rounded-full overflow-hidden mt-1">
        <div 
          className={`h-full ${barColor} transition-all duration-300`}
          style={{ width: `${Math.min(maxUsage, 100)}%` }}
        />
      </div>
    );
  };

  const selectedStatus = rateLimitStatuses[selectedModelId];

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Selected Model Button */}
      <button
        type="button"
        onClick={() => !disabled && !isLoading && setIsOpen(!isOpen)}
        disabled={disabled || isLoading}
        className={`
          w-full px-4 py-3 pr-10 bg-primary-bg border rounded-lg text-left
          flex items-center justify-between gap-2
          transition-colors
          ${disabled || isLoading 
            ? "border-border cursor-not-allowed opacity-60" 
            : isOpen 
              ? "border-accent" 
              : "border-border hover:border-accent/50 cursor-pointer"
          }
        `}
      >
        <div className="flex-1 min-w-0">
          {isLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-text-muted" />
              <span className="text-text-muted">Loading models...</span>
            </div>
          ) : selectedModel ? (
            <div className="flex items-center gap-2">
              <span className="text-text-primary truncate">{selectedModel.name}</span>
              {selectedModel.description && (
                <span className="text-text-muted text-sm truncate hidden sm:inline">
                  - {selectedModel.description}
                </span>
              )}
            </div>
          ) : (
            <span className="text-text-muted">Select a model</span>
          )}
        </div>
        
        <div className="flex items-center gap-2 shrink-0">
          {selectedStatus && getStatusIndicator(selectedStatus)}
          <ChevronDown 
            className={`w-5 h-5 text-text-muted transition-transform ${isOpen ? "rotate-180" : ""}`} 
          />
        </div>
      </button>

      {/* Dropdown Menu */}
      {isOpen && !isLoading && (
        <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-secondary-bg border border-border rounded-lg shadow-xl max-h-80 overflow-y-auto">
          {models.length === 0 ? (
            <div className="p-4 text-center text-text-muted">
              No models available
            </div>
          ) : (
            <div className="py-1">
              {models.map((model) => {
                const status = rateLimitStatuses[model.modelId];
                const isBlocked = status && !status.available;
                const isSelected = model.modelId === selectedModelId;

                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => handleSelect(model.modelId)}
                    disabled={isBlocked}
                    className={`
                      w-full px-4 py-3 text-left flex items-start gap-3
                      transition-colors
                      ${isBlocked 
                        ? "opacity-50 cursor-not-allowed bg-primary-bg/50" 
                        : isSelected
                          ? "bg-accent/20"
                          : "hover:bg-primary-bg cursor-pointer"
                      }
                    `}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-medium ${isBlocked ? "text-text-muted" : "text-text-primary"}`}>
                          {model.name}
                        </span>
                        {isSelected && !isBlocked && (
                          <span className="text-xs text-accent">Selected</span>
                        )}
                      </div>
                      {model.description && (
                        <p className="text-sm text-text-muted mt-0.5 truncate">
                          {model.description}
                        </p>
                      )}
                      {status && (
                        <div className="mt-2">
                          <div className="flex items-center gap-4 text-xs text-text-muted">
                            <span>
                              RPM: {status.current.rpm}/{status.limits.rpm === Infinity ? "∞" : status.limits.rpm}
                            </span>
                            <span>
                              RPD: {status.current.rpd}/{status.limits.rpd === Infinity ? "∞" : status.limits.rpd}
                            </span>
                          </div>
                          {getUsageBar(status)}
                        </div>
                      )}
                      {isBlocked && status && (
                        <div className="mt-2 flex items-center gap-1 text-xs text-red-400">
                          <Clock className="w-3 h-3" />
                          <span>Available in {formatWaitTime(status.waitTime)}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="shrink-0 pt-1">
                      {getStatusIndicator(status)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          
          {/* Rate Limit Legend */}
          <div className="border-t border-border px-4 py-2 bg-primary-bg/50">
            <div className="flex items-center justify-center gap-4 text-xs text-text-muted">
              <div className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3 text-green-400" />
                <span>Available</span>
              </div>
              <div className="flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-yellow-400" />
                <span>Near limit</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-red-400" />
                <span>Rate limited</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
