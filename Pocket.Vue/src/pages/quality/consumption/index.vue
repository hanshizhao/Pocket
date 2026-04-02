<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import {
  getConsumptionList,
  updateConsumption,
  deleteConsumption as deleteConsumptionApi,
  getCostDetail,
  recalculateCost,
} from '@/api/consumption';
import type { ConsumptionInfo, ConsumptionUpdateForm, CostDetailInfo } from '@/api/model/consumptionModel';
import type { ContractInfo, ContractColorInfo } from '@/api/model/contractModel';
import { formatDate } from '@/utils/format';
import ConsumptionForm from './ConsumptionForm.vue';
import { useColorSelector } from '../composables/useColorSelector';

// ========== Contract-Color Selection ==========
const {
  colorDialogVisible,
  contractList,
  contractLoading,
  contractColumns,
  selectedColor,
  openColorDialog,
  selectColor,
  clearColor,
} = useColorSelector();

function onColorSelected(contract: ContractInfo, color: ContractColorInfo) {
  selectColor(contract, color);
  fetchConsumption();
  fetchCostDetail();
}

function onClearColor() {
  clearColor();
  fetchConsumption();
}

// ========== Table ==========
const loading = ref(false);
const tableData = ref<ConsumptionInfo[]>([]);
const pagination = ref({
  current: 1,
  pageSize: 20,
  total: 0,
});

const columns: PrimaryTableCol[] = [
  { colKey: 'materialName', title: '物料名称', width: 140 },
  { colKey: 'consumedQty', title: '消耗量', width: 100 },
  { colKey: 'materialPrice', title: '单价', width: 100 },
  { colKey: 'operatorName', title: '操作员', width: 90 },
  { colKey: 'createdTime', title: '创建时间', width: 160, cell: 'createdTime' },
  { colKey: 'op', title: '操作', width: 120, cell: 'op', fixed: 'right' },
];

// ========== Cost Detail ==========
const costDetail = ref<CostDetailInfo | null>(null);
const costLoading = ref(false);

async function fetchCostDetail() {
  if (!selectedColor.value) {
    costDetail.value = null;
    return;
  }
  costLoading.value = true;
  try {
    costDetail.value = await getCostDetail(selectedColor.value.colorId);
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取成本明细失败');
  } finally {
    costLoading.value = false;
  }
}

const costColumns: PrimaryTableCol[] = [
  { colKey: 'materialName', title: '物料', width: 140 },
  { colKey: 'consumedQty', title: '消耗量', width: 100 },
  { colKey: 'unitPrice', title: '单价', width: 100 },
  { colKey: 'subtotal', title: '小计', width: 100 },
  { colKey: 'ratio', title: '占比', width: 100, cell: 'ratio' },
];

// ========== Form Dialog ==========
const formVisible = ref(false);

function handleCreate() {
  if (!selectedColor.value) {
    MessagePlugin.warning('请先选择合同色位');
    return;
  }
  formVisible.value = true;
}

async function onFormSubmit() {
  formVisible.value = false;
  await Promise.all([fetchConsumption(), fetchCostDetail()]);
}

// ========== Delete ==========
const deleteVisible = ref(false);
const deleteTarget = ref<ConsumptionInfo | null>(null);

function handleDelete(row: ConsumptionInfo) {
  deleteTarget.value = row;
  deleteVisible.value = true;
}

