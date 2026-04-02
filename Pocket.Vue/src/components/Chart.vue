<script setup lang="ts">
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
} from 'echarts/components';
import * as echarts from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';
import { onMounted, onUnmounted, ref, watch } from 'vue';

echarts.use([TooltipComponent, LegendComponent, PieChart, GridComponent, LineChart, BarChart, CanvasRenderer]);

const props = withDefaults(defineProps<{
  option: Record<string, any>;
  width?: string;
  height?: string;
}>(), {
  width: '100%',
  height: '300px',
});

const chartRef = ref<HTMLDivElement>();
let chartInstance: echarts.ECharts | null = null;

function initChart() {
  if (!chartRef.value) return;
  if (chartInstance) return;
  chartInstance = echarts.init(chartRef.value);
  chartInstance.setOption(props.option);
}

function handleResize() {
  chartInstance?.resize();
}

// Re-init when ref becomes available (e.g. v-if / tab switching)
watch(chartRef, (el) => {
  if (el && !chartInstance) {
    chartInstance = echarts.init(el);
    chartInstance.setOption(props.option);
  }
});

watch(
  () => props.option,
  (newOption) => {
    if (chartInstance) {
      chartInstance.setOption(newOption, true);
    }
  },
  { deep: true },
);

onMounted(() => {
  initChart();
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  chartInstance?.dispose();
  chartInstance = null;
});
</script>

<template>
  <div ref="chartRef" :style="{ width, height }" />
</template>
