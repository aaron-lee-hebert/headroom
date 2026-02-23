<script setup lang="ts">
import { computed } from "vue";
import { getGaugeColor } from "../stores/usage";

const props = withDefaults(defineProps<{
  percent: number;
  label: string;
  resetTime: string;
  size?: number;
}>(), {
  size: 180,
});

const color = computed(() => getGaugeColor(props.percent));

const STROKE_WIDTH = 10;
const center = computed(() => props.size / 2);
const radius = computed(() => props.size / 2 - STROKE_WIDTH / 2 - 4);
const circumference = computed(() => 2 * Math.PI * radius.value);

const dashOffset = computed(() => {
  const fraction = Math.min(props.percent, 100) / 100;
  return circumference.value * (1 - fraction);
});
</script>

<template>
  <div class="gauge-wrapper">
    <div class="gauge-container" :style="{ width: size + 'px', height: size + 'px' }">
      <svg :viewBox="`0 0 ${size} ${size}`" class="gauge-ring">
        <circle
          :cx="center"
          :cy="center"
          :r="radius"
          fill="none"
          stroke="#2a2a3e"
          :stroke-width="STROKE_WIDTH"
        />
        <circle
          :cx="center"
          :cy="center"
          :r="radius"
          fill="none"
          :stroke="color"
          :stroke-width="STROKE_WIDTH"
          stroke-linecap="round"
          :stroke-dasharray="circumference"
          :stroke-dashoffset="dashOffset"
          class="gauge-progress"
          :transform="`rotate(-90 ${center} ${center})`"
        />
      </svg>
      <div class="gauge-text">
        <span class="gauge-percent" :style="{ color }">{{ percent }}%</span>
        <span class="gauge-label">{{ label }}</span>
      </div>
    </div>
    <div v-if="resetTime" class="reset-time">Resets in {{ resetTime }}</div>
  </div>
</template>

<style scoped>
.gauge-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.gauge-container {
  position: relative;
}

.gauge-ring {
  width: 100%;
  height: 100%;
}

.gauge-progress {
  transition: stroke-dashoffset 0.6s ease, stroke 0.6s ease;
}

.gauge-text {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.gauge-percent {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1;
  transition: color 0.6s ease;
}

.gauge-label {
  font-size: 0.7rem;
  color: #888;
  margin-top: 2px;
}

.reset-time {
  text-align: center;
  font-size: 0.65rem;
  color: #666;
  margin-top: 2px;
}
</style>
