<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import { createWeighingTask, getRecentTasks, getWeighingPrintData } from '@/api/weighing';
import type { WeighingTaskInfo, WeighingTaskForm } from '@/api/model/weighingModel';
import { getContractList } from '@/api/contract';
import type { ContractInfo, ContractColorInfo } from '@/api/model/contractModel';
import { formatDate } from '@/utils/format';

// ========== Bin Config ==========
const BIN_COUNT = 6;
const binValues = ref<number[]>(Array(BIN_COUNT).fill(0));
const MAX_CAPACITY = 300;

const totalWeight = computed(() => binValues.value.reduce((sum, v) => sum + (v || 0), 0));
const weightExceeded = computed(() => totalWeight.value > MAX_CAPACITY);

// ========== Color Selection ==========
const colorDialogVisible = ref(false);
const contractList = ref<ContractInfo[]>([]);
const contractLoading = ref(false);
const selectedColor = ref<{ colorId: number; colorName: string; orderNo: string } | null>(null);

const contractColumns: PrimaryTableCol[] = [
  { colKey: 'orderNo', title: '订单号', width: 140 },
  { colKey: 'customerName', title: '客户', width: 120 },
  { colKey: 'op', title: '色位', width: 200, cell: 'colorOp' },
];

async function loadContracts() {
  contractLoading.value = true;
  try {
    const result = await getContractList({ pageNumber: 1, pageSize: 100, status: 3 });
    contractList.value = result.items || [];
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取合同列表失败');
  } finally {
    contractLoading.value = false;
  }
}

function openColorDialog() {
  colorDialogVisible.value = true;
  loadContracts();
}

function selectColor(contract: ContractInfo, color: ContractColorInfo) {
  selectedColor.value = {
    colorId: color.id,
    colorName: color.name,
    orderNo: contract.orderNo,
  };
  colorDialogVisible.value = false;
}

function clearColor() {
  selectedColor.value = null;
}

// ========== Form ==========
const equipmentName = ref('');
const planQty = ref<number | null>(null);
const submitting = ref(false);

async function onSubmit() {
  if (!selectedColor.value) {
    MessagePlugin.warning('请选择合同颜色');
    return;
  }
  if (!equipmentName.value) {
    MessagePlugin.warning('请输入设备名称');
    return;
  }
  if (weightExceeded.value) {
    MessagePlugin.warning(`总重量不能超过 ${MAX_CAPACITY}`);
    return;
  }

  submitting.value = true;
  try {
    const data: WeighingTaskForm = {
      orderNo: selectedColor.value.orderNo,
      colorId: selectedColor.value.colorId,
      colorName: selectedColor.value.colorName,
      equipmentName: equipmentName.value,
      planQty: planQty.value,
      binQuantities: JSON.stringify(binValues.value),
    };
    await createWeighingTask(data);
    MessagePlugin.success('称量任务创建成功');
    // Reset form
    binValues.value = Array(BIN_COUNT).fill(0);
    equipmentName.value = '';
    planQty.value = null;
    selectedColor.value = null;
    fetchRecentTasks();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '创建失败');
  } finally {
    submitting.value = false;
  }
}

// ========== Recent Tasks ==========
const recentTasks = ref<WeighingTaskInfo[]>([]);
const recentLoading = ref(false);

const recentColumns: PrimaryTableCol[] = [
  { colKey: 'workId', title: '工单号', width: 140 },
  { colKey: 'orderNo', title: '订单号', width: 120 },
  { colKey: 'colorName', title: '色名', width: 80 },
  { colKey: 'equipmentName', title: '设备', width: 100 },
  { colKey: 'planQty', title: '计划数量', width: 100 },
  { colKey: 'printCount', title: '打印次数', width: 80 },
  { colKey: 'submitTime', title: '提交时间', width: 160, cell: 'submitTime' },
  { colKey: 'op', title: '操作', width: 80, cell: 'taskOp' },
];

async function fetchRecentTasks() {
  recentLoading.value = true;
  try {
    const result = await getRecentTasks(15);
    recentTasks.value = result || [];
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取最近工单失败');
  } finally {
    recentLoading.value = false;
  }
}

