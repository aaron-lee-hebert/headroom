<script setup lang="ts">
import { computed } from "vue";
import { getGaugeColor } from "../stores/usage";

const props = defineProps<{
  percent: number;
  label: string;
  resetTime: string;
}>();

const color = computed(() => getGaugeColor(props.percent));
const barWidth = computed(() => Math.min(props.percent, 100) + "%");
</script>

<template>
  <div class="mini-gauge">
    <div class="mini-header">
      <span class="mini-label">{{ label }}</span>
      <span class="mini-percent" :style="{ color }">{{ percent }}%</span>
    </div>
    <div class="mini-bar-bg">
      <div class="mini-bar-fill" :style="{ width: barWidth, backgroundColor: color }" />
    </div>
    <div v-if="resetTime" class="mini-reset">Resets in {{ resetTime }}</div>
  </div>
</template>

<style scoped>
.mini-gauge {
  margin-bottom: 10px;
}

.mini-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 3px;
}

.mini-label {
  font-size: 0.8rem;
  color: #999;
}

.mini-percent {
  font-size: 0.8rem;
  font-weight: 600;
  transition: color 0.6s ease;
}

.mini-bar-bg {
  height: 6px;
  background: #2a2a3e;
  border-radius: 3px;
  overflow: hidden;
}

.mini-bar-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.6s ease, background-color 0.6s ease;
}

.mini-reset {
  font-size: 0.7rem;
  color: #555;
  margin-top: 2px;
}
</style>
