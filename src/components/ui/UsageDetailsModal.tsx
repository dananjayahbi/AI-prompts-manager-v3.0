"use client";

import { useState, useEffect } from "react";
import { 
  X, 
  Loader2, 
  BarChart3, 
  Clock, 
  AlertTriangle, 
  CheckCircle,
  RefreshCw,
  Trash2,
  Activity
} from "lucide-react";
import { 
  getRateLimitStatus, 
  getUsageSummary,
  clearRateLimitData,
  formatWaitTime,
  type RateLimitStatus 
} from "@/lib/utils/rateLimitTracker";
import { getModelRateLimits } from "@/lib/constants/rateLimits";

interface AIModel {
  id: string;
  name: string;
  modelId: string;
  provider: string;
  isActive: boolean;
  description: string | null;
}

interface UsageDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ModelUsageData {
  model: AIModel;
  status: RateLimitStatus;
}

export default function UsageDetailsModal({
  isOpen,
  onClose,
}: UsageDetailsModalProps) {
  const [models, setModels] = useState<AIModel[]>([]);
  const [usageData, setUsageData] = useState<ModelUsageData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [isClearing, setIsClearing] = useState(false);
  const [summary, setSummary] = useState<{
    totalRequestsToday: number;
    totalTokensToday: number;
    modelBreakdown: Record<string, { requests: number; tokens: number }>;
  } | null>(null);

  // Fetch models and usage data
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/ai-models");
      const modelList = await response.json();
      setModels(modelList);

      // Get usage data for all models
      const usage: ModelUsageData[] = modelList.map((model: AIModel) => ({
        model,
        status: getRateLimitStatus(model.modelId),
      }));
      setUsageData(usage);

      // Get summary
      const summaryData = getUsageSummary();
      setSummary(summaryData);

      setLastRefresh(new Date());
    } catch (error) {
      console.error("Failed to fetch usage data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Refresh data every 10 seconds when modal is open
  useEffect(() => {
    if (isOpen) {
      fetchData();
      const interval = setInterval(fetchData, 10000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const handleClearData = async () => {
    if (!confirm("Are you sure you want to clear all usage tracking data? This action cannot be undone.")) {
      return;
    }
    
    setIsClearing(true);
    try {
      // Clear localStorage
      clearRateLimitData();
      
      // Clear database (older than 0 days = all)
      await fetch("/api/api-usage?olderThanDays=0", { method: "DELETE" });
      
      // Refresh data
      await fetchData();
    } catch (error) {
      console.error("Failed to clear usage data:", error);
    } finally {
      setIsClearing(false);
    }
  };

  const getStatusColor = (status: RateLimitStatus) => {
    if (!status.available) return "red";
    const maxUsage = Math.max(status.percentUsed.rpm, status.percentUsed.rpd);
    if (maxUsage >= 70) return "yellow";
    return "green";
  };

  const getStatusIcon = (status: RateLimitStatus) => {
    const color = getStatusColor(status);
    switch (color) {
      case "red":
        return <Clock className="w-5 h-5 text-red-400" />;
      case "yellow":
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      default:
        return <CheckCircle className="w-5 h-5 text-green-400" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal - Full screen */}
      <div className="relative bg-secondary-bg rounded-xl border border-border shadow-2xl w-full h-full max-w-[95vw] max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-5 h-5 text-accent" />
            <h2 className="text-lg font-semibold text-text-primary">
              API Usage Details
            </h2>
            <span className="text-sm text-text-muted">
              Last updated: {lastRefresh.toLocaleTimeString()}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchData}
              disabled={isLoading}
              className="p-2 rounded-lg hover:bg-primary-bg text-text-muted hover:text-text-primary transition-colors disabled:opacity-50"
              title="Refresh data"
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={handleClearData}
              disabled={isClearing}
              className="p-2 rounded-lg hover:bg-red-500/20 text-text-muted hover:text-red-400 transition-colors disabled:opacity-50"
              title="Clear all usage data"
            >
              <Trash2 className={`w-5 h-5 ${isClearing ? "animate-pulse" : ""}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-primary-bg text-text-muted hover:text-text-primary transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading && usageData.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full">
              <Loader2 className="w-12 h-12 text-accent animate-spin mb-4" />
              <p className="text-text-muted">Loading usage data...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Cards */}
              {summary && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-primary-bg rounded-lg border border-border p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <Activity className="w-5 h-5 text-accent" />
                      <span className="text-sm text-text-muted">Total Requests Today</span>
                    </div>
                    <p className="text-3xl font-bold text-text-primary">
                      {summary.totalRequestsToday}
                    </p>
                  </div>
                  <div className="bg-primary-bg rounded-lg border border-border p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <BarChart3 className="w-5 h-5 text-accent" />
                      <span className="text-sm text-text-muted">Est. Tokens Used Today</span>
                    </div>
                    <p className="text-3xl font-bold text-text-primary">
                      {summary.totalTokensToday.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-primary-bg rounded-lg border border-border p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <CheckCircle className="w-5 h-5 text-green-400" />
                      <span className="text-sm text-text-muted">Models Available</span>
                    </div>
                    <p className="text-3xl font-bold text-text-primary">
                      {usageData.filter(d => d.status.available).length} / {usageData.length}
                    </p>
                  </div>
                </div>
              )}

              {/* Model Usage Table */}
              <div className="bg-primary-bg rounded-lg border border-border overflow-hidden">
                <div className="p-4 border-b border-border">
                  <h3 className="text-lg font-semibold text-text-primary">Model Usage Breakdown</h3>
                  <p className="text-sm text-text-muted mt-1">
                    Real-time usage tracking for all AI models
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-secondary-bg">
                      <tr>
                        <th className="text-left px-4 py-3 text-sm font-medium text-text-muted">Model</th>
                        <th className="text-left px-4 py-3 text-sm font-medium text-text-muted">Status</th>
                        <th className="text-center px-4 py-3 text-sm font-medium text-text-muted">RPM</th>
                        <th className="text-center px-4 py-3 text-sm font-medium text-text-muted">TPM</th>
                        <th className="text-center px-4 py-3 text-sm font-medium text-text-muted">RPD</th>
                        <th className="text-left px-4 py-3 text-sm font-medium text-text-muted">Usage</th>
                        <th className="text-left px-4 py-3 text-sm font-medium text-text-muted">Wait Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {usageData.map(({ model, status }) => {
                        const color = getStatusColor(status);
                        const maxUsage = Math.max(
                          status.percentUsed.rpm,
                          status.percentUsed.rpd
                        );

                        return (
                          <tr 
                            key={model.id} 
                            className={`hover:bg-secondary-bg/50 ${!status.available ? "opacity-75" : ""}`}
                          >
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-text-primary">{model.name}</p>
                                <p className="text-xs text-text-muted">{model.modelId}</p>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                {getStatusIcon(status)}
                                <span className={`text-sm ${
                                  color === "red" ? "text-red-400" :
                                  color === "yellow" ? "text-yellow-400" :
                                  "text-green-400"
                                }`}>
                                  {status.available ? "Available" : "Rate Limited"}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="text-text-primary">
                                {status.current.rpm}
                              </span>
                              <span className="text-text-muted">
                                /{status.limits.rpm === Infinity ? "∞" : status.limits.rpm}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="text-text-primary">
                                {status.current.tpm.toLocaleString()}
                              </span>
                              <span className="text-text-muted">
                                /{status.limits.tpm === Infinity ? "∞" : status.limits.tpm.toLocaleString()}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="text-text-primary">
                                {status.current.rpd}
                              </span>
                              <span className="text-text-muted">
                                /{status.limits.rpd === Infinity ? "∞" : status.limits.rpd}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="w-32">
                                <div className="flex justify-between text-xs text-text-muted mb-1">
                                  <span>{Math.round(maxUsage)}%</span>
                                </div>
                                <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full transition-all duration-300 ${
                                      color === "red" ? "bg-red-500" :
                                      color === "yellow" ? "bg-yellow-500" :
                                      "bg-green-500"
                                    }`}
                                    style={{ width: `${Math.min(maxUsage, 100)}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {!status.available ? (
                                <span className="text-red-400 text-sm">
                                  {formatWaitTime(status.waitTime)}
                                </span>
                              ) : (
                                <span className="text-text-muted text-sm">-</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Rate Limits Reference */}
              <div className="bg-primary-bg rounded-lg border border-border overflow-hidden">
                <div className="p-4 border-b border-border">
                  <h3 className="text-lg font-semibold text-text-primary">Rate Limits Reference</h3>
                  <p className="text-sm text-text-muted mt-1">
                    Gemini API Free Tier limits for each model
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-secondary-bg">
                      <tr>
                        <th className="text-left px-4 py-3 text-sm font-medium text-text-muted">Model</th>
                        <th className="text-center px-4 py-3 text-sm font-medium text-text-muted">Category</th>
                        <th className="text-center px-4 py-3 text-sm font-medium text-text-muted">RPM (Requests/Min)</th>
                        <th className="text-center px-4 py-3 text-sm font-medium text-text-muted">TPM (Tokens/Min)</th>
                        <th className="text-center px-4 py-3 text-sm font-medium text-text-muted">RPD (Requests/Day)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {models.map((model) => {
                        const limits = getModelRateLimits(model.modelId);
                        return (
                          <tr key={model.id} className="hover:bg-secondary-bg/50">
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-text-primary">{model.name}</p>
                                <p className="text-xs text-text-muted">{model.modelId}</p>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className="text-sm text-text-secondary bg-secondary-bg px-2 py-1 rounded">
                                {limits.category}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center text-text-primary">
                              {limits.rpm === Infinity ? "Unlimited" : limits.rpm}
                            </td>
                            <td className="px-4 py-3 text-center text-text-primary">
                              {limits.tpm === Infinity ? "Unlimited" : limits.tpm.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-center text-text-primary">
                              {limits.rpd === Infinity ? "Unlimited" : limits.rpd.toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Info Note */}
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <div className="flex gap-3">
                  <AlertTriangle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-text-primary font-medium">About Rate Limit Tracking</p>
                    <p className="text-sm text-text-muted mt-1">
                      This tracking is based on local usage only. Actual API limits may vary based on your Google AI Studio account. 
                      Token estimates are approximate (~4 characters per token). Data is synced to the database for persistence.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
