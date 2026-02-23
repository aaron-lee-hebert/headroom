import { ref, watch } from "vue";
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";
import { invoke } from "@tauri-apps/api/core";
import { useUsageStore } from "../stores/usage";
import { useAnthropicApi } from "./useAnthropicApi";

export function usePolling() {
  const store = useUsageStore();
  const api = useAnthropicApi();
  const syncAgo = ref("Never");

  let oauthToken: string | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let syncAgoTimer: ReturnType<typeof setInterval> | null = null;
  let alertFiredForSession = false;

  async function checkThresholdAlert(sessionUtil: number) {
    const threshold = store.config.alertThreshold;
    if (threshold === 0) return;

    if (sessionUtil >= threshold && !alertFiredForSession) {
      alertFiredForSession = true;

      let permitted = await isPermissionGranted();
      if (!permitted) {
        const permission = await requestPermission();
        permitted = permission === "granted";
      }

      if (permitted) {
        sendNotification({
          title: "Token Usage Alert",
          body: `Your 5-hour session usage has reached ${sessionUtil}% (threshold: ${threshold}%).`,
        });
      }
    } else if (sessionUtil < threshold) {
      alertFiredForSession = false;
    }
  }

  function updateSyncAgo() {
    if (!store.lastSyncedAt) {
      syncAgo.value = "Never";
      return;
    }
    const diff = Date.now() - new Date(store.lastSyncedAt).getTime();
    const mins = Math.floor(diff / 60_000);
    if (mins < 1) syncAgo.value = "Just now";
    else if (mins === 1) syncAgo.value = "1 min ago";
    else syncAgo.value = `${mins} min ago`;
  }

  async function loadToken(): Promise<boolean> {
    const { token, error } = await api.loadCredentialToken(
      store.config.credentialPath
    );
    if (error) {
      store.setError(error.kind, error.message);
      store.hasCredentials = false;
      return false;
    }
    oauthToken = token!;
    store.hasCredentials = true;
    store.clearError();
    return true;
  }

  async function sync() {
    if (!oauthToken) {
      const ok = await loadToken();
      if (!ok) return;
    }

    store.isLoading = true;
    store.clearError();

    const { data, error } = await api.fetchUsage(oauthToken!);

    if (error) {
      store.setError(error.kind, error.message);

      if (error.kind === "unauthorized") {
        oauthToken = null;
      }
      if (error.kind === "rate_limited") {
        setTimeout(sync, 60_000);
      }

      store.isLoading = false;
      return;
    }

    if (data) {
      store.updateFromResponse(data);
      await checkThresholdAlert(data.five_hour.utilization);

      const tooltip = `Session: ${data.five_hour.utilization}% | Weekly: ${data.seven_day.utilization}%`;
      invoke("update_tray_tooltip", { tooltip }).catch((e) =>
        console.warn("Failed to update tray tooltip:", e)
      );
    }

    store.isLoading = false;
    updateSyncAgo();
  }

  function startPolling() {
    stopPolling();
    const ms = store.config.pollIntervalMinutes * 60_000;
    pollTimer = setInterval(sync, ms);
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  watch(
    () => store.config.pollIntervalMinutes,
    () => {
      if (store.hasCredentials) startPolling();
    }
  );

  async function start() {
    const ok = await loadToken();
    if (ok) {
      sync();
      startPolling();
    }
    syncAgoTimer = setInterval(updateSyncAgo, 10_000);
    updateSyncAgo();
  }

  function stop() {
    stopPolling();
    if (syncAgoTimer) clearInterval(syncAgoTimer);
  }

  return { syncAgo, sync, loadToken, start, stop };
}
