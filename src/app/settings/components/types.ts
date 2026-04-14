// Settings page types

export interface ImportResult {
  success: boolean;
  message: string;
}

// Setting keys
export const SETTING_KEYS = {
  GLOBAL_COMMAND: "global_command",
} as const;
