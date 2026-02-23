<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { useUsageStore, formatTimeUntilReset } from "./stores/usage";
import { useConfig } from "./composables/useConfig";
import { usePolling } from "./composables/usePolling";
import UsageGauge from "./components/UsageGauge.vue";
import MiniGauge from "./components/MiniGauge.vue";
import SettingsPanel from "./components/SettingsPanel.vue";

const store = useUsageStore();
const { loadConfig } = useConfig();
const { syncAgo, sync, loadToken, start, stop } = usePolling();

const showSettings = ref(false);

async function handleSettingsBack() {
  showSettings.value = false;
  await loadToken();
  if (store.hasCredentials) {
    sync();
  }
}

onMounted(async () => {
  await loadConfig();
  await start();
});

onUnmounted(() => {
  stop();
});
</script>

<template>
  <div class="app">
    <SettingsPanel v-if="showSettings" @back="handleSettingsBack" />

    <template v-else>
      <header class="header">
        <span class="title">Headroom</span>
        <button class="btn-icon" @click="showSettings = true" title="Settings">&#9881;</button>
      </header>

      <!-- No credentials state -->
      <div v-if="!store.hasCredentials" class="empty-state">
        <div class="empty-msg">
          No Claude Code credentials found.<br />
          Run <code>claude</code> in your terminal to sign in, then relaunch.
        </div>
        <button class="btn-retry" @click="loadToken">Retry</button>
      </div>

      <!-- Main view -->
      <template v-else>
        <div class="main-content">
          <!-- Error banner -->
          <div v-if="store.errorState" class="error-banner">
            {{ store.errorState.message }}
          </div>

          <!-- Dual ring gauges -->
          <div class="gauges-row">
            <UsageGauge
              :percent="store.fiveHour.utilization"
              label="5-hour session"
              :reset-time="formatTimeUntilReset(store.fiveHour.resets_at)"
              :size="150"
            />
            <UsageGauge
              :percent="store.sevenDay.utilization"
              label="Weekly usage"
              :reset-time="formatTimeUntilReset(store.sevenDay.resets_at)"
              :size="150"
            />
          </div>

          <!-- Opus bar (conditional) -->
          <div v-if="store.opus.utilization > 0 || store.opus.resets_at" class="secondary">
            <MiniGauge
              :percent="store.opus.utilization"
              label="Opus (weekly)"
              :reset-time="formatTimeUntilReset(store.opus.resets_at)"
            />
          </div>
        </div>

        <footer class="footer">
          <span class="sync-text">
            Last synced: {{ syncAgo }}
            <span v-if="store.isLoading" class="loading-dot">&bull;</span>
          </span>
          <button class="btn-icon btn-refresh" @click="sync" :disabled="store.isLoading" title="Refresh">
            &#8635;
          </button>
        </footer>
      </template>
    </template>
  </div>
</template>

<style scoped>
.app {
  background: #1a1a2e;
  color: #e0e0e0;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 14px;
  user-select: none;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  border-bottom: 1px solid #2a2a3e;
}

.title {
  font-weight: 700;
  font-size: 0.95rem;
}

.btn-icon {
  background: none;
  border: none;
  color: #888;
  font-size: 1.2rem;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 4px;
}

.btn-icon:hover {
  color: #e0e0e0;
  background: #2a2a3e;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #666;
  padding: 40px 24px;
  text-align: center;
  gap: 16px;
}

.empty-msg {
  line-height: 1.6;
}

.empty-msg code {
  background: #2a2a3e;
  padding: 1px 5px;
  border-radius: 3px;
  color: #4ade80;
}

.btn-retry {
  background: #1e3a5f;
  border: none;
  color: #e0e0e0;
  padding: 6px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.85rem;
}

.btn-retry:hover {
  background: #274d7a;
}

.main-content {
  flex: 1;
  padding: 12px 16px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.error-banner {
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: 0.8rem;
  margin-bottom: 12px;
  align-self: stretch;
  text-align: center;
}

.gauges-row {
  display: flex;
  justify-content: center;
  gap: 12px;
  width: 100%;
}

.secondary {
  width: 100%;
  margin-top: 12px;
}

.footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  border-top: 1px solid #2a2a3e;
}

.sync-text {
  font-size: 0.75rem;
  color: #666;
}

.loading-dot {
  color: #4ade80;
  animation: pulse 1s infinite;
}

.btn-refresh {
  font-size: 1.1rem;
}

.btn-refresh:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
</style>
