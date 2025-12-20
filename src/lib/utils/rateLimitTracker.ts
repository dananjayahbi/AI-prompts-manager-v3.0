/**
 * Rate Limit Tracker Service
 * 
 * Tracks API usage locally to prevent hitting Gemini API rate limits.
 * Uses localStorage for persistence across page reloads.
 * Also syncs with database for persistent storage.
 * 
 * Tracks:
 * - RPM (Requests Per Minute)
 * - TPM (Tokens Per Minute) - estimated
 * - RPD (Requests Per Day)
 */

import { getModelRateLimits, TIME_CONSTANTS, type ModelRateLimits } from "@/lib/constants/rateLimits";

// Storage key for rate limit data
const STORAGE_KEY = "gemini_rate_limit_tracker";

// Interface for tracking a single request
interface RequestRecord {
  timestamp: number;
  modelId: string;
  estimatedTokens: number;
}

// Interface for the stored data
interface RateLimitData {
  requests: RequestRecord[];
  lastCleanup: number;
}

// Interface for rate limit status
export interface RateLimitStatus {
  modelId: string;
  limits: ModelRateLimits;
  current: {
    rpm: number;
    tpm: number;
    rpd: number;
  };
  available: boolean;
  blockedUntil: number | null;
  waitTime: number; // milliseconds until available
  percentUsed: {
    rpm: number;
    tpm: number;
    rpd: number;
  };
}

/**
 * Get stored rate limit data from localStorage
 */
function getStoredData(): RateLimitData {
  if (typeof window === "undefined") {
    return { requests: [], lastCleanup: Date.now() };
  }
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error("Failed to parse rate limit data:", error);
  }
  
  return { requests: [], lastCleanup: Date.now() };
}

/**
 * Save rate limit data to localStorage
 */
function saveData(data: RateLimitData): void {
  if (typeof window === "undefined") return;
  
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Failed to save rate limit data:", error);
  }
}

/**
 * Sync request to database (non-blocking)
 */
async function syncToDatabase(modelId: string, estimatedTokens: number): Promise<void> {
  try {
    await fetch("/api/api-usage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ modelId, estimatedTokens }),
    });
  } catch (error) {
    console.error("Failed to sync usage to database:", error);
    // Non-blocking - localStorage is primary storage
  }
}

/**
 * Clean up old requests (older than 24 hours)
 */
function cleanupOldRequests(data: RateLimitData): RateLimitData {
  const now = Date.now();
  const dayAgo = now - TIME_CONSTANTS.DAY;
  
  // Only cleanup if it's been more than an hour since last cleanup
  if (now - data.lastCleanup < TIME_CONSTANTS.HOUR) {
    return data;
  }
  
  return {
    requests: data.requests.filter(r => r.timestamp > dayAgo),
    lastCleanup: now,
  };
}

/**
 * Record a new API request
 */
export function recordRequest(modelId: string, estimatedTokens: number = 1000): void {
  let data = getStoredData();
  data = cleanupOldRequests(data);
  
  data.requests.push({
    timestamp: Date.now(),
    modelId,
    estimatedTokens,
  });
  
  saveData(data);
  
  // Also sync to database (non-blocking)
  syncToDatabase(modelId, estimatedTokens);
}

/**
 * Get the rate limit status for a specific model
 */
