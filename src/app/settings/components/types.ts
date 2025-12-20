// Settings page types

export interface AIModel {
  id: string;
  name: string;
  provider: string;
  modelId: string;
  description: string | null;
  isActive: boolean;
}

export interface ImportResult {
  success: boolean;
  message: string;
}

// Setting keys
export const SETTING_KEYS = {
  GLOBAL_COMMAND: "global_command",
  GEMINI_API_KEY: "gemini_api_key",
  SYSTEM_PROMPT: "SYSTEM_PROMPT",
  GEMMA_PROMPT_TEMPLATE: "GEMMA_PROMPT_TEMPLATE",
} as const;
