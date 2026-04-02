<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import {
  getWarehouseList,
  createWarehouseEntry,
  updateWarehouseEntry,
  deleteWarehouseEntry as deleteWarehouseApi,
} from '@/api/warehouse';
import type { WarehouseEntryInfo, WarehouseEntryForm, WarehouseEntryQuery } from '@/api/model/warehouseModel';
import type { ContractInfo, ContractColorInfo } from '@/api/model/contractModel';
import { formatDate } from '@/utils/format';
import EntryForm from './EntryForm.vue';
import { useColorSelector } from '../composables/useColorSelector';

// ========== Contract-Color Selection ==========
interface WarehouseSelectedColor {
  contractId: number;
  colorId: number;
  colorName: string;
  orderNo: string;
  customer: string;
  demandQty: string;
}

const {
  colorDialogVisible,
  contractList,
  contractLoading,
  contractColumns,
  selectedColor,
  openColorDialog,
  selectColor,
  clearColor,
} = useColorSelector<WarehouseSelectedColor>();

function onColorSelected(contract: ContractInfo, color: ContractColorInfo) {
  selectColor(contract, color, { demandQty: color.demandQty });
  fetchData();
}

function onClearColor() {
  clearColor();
  query.value.contractId = undefined;
  fetchData();
}

// ========== Search ==========
const dateRange = ref<string[]>([]);
const query = ref<WarehouseEntryQuery>({
  pageNumber: 1,
  pageSize: 20,
});

// ========== Table ==========
const loading = ref(false);
const tableData = ref<WarehouseEntryInfo[]>([]);
const pagination = ref({
  current: 1,
  pageSize: 20,
  total: 0,
});

const columns: PrimaryTableCol[] = [
  { colKey: 'orderNo', title: '订单号', width: 120 },
  { colKey: 'colorName', title: '色位', width: 100 },
  { colKey: 'rollFirstGrade', title: '一等品量', width: 100 },
  { colKey: 'rollCount', title: '卷数', width: 80 },
  { colKey: 'gradedProduct', title: '定等品', width: 90 },
  { colKey: 'separateFabric', title: '分离布', width: 90 },
  { colKey: 'rework', title: '返工', width: 80 },
  { colKey: 'internalTransfer', title: '内部转移', width: 100 },
  { colKey: 'millDowngrade', title: '厂降级', width: 90 },
  { colKey: 'edgeFabric', title: '边布', width: 80 },
  { colKey: 'pendingRedye', title: '待回染', width: 90 },
  { colKey: 'redyeReason', title: '回染原因', width: 120, ellipsis: true },
  { colKey: 'gradeReason', title: '定等原因', width: 120, ellipsis: true },
  { colKey: 'operatorName', title: '操作员', width: 90 },
  { colKey: 'entryDate', title: '入库日期', width: 160, cell: 'entryDate' },
  { colKey: 'op', title: '操作', width: 120, cell: 'op', fixed: 'right' },
];

// ========== Entry Form Dialog ==========
const formVisible = ref(false);
const isEdit = ref(false);
const editId = ref<number | null>(null);
const editData = ref<WarehouseEntryInfo | null>(null);

function handleCreate() {
  if (!selectedColor.value) {
    MessagePlugin.warning('请先选择合同色位');
    return;
  }
  isEdit.value = false;
  editId.value = null;
  editData.value = null;
  formVisible.value = true;
}

function handleEdit(row: WarehouseEntryInfo) {
  isEdit.value = true;
  editId.value = row.id;
  editData.value = row;
  selectedColor.value = {
    contractId: row.contractId,
    colorId: row.colorId,
    colorName: row.colorName,
    orderNo: row.orderNo,
    customer: '',
    demandQty: '',
  };
  formVisible.value = true;
}

async function onFormSubmit(formData: WarehouseEntryForm) {
  try {
    if (isEdit.value && editId.value) {
      await updateWarehouseEntry(editId.value, formData);
      MessagePlugin.success('编辑成功');
    } else {
      await createWarehouseEntry(formData);
      MessagePlugin.success('入库成功');
    }
    formVisible.value = false;
    fetchData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '操作失败');
  }
}

// ========== Delete ==========
const deleteVisible = ref(false);
const deleteTarget = ref<WarehouseEntryInfo | null>(null);

function handleDelete(row: WarehouseEntryInfo) {
  deleteTarget.value = row;
  deleteVisible.value = true;
}

async function onDeleteConfirm() {
  if (!deleteTarget.value) return;
  try {
    await deleteWarehouseApi(deleteTarget.value.id);
    MessagePlugin.success('删除成功');
    deleteVisible.value = false;
    fetchData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

// ========== Methods ==========
async function fetchData() {
  loading.value = true;
  try {
    const params: WarehouseEntryQuery = {
      pageNumber: pagination.value.current,
      pageSize: pagination.value.pageSize,
    };
    if (selectedColor.value) {
      params.contractId = selectedColor.value.contractId;
    }
    if (dateRange.value?.length === 2) {
      params.startDate = dateRange.value[0];
      params.endDate = dateRange.value[1];
    }
    const result = await getWarehouseList(params);
    tableData.value = result.items || [];
    pagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取入库列表失败');
  } finally {
    loading.value = false;
  }
}

function onSearch() {
  pagination.value.current = 1;
  fetchData();
}

function onReset() {
  dateRange.value = [];
  clearColor();
  query.value = { pageNumber: 1, pageSize: 20 };
  pagination.value.current = 1;
  fetchData();
}

function onPageChange({ current, pageSize }: any) {
  pagination.value.current = current;
  pagination.value.pageSize = pageSize;
  fetchData();
}

// ========== Lifecycle ==========
onMounted(() => {
  fetchData();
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

    <!-- Search Bar -->
    <t-row :gutter="[16, 16]">
      <t-col :span="5">
        <t-date-range-picker
          v-model="dateRange"
          clearable
          mode="date"
          @change="onSearch"
        />
      </t-col>
      <t-col :span="3">
        <t-button theme="primary" @click="onSearch">查询</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="onReset">重置</t-button>
      </t-col>
    </t-row>

    <!-- Action Bar -->
    <t-row style="margin: 16px 0">
      <t-button theme="primary" @click="handleCreate">
        <template #icon><t-icon name="add" /></template>
        质检入库
      </t-button>
    </t-row>

    <!-- Data Table -->
    <t-table
      :data="tableData"
      :columns="columns"
      :row-key="'id'"
      :loading="loading"
      :pagination="pagination"
      table-layout="auto"
      @page-change="onPageChange"
    >
      <template #entryDate="{ row }">
        {{ formatDate(row.entryDate) }}
      </template>
      <template #op="{ row }">
        <t-link theme="primary" hover="color" style="margin-right: 8px" @click="handleEdit(row)">编辑</t-link>
        <t-link theme="danger" hover="color" @click="handleDelete(row)">删除</t-link>
      </template>
    </t-table>

    <!-- Entry Form Dialog -->
    <EntryForm
      v-model:visible="formVisible"
      :is-edit="isEdit"
      :edit-id="editId"
      :edit-data="editData"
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

    <!-- Delete Confirm Dialog -->
    <t-dialog
      v-model:visible="deleteVisible"
      header="确认删除"
      theme="warning"
      :body="`确认删除该入库记录吗？删除后将自动重算累计数据。`"
      @confirm="onDeleteConfirm"
    />
  </t-card>
</template>
