// Response from GET https://api.anthropic.com/api/oauth/usage
export interface UsageWindow {
  utilization: number; // 0-100 percentage
  resets_at: string | null; // ISO timestamp
}

export interface UsageResponse {
  five_hour: UsageWindow;
  seven_day: UsageWindow;
  seven_day_oauth_apps: UsageWindow | null;
  seven_day_opus: UsageWindow;
}

// Persisted settings
export interface AppConfig {
  pollIntervalMinutes: number; // default: 5
  credentialPath: string; // override path to .credentials.json
  alertThreshold: number; // 0-100, default: 80. 0 = disabled
  launchAtStartup: boolean; // default: false
  alwaysOnTop: boolean; // default: false
}

// Error states
export type ApiErrorKind = "no_credentials" | "unauthorized" | "rate_limited" | "network" | "unknown";

export interface ApiError {
  kind: ApiErrorKind;
  message: string;
}