async function onPrint(row: WeighingTaskInfo) {
  try {
    await getWeighingPrintData(row.id);
    MessagePlugin.success('打印数据已获取');
  } catch (e: any) {
    MessagePlugin.error(e?.message || '打印失败');
  }
}

// ========== Lifecycle ==========
onMounted(() => {
  fetchRecentTasks();
});
</script>

<template>
  <t-card :bordered="false">
    <!-- 操作区 -->
    <t-card :bordered="true" title="助剂称量" style="margin-bottom: 16px">
      <t-form label-width="100px">
        <t-row :gutter="[16, 16]">
          <t-col :span="6">
            <t-form-item label="合同颜色">
              <div v-if="selectedColor" style="display: flex; align-items: center; gap: 8px">
                <t-tag variant="light" theme="primary">{{ selectedColor.colorName }}</t-tag>
                <span style="color: var(--td-text-color-secondary)">{{ selectedColor.orderNo }}</span>
                <t-link theme="danger" hover="color" @click="clearColor">清除</t-link>
              </div>
              <t-button v-else theme="primary" variant="outline" @click="openColorDialog">选择颜色</t-button>
            </t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="设备名称">
              <t-input v-model="equipmentName" placeholder="设备名称" />
            </t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="计划数量">
              <t-input-number v-model="planQty" :decimal-places="2" :min="0" placeholder="计划数量" style="width: 100%" />
            </t-form-item>
          </t-col>
        </t-row>

        <!-- 6槽位输入 -->
        <t-row :gutter="[16, 16]" style="margin-top: 12px">
          <t-col v-for="i in BIN_COUNT" :key="i" :span="4">
            <t-form-item :label="`槽位 ${i}`">
              <t-input-number
                v-model="binValues[i - 1]"
                :decimal-places="2"
                :min="0"
                :max="MAX_CAPACITY"
                placeholder="0"
                style="width: 100%"
              />
            </t-form-item>
          </t-col>
        </t-row>

        <!-- 总重量 -->
        <t-row style="margin-top: 12px">
          <t-col :span="12">
            <div style="display: flex; align-items: center; gap: 16px">
              <span :style="{ color: weightExceeded ? 'var(--td-error-color)' : 'var(--td-success-color)', fontWeight: 'bold', fontSize: '16px' }">
                总重量：{{ totalWeight.toFixed(2) }}
              </span>
              <span style="color: var(--td-text-color-secondary)">/ 最大容量：{{ MAX_CAPACITY }}</span>
              <t-tag v-if="weightExceeded" variant="light" theme="danger">超出最大容量</t-tag>
            </div>
          </t-col>
        </t-row>

        <t-row style="margin-top: 16px">
          <t-col :span="12">
            <t-space>
              <t-button theme="primary" :loading="submitting" :disabled="weightExceeded" @click="onSubmit">保存</t-button>
            </t-space>
          </t-col>
        </t-row>
      </t-form>
    </t-card>

    <!-- 最近工单 -->
    <t-card :bordered="true" title="最近工单" :loading="recentLoading">
      <t-table
        :data="recentTasks"
        :columns="recentColumns"
        :row-key="'id'"
        size="small"
      >
        <template #submitTime="{ row }">
          {{ formatDate(row.submitTime) }}
        </template>
        <template #taskOp="{ row }">
          <t-link theme="primary" hover="color" @click="onPrint(row)">打印</t-link>
        </template>
        <template #empty>
          <t-tag variant="light">暂无工单</t-tag>
        </template>
      </t-table>
    </t-card>

    <!-- 合同色位选择弹窗 -->
    <t-dialog v-model:visible="colorDialogVisible" header="选择合同颜色" :footer="false" width="700px">
      <t-table
        :data="contractList"
        :columns="contractColumns"
        :loading="contractLoading"
        :row-key="'id'"
        size="small"
      >
        <template #colorOp="{ row }">
          <t-space>
            <t-link
              v-for="color in (row.colors || [])"
              :key="color.id"
              theme="primary"
              hover="color"
              @click="selectColor(row, color)"
            >
              {{ color.name }}
            </t-link>
            <t-tag v-if="!row.colors?.length" variant="light">无色位</t-tag>
          </t-space>
        </template>
      </t-table>
    </t-dialog>
  </t-card>
</template>
