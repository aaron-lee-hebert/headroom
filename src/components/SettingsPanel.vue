<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useUsageStore } from "../stores/usage";
import { useConfig } from "../composables/useConfig";
import { isEnabled } from "@tauri-apps/plugin-autostart";

const emit = defineEmits<{ (e: "back"): void }>();
const store = useUsageStore();
const { saveConfig } = useConfig();

const pollInterval = ref(store.config.pollIntervalMinutes);
const credentialPath = ref(store.config.credentialPath);
const alertThreshold = ref(store.config.alertThreshold);
const launchAtStartup = ref(store.config.launchAtStartup);
const alwaysOnTop = ref(store.config.alwaysOnTop);

async function handleSave() {
  await saveConfig({
    pollIntervalMinutes: pollInterval.value,
    credentialPath: credentialPath.value,
    alertThreshold: alertThreshold.value,
    launchAtStartup: launchAtStartup.value,
    alwaysOnTop: alwaysOnTop.value,
  });
  emit("back");
}

onMounted(async () => {
  // Sync local refs from the already-loaded Pinia store
  pollInterval.value = store.config.pollIntervalMinutes;
  credentialPath.value = store.config.credentialPath;
  alertThreshold.value = store.config.alertThreshold;
  launchAtStartup.value = store.config.launchAtStartup;
  alwaysOnTop.value = store.config.alwaysOnTop;

  // Sync autostart toggle with actual OS state
  try {
    launchAtStartup.value = await isEnabled();
  } catch (e) {
    console.warn("Autostart plugin unavailable:", e);
  }
});
</script>

<template>
  <div class="settings">
    <div class="settings-header">
      <button class="btn-back" @click="handleSave">&larr; Back</button>
      <h2>Settings</h2>
    </div>

    <div v-if="!store.hasCredentials" class="info-box">
      Headroom reads your Claude Code OAuth credentials automatically.
      If you haven't signed in yet, run <code>claude</code> in your terminal first.
    </div>

    <template v-if="store.hasCredentials">
      <div class="field">
        <span>Alert Threshold</span>
        <div class="threshold-row">
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            v-model.number="alertThreshold"
            class="threshold-slider"
          />
          <span class="threshold-value">{{ alertThreshold === 0 ? 'Off' : alertThreshold + '%' }}</span>
        </div>
        <span class="hint">
          {{ alertThreshold === 0
            ? 'Notifications disabled.'
            : `You\u2019ll be notified when session usage reaches ${alertThreshold}%.` }}
        </span>
      </div>

      <label class="field">
        <span>Poll Interval</span>
        <select v-model.number="pollInterval">
          <option :value="1">1 minute</option>
          <option :value="5">5 minutes</option>
          <option :value="15">15 minutes</option>
          <option :value="30">30 minutes</option>
        </select>
      </label>

      <div class="toggles">
        <label class="toggle-label">
          <input type="checkbox" v-model="launchAtStartup" />
          <span class="toggle-text">Launch at Windows startup</span>
        </label>
        <label class="toggle-label">
          <input type="checkbox" v-model="alwaysOnTop" />
          <span class="toggle-text">Always on top</span>
        </label>
      </div>
    </template>

    <label class="field">
      <span>Credential File Override</span>
      <input
        type="text"
        v-model="credentialPath"
        placeholder="Auto-detect (~/.claude/.credentials.json)"
        spellcheck="false"
      />
      <span class="hint">Leave empty to use the default Claude Code credential location.</span>
    </label>
  </div>
</template>

<style scoped>
.settings {
  padding: 16px;
}

.settings-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.settings-header h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.info-box {
  background: rgba(74, 222, 128, 0.08);
  border: 1px solid rgba(74, 222, 128, 0.2);
  border-radius: 6px;
  padding: 10px 12px;
  font-size: 0.8rem;
  color: #aaa;
  margin-bottom: 18px;
  line-height: 1.5;
}

.info-box code {
  background: #2a2a3e;
  padding: 1px 5px;
  border-radius: 3px;
  color: #4ade80;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 14px;
  font-size: 0.85rem;
}

.field span {
  color: #999;
}

.hint {
  font-size: 0.75rem;
  color: #555 !important;
}

.toggles {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 14px;
}

.toggle-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 0.85rem;
}

.toggle-label input[type="checkbox"] {
  accent-color: #4ade80;
  width: 16px;
  height: 16px;
  margin: 0;
}

.toggle-text {
  color: #e0e0e0 !important;
}

input,
select {
  background: #16162a;
  border: 1px solid #333;
  border-radius: 4px;
  color: #e0e0e0;
  padding: 6px 8px;
  font-size: 0.85rem;
  font-family: inherit;
}

input:focus,
select:focus {
  outline: none;
  border-color: #4ade80;
}

.btn-back {
  background: none;
  border: 1px solid #444;
  color: #e0e0e0;
  padding: 4px 10px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.85rem;
}

.btn-back:hover {
  border-color: #4ade80;
}

.threshold-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.threshold-slider {
  flex: 1;
  accent-color: #4ade80;
  height: 6px;
}

.threshold-value {
  min-width: 36px;
  text-align: right;
  font-size: 0.85rem;
  font-weight: 600;
  color: #e0e0e0 !important;
}
</style>