export function getRateLimitStatus(modelId: string): RateLimitStatus {
  const limits = getModelRateLimits(modelId);
  let data = getStoredData();
  data = cleanupOldRequests(data);
  
  const now = Date.now();
  const minuteAgo = now - TIME_CONSTANTS.MINUTE;
  const dayAgo = now - TIME_CONSTANTS.DAY;
  
  // Filter requests for this model
  const modelRequests = data.requests.filter(r => r.modelId === modelId);
  
  // Calculate current usage
  const requestsLastMinute = modelRequests.filter(r => r.timestamp > minuteAgo);
  const requestsLastDay = modelRequests.filter(r => r.timestamp > dayAgo);
  
  const currentRpm = requestsLastMinute.length;
  const currentTpm = requestsLastMinute.reduce((sum, r) => sum + r.estimatedTokens, 0);
  const currentRpd = requestsLastDay.length;
  
  // Check if any limit is exceeded
  const rpmExceeded = currentRpm >= limits.rpm;
  const tpmExceeded = currentTpm >= limits.tpm;
  const rpdExceeded = currentRpd >= limits.rpd;
  
  const isBlocked = rpmExceeded || tpmExceeded || rpdExceeded;
  
  // Calculate when the model will be available again
  let blockedUntil: number | null = null;
  let waitTime = 0;
  
  if (isBlocked) {
    if (rpdExceeded && limits.rpd !== Infinity) {
      // RPD exceeded - wait until oldest request from day is more than 24h old
      const oldestDayRequest = modelRequests
        .filter(r => r.timestamp > dayAgo)
        .sort((a, b) => a.timestamp - b.timestamp)[0];
      
      if (oldestDayRequest) {
        blockedUntil = oldestDayRequest.timestamp + TIME_CONSTANTS.DAY;
      }
    } else if (rpmExceeded || tpmExceeded) {
      // RPM/TPM exceeded - wait until oldest request from minute is more than 1 min old
      const oldestMinuteRequest = modelRequests
        .filter(r => r.timestamp > minuteAgo)
        .sort((a, b) => a.timestamp - b.timestamp)[0];
      
      if (oldestMinuteRequest) {
        blockedUntil = oldestMinuteRequest.timestamp + TIME_CONSTANTS.MINUTE;
      }
    }
    
    if (blockedUntil) {
      waitTime = Math.max(0, blockedUntil - now);
    }
  }
  
  return {
    modelId,
    limits,
    current: {
      rpm: currentRpm,
      tpm: currentTpm,
      rpd: currentRpd,
    },
    available: !isBlocked,
    blockedUntil,
    waitTime,
    percentUsed: {
      rpm: limits.rpm === Infinity ? 0 : (currentRpm / limits.rpm) * 100,
      tpm: limits.tpm === Infinity ? 0 : (currentTpm / limits.tpm) * 100,
      rpd: limits.rpd === Infinity ? 0 : (currentRpd / limits.rpd) * 100,
    },
  };
}

/**
 * Get rate limit status for all provided models
 */
export function getAllModelStatuses(modelIds: string[]): Record<string, RateLimitStatus> {
  const statuses: Record<string, RateLimitStatus> = {};
  
  for (const modelId of modelIds) {
    statuses[modelId] = getRateLimitStatus(modelId);
  }
  
  return statuses;
}

/**
 * Check if a model is available for use
 */
export function isModelAvailable(modelId: string): boolean {
  return getRateLimitStatus(modelId).available;
}

/**
 * Get the wait time in a human-readable format
 */
export function formatWaitTime(milliseconds: number): string {
  if (milliseconds <= 0) return "Available now";
  
  const seconds = Math.ceil(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  }
  
  if (minutes > 0) {
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  }
  
  return `${seconds}s`;
}

/**
 * Clear all rate limit data (for testing/debugging)
 */
export function clearRateLimitData(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Get a summary of all usage across all models
 */
export function getUsageSummary(): {
  totalRequestsToday: number;
  totalTokensToday: number;
  modelBreakdown: Record<string, { requests: number; tokens: number }>;
} {
  let data = getStoredData();
  data = cleanupOldRequests(data);
  
  const dayAgo = Date.now() - TIME_CONSTANTS.DAY;
  const todayRequests = data.requests.filter(r => r.timestamp > dayAgo);
  
  const modelBreakdown: Record<string, { requests: number; tokens: number }> = {};
  
  for (const request of todayRequests) {
    if (!modelBreakdown[request.modelId]) {
      modelBreakdown[request.modelId] = { requests: 0, tokens: 0 };
    }
    modelBreakdown[request.modelId].requests++;
    modelBreakdown[request.modelId].tokens += request.estimatedTokens;
  }
  
  return {
    totalRequestsToday: todayRequests.length,
    totalTokensToday: todayRequests.reduce((sum, r) => sum + r.estimatedTokens, 0),
    modelBreakdown,
  };
}

/**
 * Estimate tokens for a prompt (rough estimation)
 * Uses approximately 4 characters per token as a rough estimate
 */
export function estimateTokens(text: string): number {
  // Rough estimation: ~4 characters per token for English text
  return Math.ceil(text.length / 4);
}