async function onDeleteConfirm() {
  if (!deleteTarget.value) return;
  try {
    await deleteConsumptionApi(deleteTarget.value.id);
    MessagePlugin.success('删除成功');
    deleteVisible.value = false;
    await Promise.all([fetchConsumption(), fetchCostDetail()]);
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

async function onRecalculate() {
  if (!selectedColor.value) return;
  try {
    await recalculateCost(selectedColor.value.colorId);
    MessagePlugin.success('重新核算成功');
    await fetchCostDetail();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '重新核算失败');
  }
}

// ========== Edit ==========
const editVisible = ref(false);
const editTarget = ref<ConsumptionInfo | null>(null);
const editForm = ref({ consumedQty: 0, materialPrice: 0 });

function handleEdit(row: ConsumptionInfo) {
  editTarget.value = row;
  editForm.value = {
    consumedQty: row.consumedQty,
    materialPrice: row.materialPrice,
  };
  editVisible.value = true;
}

async function onEditSubmit() {
  if (!editTarget.value) return;
  if (editForm.value.consumedQty <= 0) {
    MessagePlugin.warning('消耗量必须大于0');
    return;
  }
  try {
    const data: ConsumptionUpdateForm = {
      materialId: editTarget.value.materialId,
      consumedQty: editForm.value.consumedQty,
      materialPrice: editForm.value.materialPrice,
    };
    await updateConsumption(editTarget.value.id, data);
    MessagePlugin.success('修改成功');
    editVisible.value = false;
    await Promise.all([fetchConsumption(), fetchCostDetail()]);
  } catch (e: any) {
    MessagePlugin.error(e?.message || '修改失败');
  }
}

// ========== Methods ==========
async function fetchConsumption() {
  if (!selectedColor.value) {
    tableData.value = [];
    return;
  }
  loading.value = true;
  try {
    const result = await getConsumptionList({
      colorId: selectedColor.value.colorId,
      pageNumber: pagination.value.current,
      pageSize: pagination.value.pageSize,
    });
    tableData.value = result.items || [];
    pagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取消耗列表失败');
  } finally {
    loading.value = false;
  }
}

function onPageChange({ current, pageSize }: any) {
  pagination.value.current = current;
  pagination.value.pageSize = pageSize;
  fetchConsumption();
}

// ========== Lifecycle ==========
onMounted(() => {
  // No data until color is selected
});
</script>

<template>
  <t-card :bordered="false">
    <!-- Contract-Color Selection -->
    <t-row :gutter="[16, 16]" align="center" style="margin-bottom: 16px">
      <t-col>
        <div v-if="selectedColor" style="display: flex; align-items: center; gap: 12px">
          <t-tag variant="light" theme="primary" size="large">{{ selectedColor.colorName }}</t-tag>
          <span style="color: var(--td-text-color-secondary)">
            {{ selectedColor.orderNo }} / {{ selectedColor.customer }}
          </span>
          <t-link theme="danger" hover="color" @click="onClearColor">清除</t-link>
        </div>
        <t-button v-else theme="primary" variant="outline" @click="openColorDialog">选择合同色位</t-button>
      </t-col>
    </t-row>

    <!-- Action Bar -->
    <t-row style="margin-bottom: 16px">
      <t-button theme="primary" :disabled="!selectedColor" @click="handleCreate">
        <template #icon><t-icon name="add" /></template>
        添加消耗
      </t-button>
      <t-button theme="default" style="margin-left: 8px" :disabled="!selectedColor" @click="onRecalculate">
        重新核算
      </t-button>
    </t-row>

    <!-- Consumption Table -->
    <t-table
      :data="tableData"
      :columns="columns"
      :row-key="'id'"
      :loading="loading"
      :pagination="pagination"
      table-layout="auto"
      @page-change="onPageChange"
    >
      <template #createdTime="{ row }">
        {{ formatDate(row.createdTime) }}
      </template>
      <template #op="{ row }">
        <t-link theme="primary" hover="color" style="margin-right: 8px" @click="handleEdit(row)">编辑</t-link>
        <t-link theme="danger" hover="color" @click="handleDelete(row)">删除</t-link>
      </template>
    </t-table>

    <!-- Cost Summary -->
    <t-card title="成本汇总" :bordered="true" style="margin-top: 24px" v-if="costDetail">
      <t-row :gutter="[16, 16]" style="margin-bottom: 16px">
        <t-col :span="6">
          <t-statistic title="总成本" :value="costDetail.totalCost" :decimal-places="2" suffix="元" />
        </t-col>
      </t-row>
      <t-table
        :data="costDetail.items"
        :columns="costColumns"
        :row-key="'materialName'"
        size="small"
        table-layout="auto"
      >
        <template #ratio="{ row }">
          {{ costDetail!.totalCost > 0 ? ((row.subtotal / costDetail!.totalCost) * 100).toFixed(1) + '%' : '-' }}
        </template>
      </t-table>
    </t-card>

    <!-- Consumption Form Dialog -->
    <ConsumptionForm
      v-model:visible="formVisible"
      :selected-color="selectedColor"
      @submit="onFormSubmit"
    />

    <!-- Contract-Color Selection Dialog -->
    <t-dialog v-model:visible="colorDialogVisible" header="选择合同色位" :footer="false" width="700px">
      <t-table :data="contractList" :columns="contractColumns" :loading="contractLoading" :row-key="'id'" size="small">
        <template #op="{ row }">
          <t-space>
            <t-link v-for="color in (row.colors || [])" :key="color.id" theme="primary" hover="color" @click="onColorSelected(row, color)">
              {{ color.name }}
            </t-link>
            <t-tag v-if="!row.colors?.length" variant="light">无色位</t-tag>
          </t-space>
        </template>
      </t-table>
    </t-dialog>

    <!-- Edit Dialog -->
    <t-dialog
      v-model:visible="editVisible"
      header="编辑消耗记录"
      theme="default"
      @confirm="onEditSubmit"
    >
      <t-form label-width="80px">
        <t-form-item label="物料">
          <t-tag variant="light">{{ editTarget?.materialName }}</t-tag>
        </t-form-item>
        <t-form-item label="消耗量">
          <t-input-number v-model="editForm.consumedQty" :decimal-places="2" :min="0.01" theme="normal" style="width: 200px" />
        </t-form-item>
        <t-form-item label="单价">
          <t-input-number v-model="editForm.materialPrice" :decimal-places="2" :min="0" theme="normal" style="width: 200px" />
        </t-form-item>
      </t-form>
    </t-dialog>

    <!-- Delete Confirm Dialog -->
    <t-dialog
      v-model:visible="deleteVisible"
      header="确认删除"
      theme="warning"
      body="确认删除该消耗记录吗？删除后将自动重算成本。"
      @confirm="onDeleteConfirm"
    />
  </t-card>
</template>
