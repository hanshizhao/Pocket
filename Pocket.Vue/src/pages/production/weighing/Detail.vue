<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import { getWeighingRecordById, updateWeighingStatus } from '@/api/weighing';
import type { WeighingRecordInfo } from '@/api/model/weighingModel';
import { formatDate } from '@/utils/format';

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const detail = ref<WeighingRecordInfo | null>(null);
const recordId = computed(() => Number(route.params.id));
const isValidId = computed(() => recordId.value > 0 && Number.isFinite(recordId.value));

// ========== Computed ==========
const canReceive = computed(() => detail.value?.status === 0);
const canComplete = computed(() => detail.value?.status === 1);

// ========== Detail Columns ==========
const detailColumns: PrimaryTableCol[] = [
  { colKey: 'materialName', title: '物料名称', width: 200 },
  { colKey: 'concentration', title: '浓度', width: 120 },
  { colKey: 'plannedQty', title: '计划用量', width: 120 },
  { colKey: 'actualQty', title: '实际用量', width: 120 },
];

// ========== Methods ==========
async function fetchDetail() {
  loading.value = true;
  try {
    detail.value = await getWeighingRecordById(recordId.value);
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取称料详情失败');
  } finally {
    loading.value = false;
  }
}

async function onReceive() {
  const confirmDialog = DialogPlugin.confirm({
    header: '确认接收',
    body: '确定要接收该称料单吗？',
    confirmBtn: { content: '确认', theme: 'primary' },
    cancelBtn: { content: '取消' },
    onConfirm: async () => {
      try {
        await updateWeighingStatus(recordId.value, 1);
        MessagePlugin.success('已接收');
        fetchDetail();
      } catch (e: any) {
        MessagePlugin.error(e?.message || '操作失败');
      }
      confirmDialog.destroy();
    },
  });
}

async function onComplete() {
  const confirmDialog = DialogPlugin.confirm({
    header: '确认完成',
    body: '确定要标记该称料单为已完成吗？',
    confirmBtn: { content: '确认', theme: 'primary' },
    cancelBtn: { content: '取消' },
    onConfirm: async () => {
      try {
        await updateWeighingStatus(recordId.value, 2);
        MessagePlugin.success('已完成');
        fetchDetail();
      } catch (e: any) {
        MessagePlugin.error(e?.message || '操作失败');
      }
      confirmDialog.destroy();
    },
  });
}

function goBack() {
  router.push('/production/weighing');
}

// ========== Lifecycle ==========
onMounted(() => {
  if (isValidId.value) {
    fetchDetail();
  } else {
    MessagePlugin.error('无效的称料记录 ID');
    router.replace('/production/weighing');
  }
});
</script>

<template>
  <t-card :bordered="false" :loading="loading">
    <template #header>
      <t-row justify="space-between" align="middle">
        <span>称料详情 — {{ detail?.documentNo || '' }}</span>
        <t-space>
          <t-button theme="default" variant="text" @click="goBack">返回列表</t-button>
        </t-space>
      </t-row>
    </template>

    <template v-if="detail">
      <!-- Status -->
      <t-row style="margin-bottom: 16px">
        <t-tag
          variant="light"
          :theme="detail.status === 2 ? 'success' : detail.status === 1 ? 'primary' : 'warning'"
          size="large"
        >
          {{ detail.statusText }}
        </t-tag>
      </t-row>

      <!-- 基本信息 -->
      <t-card :bordered="true" title="基本信息" style="margin-bottom: 16px">
        <t-row :gutter="[24, 16]">
          <t-col :span="4"><span class="info-label">称料单号：</span>{{ detail.documentNo }}</t-col>
          <t-col :span="4"><span class="info-label">订单号：</span>{{ detail.orderNo }}</t-col>
          <t-col :span="4"><span class="info-label">色名：</span>{{ detail.colorName }}</t-col>
          <t-col :span="4"><span class="info-label">显示数量：</span>{{ detail.displayQty ?? '-' }}</t-col>
          <t-col :span="4"><span class="info-label">实际数量：</span>{{ detail.actualQty }}</t-col>
          <t-col :span="4"><span class="info-label">操作人：</span>{{ detail.operatorName || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">提交时间：</span>{{ formatDate(detail.submitTime) }}</t-col>
          <t-col v-if="detail.completeTime" :span="4"><span class="info-label">完成时间：</span>{{ formatDate(detail.completeTime) }}</t-col>
        </t-row>
      </t-card>

      <!-- 称料明细 -->
      <t-card :bordered="true" title="称料明细" style="margin-bottom: 16px">
        <t-table :data="detail.details" :columns="detailColumns" :row-key="'id'" size="small">
          <template #actualQty="{ row }">{{ row.actualQty ?? '-' }}</template>
        </t-table>
        <t-tag v-if="!detail.details?.length" variant="light" style="margin-top: 8px">暂无明细</t-tag>
      </t-card>

      <!-- 操作按钮 -->
      <t-card :bordered="true" title="操作">
        <t-space>
          <t-button v-if="canReceive" theme="primary" @click="onReceive">接收</t-button>
          <t-button v-if="canComplete" theme="success" @click="onComplete">完成</t-button>
          <t-tag v-if="detail.status === 2" variant="light" theme="success" size="large">已完成</t-tag>
        </t-space>
      </t-card>
    </template>
  </t-card>
</template>

<style scoped>
.info-label {
  color: var(--td-text-color-secondary);
  margin-right: 4px;
}
</style>
