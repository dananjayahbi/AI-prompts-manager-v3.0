/**
 * Gemini API Rate Limits for Free Tier
 * 
 * Based on Google AI Studio Rate Limit page for free tier users.
 * These limits are tracked locally to prevent hitting API limits.
 * 
 * RPM = Requests Per Minute
 * TPM = Tokens Per Minute
 * RPD = Requests Per Day
 */

export interface ModelRateLimits {
  rpm: number;       // Requests per minute
  tpm: number;       // Tokens per minute
  rpd: number;       // Requests per day
  category: string;  // Category from Google AI Studio
}

// Rate limits for each Gemini model (Free Tier)
export const GEMINI_RATE_LIMITS: Record<string, ModelRateLimits> = {
  // Gemma models (Other models category)
  "gemma-3-27b": {
    rpm: 30,
    tpm: 15000,
    rpd: 14400,
    category: "Other models",
  },
  "gemma-3-12b": {
    rpm: 30,
    tpm: 15000,
    rpd: 14400,
    category: "Other models",
  },
  "gemma-3-4b": {
    rpm: 30,
    tpm: 15000,
    rpd: 14400,
    category: "Other models",
  },
  "gemma-3-2b": {
    rpm: 30,
    tpm: 15000,
    rpd: 14400,
    category: "Other models",
  },
  "gemma-3-1b": {
    rpm: 30,
    tpm: 15000,
    rpd: 14400,
    category: "Other models",
  },
  
  // Gemini 2.5 Flash Lite (Text-out models)
  "gemini-2.5-flash-lite": {
    rpm: 10,
    tpm: 250000,
    rpd: 20,
    category: "Text-out models",
  },
  
  // Gemini 2.5 Flash TTS (Multi-modal generative models)
  "gemini-2.5-flash-tts": {
    rpm: 3,
    tpm: 10000,
    rpd: 10,
    category: "Multi-modal generative models",
  },
  
  // Gemini 2.5 Flash (Text-out models)
  "gemini-2.5-flash": {
    rpm: 5,
    tpm: 250000,
    rpd: 20,
    category: "Text-out models",
  },
  
  // Gemini 3 Flash (Text-out models) - if exists
  "gemini-3-flash": {
    rpm: 5,
    tpm: 250000,
    rpd: 20,
    category: "Text-out models",
  },
  
  // Gemini Robotics ER 1.5 Preview (Other models)
  "gemini-robotics-er-1.5-preview": {
    rpm: 10,
    tpm: 250000,
    rpd: 20,
    category: "Other models",
  },
  
  // Gemini 2.5 Pro (Text-out models)
  "gemini-2.5-pro": {
    rpm: 5,
    tpm: 250000,
    rpd: 20,
    category: "Text-out models",
  },
  
  // Gemini 2.0 Flash (Text-out models)
  "gemini-2.0-flash": {
    rpm: 15,
    tpm: 250000,
    rpd: 1500,
    category: "Text-out models",
  },
  
  // Gemini 2.0 Flash Lite (Text-out models)
  "gemini-2.0-flash-lite": {
    rpm: 30,
    tpm: 250000,
    rpd: 1500,
    category: "Text-out models",
  },
  
  // Gemini 1.5 Flash (Text-out models)
  "gemini-1.5-flash": {
    rpm: 15,
    tpm: 1000000,
    rpd: 1500,
    category: "Text-out models",
  },
  
  // Gemini 1.5 Pro (Text-out models)
  "gemini-1.5-pro": {
    rpm: 2,
    tpm: 32000,
    rpd: 50,
    category: "Text-out models",
  },
  
  // Gemini 2.5 Flash Native Audio Dialog (Live API)
  "gemini-2.5-flash-native-audio-dialog": {
    rpm: Infinity, // Unlimited
    tpm: 1000000,
    rpd: Infinity, // Unlimited
    category: "Live API",
  },
};

// Default rate limits for unknown models (conservative)
export const DEFAULT_RATE_LIMITS: ModelRateLimits = {
  rpm: 5,
  tpm: 10000,
  rpd: 20,
  category: "Unknown",
};

/**
 * Get rate limits for a specific model
 * Falls back to default limits if model is not found
 */
export function getModelRateLimits(modelId: string): ModelRateLimits {
  // Try exact match first
  if (GEMINI_RATE_LIMITS[modelId]) {
    return GEMINI_RATE_LIMITS[modelId];
  }
  
  // Try to find a partial match (for model variations)
  const lowerModelId = modelId.toLowerCase();
  for (const [key, limits] of Object.entries(GEMINI_RATE_LIMITS)) {
    if (lowerModelId.includes(key) || key.includes(lowerModelId)) {
      return limits;
    }
  }
  
  return DEFAULT_RATE_LIMITS;
}

// Time constants (in milliseconds)
export const TIME_CONSTANTS = {
  MINUTE: 60 * 1000,
  HOUR: 60 * 60 * 1000,
  DAY: 24 * 60 * 60 * 1000,
};
