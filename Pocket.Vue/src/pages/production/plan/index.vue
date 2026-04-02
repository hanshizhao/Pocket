<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import { getUnscheduledColors, createProductionPlan, getProductionPlanList, deleteProductionPlan } from '@/api/productionPlan';
import type { UnscheduledColorInfo, ProductionPlanInfo, ProductionPlanItemInput } from '@/api/model/productionPlanModel';
import { formatDate } from '@/utils/format';

// ========== Unscheduled Colors (Left Panel) ==========
const unscheduledLoading = ref(false);
const unscheduledColors = ref<UnscheduledColorInfo[]>([]);
const selectedUnscheduled = ref<Set<number>>(new Set());

const unscheduledColumns: PrimaryTableCol[] = [
  { colKey: 'customerName', title: '客户', width: 120 },
  { colKey: 'orderNo', title: '订单号', width: 140 },
  { colKey: 'colorName', title: '色名', width: 100 },
  { colKey: 'demandQty', title: '要货数量', width: 100 },
  { colKey: 'op', title: '操作', width: 80, cell: 'addOp', fixed: 'right' },
];

async function fetchUnscheduledColors() {
  unscheduledLoading.value = true;
  try {
    const result = await getUnscheduledColors();
    unscheduledColors.value = result || [];
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取未排产颜色失败');
  } finally {
    unscheduledLoading.value = false;
  }
}

function addToSelected(color: UnscheduledColorInfo) {
  if (selectedUnscheduled.value.has(color.colorId)) return;
  selectedUnscheduled.value.add(color.colorId);
  selectedItems.value = [
    ...selectedItems.value,
    {
      contractId: color.contractId,
      colorId: color.colorId,
      customerName: color.customerName,
      orderNo: color.orderNo,
      colorName: color.colorName,
      demandQty: color.demandQty,
      inputQty: Number(color.demandQty) || 0,
      remark: '',
    },
  ];
}

// ========== Selected Items (Right Panel) ==========
interface SelectedItem {
  contractId: number;
  colorId: number;
  customerName: string;
  orderNo: string;
  colorName: string;
  demandQty: string | null;
  inputQty: number;
  remark: string;
}

const selectedItems = ref<SelectedItem[]>([]);

const selectedColumns: PrimaryTableCol[] = [
  { colKey: 'customerName', title: '客户', width: 100 },
  { colKey: 'orderNo', title: '订单号', width: 120 },
  { colKey: 'colorName', title: '色名', width: 80 },
  { colKey: 'inputQty', title: '投坯数量', width: 140, cell: 'inputQtyCell' },
  { colKey: 'remark', title: '备注', width: 140, cell: 'remarkCell' },
  { colKey: 'op', title: '操作', width: 80, cell: 'removeOp' },
];

function removeItem(index: number) {
  const item = selectedItems.value[index];
  selectedUnscheduled.value.delete(item.colorId);
  selectedUnscheduled.value = new Set(selectedUnscheduled.value);
  selectedItems.value.splice(index, 1);
}

// ========== Date & Submit ==========
const now = new Date();
const planDate = ref<string>(
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
);
const submitting = ref(false);

async function onSubmit() {
  if (!planDate.value) {
    MessagePlugin.warning('请选择排产日期');
    return;
  }
  if (!selectedItems.value.length) {
    MessagePlugin.warning('请至少选择一个颜色');
    return;
  }

  submitting.value = true;
  try {
    const items: ProductionPlanItemInput[] = selectedItems.value.map((item) => ({
      colorId: item.colorId,
      inputQty: item.inputQty,
      remark: item.remark,
    }));
    await createProductionPlan({ planDate: planDate.value, items });
    MessagePlugin.success('排产成功');
    selectedItems.value = [];
    selectedUnscheduled.value = new Set();
    fetchUnscheduledColors();
    fetchPlans();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '排产失败');
  } finally {
    submitting.value = false;
  }
}

// ========== Plan List (Bottom) ==========
const planLoading = ref(false);
const planData = ref<ProductionPlanInfo[]>([]);
const planPagination = ref({ current: 1, pageSize: 20, total: 0 });

const planColumns: PrimaryTableCol[] = [
  { colKey: 'planDate', title: '排产日期', width: 120 },
  { colKey: 'orderNo', title: '订单号', width: 140 },
  { colKey: 'customerName', title: '客户', width: 120 },
  { colKey: 'colorName', title: '色名', width: 100 },
  { colKey: 'inputQty', title: '投坯数量', width: 100 },
  { colKey: 'remark', title: '备注', width: 120 },
  { colKey: 'op', title: '操作', width: 80, cell: 'planOp', fixed: 'right' },
];

