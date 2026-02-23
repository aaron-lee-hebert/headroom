import { load } from "@tauri-apps/plugin-store";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { enable, disable } from "@tauri-apps/plugin-autostart";
import { useUsageStore } from "../stores/usage";
import type { AppConfig } from "../types";

const STORE_KEYS = {
  pollInterval: "pollInterval",
  credentialPath: "credentialPath",
  alertThreshold: "alertThreshold",
  launchAtStartup: "launchAtStartup",
  alwaysOnTop: "alwaysOnTop",
} as const;

export function useConfig() {
  const store = useUsageStore();

  async function loadConfig(): Promise<void> {
    try {
      const tauriStore = await load("config.json", { defaults: {} });
      const savedInterval = await tauriStore.get<number>(STORE_KEYS.pollInterval);
      const savedPath = await tauriStore.get<string>(STORE_KEYS.credentialPath);
      const savedThreshold = await tauriStore.get<number>(STORE_KEYS.alertThreshold);
      const savedStartup = await tauriStore.get<boolean>(STORE_KEYS.launchAtStartup);
      const savedOnTop = await tauriStore.get<boolean>(STORE_KEYS.alwaysOnTop);

      if (savedInterval) store.config.pollIntervalMinutes = savedInterval;
      if (savedPath) store.config.credentialPath = savedPath;
      if (savedThreshold !== null && savedThreshold !== undefined)
        store.config.alertThreshold = savedThreshold;
      if (savedStartup !== null && savedStartup !== undefined)
        store.config.launchAtStartup = savedStartup;
      if (savedOnTop) {
        store.config.alwaysOnTop = true;
        try {
          await getCurrentWindow().setAlwaysOnTop(true);
        } catch (e) {
          console.warn("Failed to set alwaysOnTop:", e);
        }
      }
    } catch (e) {
      console.warn("Failed to load config (may be first launch):", e);
    }
  }

  async function saveConfig(values: AppConfig): Promise<void> {
    store.config.pollIntervalMinutes = values.pollIntervalMinutes;
    store.config.credentialPath = values.credentialPath;
    store.config.alertThreshold = values.alertThreshold;
    store.config.launchAtStartup = values.launchAtStartup;
    store.config.alwaysOnTop = values.alwaysOnTop;

    try {
      await getCurrentWindow().setAlwaysOnTop(values.alwaysOnTop);
    } catch (e) {
      console.warn("Failed to set alwaysOnTop:", e);
    }

    try {
      if (values.launchAtStartup) await enable();
      else await disable();
    } catch (e) {
      console.warn("Failed to set autostart:", e);
    }

    try {
      const tauriStore = await load("config.json", { defaults: {}, autoSave: true });
      await tauriStore.set(STORE_KEYS.pollInterval, values.pollIntervalMinutes);
      await tauriStore.set(STORE_KEYS.credentialPath, values.credentialPath);
      await tauriStore.set(STORE_KEYS.alertThreshold, values.alertThreshold);
      await tauriStore.set(STORE_KEYS.launchAtStartup, values.launchAtStartup);
      await tauriStore.set(STORE_KEYS.alwaysOnTop, values.alwaysOnTop);
    } catch (e) {
      console.warn("Failed to persist config to disk:", e);
    }
  }

  return { loadConfig, saveConfig };
}
