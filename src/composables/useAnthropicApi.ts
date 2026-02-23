import { invoke } from "@tauri-apps/api/core";
import type { UsageResponse, ApiError, ApiErrorKind } from "../types";

function toApiError(kind: ApiErrorKind, message: string): ApiError {
  return { kind, message };
}

/**
 * Type guard: checks whether an unknown catch value is a structured
 * CommandError from the Rust backend (i.e., has { kind, message }).
 */
export function isCommandError(err: unknown): err is ApiError {
  return (
    typeof err === "object" &&
    err !== null &&
    "kind" in err &&
    "message" in err &&
    typeof (err as ApiError).kind === "string" &&
    typeof (err as ApiError).message === "string"
  );
}

/**
 * Extracts an OAuth access token from a parsed credentials JSON object.
 * Supports both nested `{ claudeAiOauth: { accessToken } }` and flat `{ accessToken }`.
 */
export function extractToken(
  parsed: Record<string, unknown>
): string | null {
  const nested = parsed.claudeAiOauth as
    | { accessToken?: string }
    | undefined;
  return nested?.accessToken ?? (parsed.accessToken as string) ?? null;
}

export function useAnthropicApi() {
  async function loadCredentialToken(
    customPath: string
  ): Promise<{ token?: string; error?: ApiError }> {
    try {
      const raw = await invoke<string>("read_credential_file", {
        customPath: customPath || null,
      });
      if (!raw) {
        return {
          error: toApiError(
            "no_credentials",
            "No Claude Code credentials found. Run Claude Code first to sign in."
          ),
        };
      }
      const parsed = JSON.parse(raw);
      const token = extractToken(parsed);
      if (!token) {
        return {
          error: toApiError(
            "no_credentials",
            "Credentials file found but missing access token."
          ),
        };
      }
      return { token };
    } catch (e) {
      console.warn("Failed to read credential file:", e);
      return {
        error: toApiError(
          "no_credentials",
          "Could not read Claude Code credentials. Run Claude Code first to sign in."
        ),
      };
    }
  }

  async function fetchUsage(
    token: string
  ): Promise<{ data?: UsageResponse; error?: ApiError }> {
    try {
      const raw = await invoke<string>("fetch_usage", { token });
      const data: UsageResponse = JSON.parse(raw);
      return { data };
    } catch (err: unknown) {
      // Tauri v2 delivers serialized CommandError as a structured object
      if (isCommandError(err)) {
        return { error: err };
      }
      // Fallback for unexpected error shapes
      return { error: toApiError("network", String(err)) };
    }
  }

  return { loadCredentialToken, fetchUsage };
}