async function fetchPlans() {
  planLoading.value = true;
  try {
    const result = await getProductionPlanList({
      pageNumber: planPagination.value.current,
      pageSize: planPagination.value.pageSize,
    });
    planData.value = result.items || [];
    planPagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取计划列表失败');
  } finally {
    planLoading.value = false;
  }
}

function onPlanPageChange({ current, pageSize }: any) {
  planPagination.value.current = current;
  planPagination.value.pageSize = pageSize;
  fetchPlans();
}

async function onCancelPlan(row: ProductionPlanInfo) {
  const confirmDialog = DialogPlugin.confirm({
    header: '取消计划',
    body: `确定要取消 ${row.orderNo} - ${row.colorName} 的排产计划吗？`,
    confirmBtn: { content: '确认取消', theme: 'danger' },
    cancelBtn: { content: '返回' },
    onConfirm: async () => {
      try {
        await deleteProductionPlan(row.id);
        MessagePlugin.success('已取消');
        fetchPlans();
        fetchUnscheduledColors();
      } catch (e: any) {
        MessagePlugin.error(e?.message || '取消失败');
      }
      confirmDialog.destroy();
    },
  });
}

// ========== Lifecycle ==========
onMounted(() => {
  fetchUnscheduledColors();
  fetchPlans();
});
</script>

<template>
  <t-card :bordered="false">
    <t-row :gutter="[16, 16]">
      <!-- Left: Unscheduled Colors -->
      <t-col :span="6">
        <t-card :bordered="true" title="未排产颜色" :loading="unscheduledLoading">
          <t-table
            :data="unscheduledColors"
            :columns="unscheduledColumns"
            :row-key="'colorId'"
            size="small"
            :max-height="400"
          >
            <template #addOp="{ row }">
              <t-link
                theme="primary"
                hover="color"
                :style="{ pointerEvents: selectedUnscheduled.has(row.colorId) ? 'none' : 'auto', opacity: selectedUnscheduled.has(row.colorId) ? 0.4 : 1 }"
                @click="addToSelected(row)"
              >
                {{ selectedUnscheduled.has(row.colorId) ? '已选' : '添加' }}
              </t-link>
            </template>
            <template #empty>
              <t-tag variant="light">暂无未排产颜色</t-tag>
            </template>
          </t-table>
        </t-card>
      </t-col>

      <!-- Right: Selected Plans -->
      <t-col :span="6">
        <t-card :bordered="true" title="已选计划">
          <t-row :gutter="[16, 16]" style="margin-bottom: 12px">
            <t-col :span="8">
              <t-date-picker v-model="planDate" clearable mode="date" style="width: 100%" />
            </t-col>
            <t-col :span="4">
              <t-button theme="primary" :loading="submitting" :disabled="!selectedItems.length" @click="onSubmit">
                批量排产 ({{ selectedItems.length }})
              </t-button>
            </t-col>
          </t-row>
          <t-table
            :data="selectedItems"
            :columns="selectedColumns"
            row-key="colorId"
            size="small"
            :max-height="320"
          >
            <template #inputQtyCell="{ row, rowIndex }">
              <t-input-number
                v-model="selectedItems[rowIndex].inputQty"
                :decimal-places="2"
                :min="0"
                style="width: 100%"
                size="small"
              />
            </template>
            <template #remarkCell="{ row, rowIndex }">
              <t-input
                v-model="selectedItems[rowIndex].remark"
                placeholder="备注"
                size="small"
              />
            </template>
            <template #removeOp="{ rowIndex }">
              <t-link theme="danger" hover="color" @click="removeItem(rowIndex)">移除</t-link>
            </template>
            <template #empty>
              <t-tag variant="light">双击左侧颜色添加</t-tag>
            </template>
          </t-table>
        </t-card>
      </t-col>
    </t-row>

    <!-- Plan List -->
    <t-card :bordered="true" title="排产记录" style="margin-top: 16px">
      <t-table
        :data="planData"
        :columns="planColumns"
        :row-key="'id'"
        :loading="planLoading"
        :pagination="planPagination"
        @page-change="onPlanPageChange"
      >
        <template #planOp="{ row }">
          <t-link theme="danger" hover="color" @click="onCancelPlan(row)">取消</t-link>
        </template>
      </t-table>
    </t-card>
  </t-card>
</template>
