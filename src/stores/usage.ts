import { defineStore } from "pinia";
import { ref, computed } from "vue";
import type { UsageResponse, ApiErrorKind, AppConfig } from "../types";
import { DEFAULT_POLL_INTERVAL } from "../config";

export function getGaugeColor(percent: number): string {
  if (percent < 50) return "#4ade80";
  if (percent <= 80) return "#facc15";
  return "#ef4444";
}

export function formatTimeUntilReset(resetsAt: string | null): string {
  if (!resetsAt) return "";
  const diff = new Date(resetsAt).getTime() - Date.now();
  if (diff <= 0) return "Resetting soon";

  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export const useUsageStore = defineStore("usage", () => {
  const usage = ref<UsageResponse | null>(null);
  const errorState = ref<{ kind: ApiErrorKind; message: string } | null>(null);
  const isLoading = ref(false);
  const lastSyncedAt = ref<string | null>(null);
  const hasCredentials = ref(false);

  const config = ref<AppConfig>({
    pollIntervalMinutes: DEFAULT_POLL_INTERVAL,
    credentialPath: "",
    alertThreshold: 80,
    launchAtStartup: false,
    alwaysOnTop: false,
  });

  const sevenDay = computed(() => usage.value?.seven_day ?? { utilization: 0, resets_at: null });
  const fiveHour = computed(() => usage.value?.five_hour ?? { utilization: 0, resets_at: null });
  const opus = computed(() => usage.value?.seven_day_opus ?? { utilization: 0, resets_at: null });

  function updateFromResponse(data: UsageResponse) {
    usage.value = data;
    lastSyncedAt.value = new Date().toISOString();
    errorState.value = null;
  }

  function setError(kind: ApiErrorKind, message: string) {
    errorState.value = { kind, message };
  }

  function clearError() {
    errorState.value = null;
  }

  return {
    usage,
    errorState,
    isLoading,
    lastSyncedAt,
    hasCredentials,
    config,
    sevenDay,
    fiveHour,
    opus,
    updateFromResponse,
    setError,
    clearError,
  };
});
