<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import Chart from '@/components/Chart.vue';
import { formatDate } from '@/utils/format';
import {
  getSalesSummary,
  getProductionSummary,
  getConsumptionSummary,
  getSalesDetail,
  getProductionDetail,
  getConsumptionDetail,
  getCostBreakdown,
} from '@/api/dashboard';
import type {
  SalesSummary,
  ProductionSummary,
  ConsumptionSummary,
  SalesDetailRow,
  ProductionDetailRow,
  ConsumptionDetailRow,
} from '@/api/model/dashboardModel';
import type { CostDetailInfo } from '@/api/model/consumptionModel';

// ==================== Date Range ====================
const dateRange = ref<string[]>([]);

function getDateParams() {
  return {
    start: dateRange.value?.[0] || undefined,
    end: dateRange.value?.[1] || undefined,
  };
}

// ==================== Tabs ====================
const activeTab = ref<string>('sales');
const tabList = [
  { label: '销售数据', value: 'sales' },
  { label: '生产数据', value: 'production' },
  { label: '染料消耗', value: 'consumption' },
];

function onTabChange(tab: string) {
  activeTab.value = tab;
  fetchCurrentTabData();
}

// ==================== Sales Tab ====================
const salesSummary = ref<SalesSummary | null>(null);
const salesLoading = ref(false);
const salesDetailData = ref<SalesDetailRow[]>([]);
const salesPagination = ref({ current: 1, pageSize: 20, total: 0 });

const salesColumns: PrimaryTableCol[] = [
  { colKey: 'orderNo', title: '订单号', width: 120 },
  { colKey: 'customerName', title: '客户', width: 120 },
  { colKey: 'orderType', title: '订单类型', width: 100 },
  { colKey: 'saler', title: '业务员', width: 80 },
  { colKey: 'colorCount', title: '颜色数', width: 80 },
  { colKey: 'totalAmount', title: '金额', width: 120 },
  { colKey: 'status', title: '状态', width: 80, cell: 'status' },
  { colKey: 'deliveryDate', title: '交期', width: 120 },
  { colKey: 'createdTime', title: '创建时间', width: 160, cell: 'createdTime' },
];

const salesLineOption = computed(() => {
  const trends = salesSummary.value?.monthlyTrends || [];
  return {
    tooltip: { trigger: 'axis' as const },
    legend: { data: ['订单量', '金额'] },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category' as const, data: trends.map((t) => t.month) },
    yAxis: [
      { type: 'value' as const, name: '订单量' },
      { type: 'value' as const, name: '金额' },
    ],
    series: [
      {
        name: '订单量',
        type: 'line',
        data: trends.map((t) => t.count),
        smooth: true,
      },
      {
        name: '金额',
        type: 'line',
        yAxisIndex: 1,
        data: trends.map((t) => t.amount),
        smooth: true,
      },
    ],
  };
});

const salesPieOption = computed(() => {
  const dist = salesSummary.value?.customerDistributions || [];
  return {
    tooltip: { trigger: 'item' as const },
    legend: { orient: 'vertical' as const, left: 'left' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        data: dist.map((d) => ({ name: d.customer, value: d.amount })),
        emphasis: { itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0, 0, 0, 0.5)' } },
      },
    ],
  };
});

const salesBarOption = computed(() => {
  const trends = salesSummary.value?.monthlyTrends || [];
  return {
    tooltip: { trigger: 'axis' as const },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category' as const, data: trends.map((t) => t.month) },
    yAxis: { type: 'value' as const, name: '金额' },
    series: [{ name: '接单金额', type: 'bar', data: trends.map((t) => t.amount) }],
  };
});

async function fetchSalesData() {
  salesLoading.value = true;
  try {
    const [summary, detail] = await Promise.all([
      getSalesSummary(getDateParams()),
      getSalesDetail({ ...getDateParams(), pageNumber: salesPagination.value.current, pageSize: salesPagination.value.pageSize }),
    ]);
    salesSummary.value = summary;
    salesDetailData.value = detail.items || [];
    salesPagination.value.total = detail.totalItemCount;
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '获取销售数据失败';
    MessagePlugin.error(msg);
  } finally {
    salesLoading.value = false;
  }
}

// ==================== Production Tab ====================
const productionSummary = ref<ProductionSummary | null>(null);
const productionLoading = ref(false);
const productionDetailData = ref<ProductionDetailRow[]>([]);
const productionPagination = ref({ current: 1, pageSize: 20, total: 0 });

const productionColumns: PrimaryTableCol[] = [
  { colKey: 'orderNo', title: '订单号', width: 120 },
  { colKey: 'customerName', title: '客户', width: 120 },
  { colKey: 'colorName', title: '颜色', width: 100 },
  { colKey: 'demandQty', title: '要货量', width: 100 },
  { colKey: 'cumulativeTotal', title: '累计入库', width: 100 },
  { colKey: 'cumulativeFirstGrade', title: '一等品', width: 100 },
  { colKey: 'completionStatus', title: '完结状态', width: 100 },
  { colKey: 'schedulingStatus', title: '排产状态', width: 100 },
];

const productionLineOption = computed(() => {
  const trends = productionSummary.value?.dailyInputTrends || [];
  return {
    tooltip: { trigger: 'axis' as const },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category' as const, data: trends.map((t) => t.date) },
    yAxis: { type: 'value' as const, name: '投坯量' },
    series: [{ name: '投坯量', type: 'line', data: trends.map((t) => t.qty), smooth: true }],
  };
});

const productionPieOption = computed(() => {
  const s = productionSummary.value;
  const scheduled = s?.scheduledCount || 0;
  const unscheduled = s?.unscheduledCount || 0;
  return {
    tooltip: { trigger: 'item' as const },
    legend: { top: 'bottom' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        data: [
          { name: '已排产', value: scheduled },
          { name: '未排产', value: unscheduled },
        ],
      },
    ],
  };
});

const productionBarOption = computed(() => {
  const rates = productionSummary.value?.dailyFirstGradeRates || [];
  return {
    tooltip: { trigger: 'axis' as const },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category' as const, data: rates.map((r) => r.date) },
    yAxis: { type: 'value' as const, name: '一等品率(%)', max: 100 },
    series: [{ name: '一等品率', type: 'bar', data: rates.map((r) => r.rate) }],
  };
});

async function fetchProductionData() {
  productionLoading.value = true;
  try {
    const [summary, detail] = await Promise.all([
      getProductionSummary(getDateParams()),
      getProductionDetail({ ...getDateParams(), pageNumber: productionPagination.value.current, pageSize: productionPagination.value.pageSize }),
    ]);
    productionSummary.value = summary;
    productionDetailData.value = detail.items || [];
    productionPagination.value.total = detail.totalItemCount;
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '获取生产数据失败';
    MessagePlugin.error(msg);
  } finally {
    productionLoading.value = false;
  }
}

// ==================== Consumption Tab ====================
const consumptionSummary = ref<ConsumptionSummary | null>(null);
const consumptionLoading = ref(false);
const consumptionDetailData = ref<ConsumptionDetailRow[]>([]);
const consumptionPagination = ref({ current: 1, pageSize: 20, total: 0 });

const consumptionColumns: PrimaryTableCol[] = [
  { colKey: 'orderNo', title: '订单号', width: 120 },
  { colKey: 'colorName', title: '颜色', width: 100 },
  { colKey: 'materialName', title: '物料', width: 140 },
  { colKey: 'consumedQty', title: '消耗量', width: 100 },
  { colKey: 'materialPrice', title: '单价', width: 100 },
  { colKey: 'subtotal', title: '小计', width: 100 },
  { colKey: 'operatorName', title: '操作员', width: 80 },
  { colKey: 'createdTime', title: '创建时间', width: 160, cell: 'createdTime' },
];

const consumptionBarOption = computed(() => {
  const top = consumptionSummary.value?.topMaterials || [];
  return {
    tooltip: { trigger: 'axis' as const },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'value' as const },
    yAxis: { type: 'category' as const, data: top.map((m) => m.materialName).reverse() },
    series: [{ name: '用量', type: 'bar', data: top.map((m) => m.totalQty).reverse() }],
  };
});

const consumptionLineOption = computed(() => {
  const trends = consumptionSummary.value?.dailyTrends || [];
  return {
    tooltip: { trigger: 'axis' as const },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category' as const, data: trends.map((t) => t.date) },
    yAxis: { type: 'value' as const, name: '消耗量' },
    series: [{ name: '每日消耗', type: 'line', data: trends.map((t) => t.qty), smooth: true }],
  };
});

async function fetchConsumptionData() {
  consumptionLoading.value = true;
  try {
    const [summary, detail] = await Promise.all([
      getConsumptionSummary(getDateParams()),
      getConsumptionDetail({ ...getDateParams(), pageNumber: consumptionPagination.value.current, pageSize: consumptionPagination.value.pageSize }),
    ]);
    consumptionSummary.value = summary;
    consumptionDetailData.value = detail.items || [];
    consumptionPagination.value.total = detail.totalItemCount;
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '获取消耗数据失败';
    MessagePlugin.error(msg);
  } finally {
    consumptionLoading.value = false;
  }
}

// ==================== Cost Breakdown (row click) ====================
const costBreakdownVisible = ref(false);
const costBreakdownLoading = ref(false);
const costBreakdownData = ref<CostDetailInfo | null>(null);
const costBreakdownColumns: PrimaryTableCol[] = [
  { colKey: 'materialName', title: '物料', width: 140 },
  { colKey: 'consumedQty', title: '消耗量', width: 100 },
  { colKey: 'unitPrice', title: '单价', width: 100 },
  { colKey: 'subtotal', title: '小计', width: 100 },
  { colKey: 'ratio', title: '占比', width: 100, cell: 'ratio' },
];

const costPieOption = computed(() => {
  const items = costBreakdownData.value?.items || [];
  return {
    tooltip: { trigger: 'item' as const },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        data: items.map((i) => ({ name: i.materialName, value: i.subtotal })),
      },
    ],
  };
});

interface RowClickContext {
  row: ConsumptionDetailRow;
  index: number;
}

async function onConsumptionRowClick(context: RowClickContext) {
  const { row } = context;
  costBreakdownVisible.value = true;
  costBreakdownLoading.value = true;
  try {
    costBreakdownData.value = await getCostBreakdown(row.colorId);
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '获取成本构成失败';
    MessagePlugin.error(msg);
  } finally {
    costBreakdownLoading.value = false;
  }
}

// ==================== Fetch Control ====================
function fetchCurrentTabData() {
  if (activeTab.value === 'sales') fetchSalesData();
  else if (activeTab.value === 'production') fetchProductionData();
  else if (activeTab.value === 'consumption') fetchConsumptionData();
}

function onDateChange() {
  fetchCurrentTabData();
}

interface PageChangeContext {
  current: number;
  pageSize: number;
}

function onSalesPageChange({ current, pageSize }: PageChangeContext) {
  salesPagination.value.current = current;
  salesPagination.value.pageSize = pageSize;
  fetchSalesData();
}

function onProductionPageChange({ current, pageSize }: PageChangeContext) {
  productionPagination.value.current = current;
  productionPagination.value.pageSize = pageSize;
  fetchProductionData();
}

function onConsumptionPageChange({ current, pageSize }: PageChangeContext) {
  consumptionPagination.value.current = current;
  consumptionPagination.value.pageSize = pageSize;
  fetchConsumptionData();
}

// ==================== Init ====================
onMounted(() => {
  fetchSalesData();
});
</script>

<template>
  <t-card :bordered="false">
    <!-- Header: Date Range + Tabs -->
    <t-row justify="space-between" align="center" style="margin-bottom: 16px">
      <t-col>
        <t-date-range-picker
          v-model="dateRange"
          clearable
          mode="date"
          style="width: 300px"
          @change="onDateChange"
        />
      </t-col>
    </t-row>

    <t-tabs v-model="activeTab" :list="tabList" @change="onTabChange" />

    <!-- ==================== Sales Tab ==================== -->
    <template v-if="activeTab === 'sales'">
      <!-- Summary Stats -->
      <t-row :gutter="[16, 16]" style="margin: 16px 0">
        <t-col :span="3">
          <t-statistic title="合同总数" :value="salesSummary?.totalContracts ?? 0" />
        </t-col>
        <t-col :span="3">
          <t-statistic title="总金额" :value="salesSummary?.totalOrderAmount ?? 0" :decimal-places="2" suffix="元" />
        </t-col>
      </t-row>

      <!-- Charts -->
      <t-row :gutter="[16, 16]" style="margin-bottom: 16px">
        <t-col :span="8">
          <t-card title="月度订单趋势" :bordered="true" :loading="salesLoading">
            <Chart :option="salesLineOption" height="280px" />
          </t-card>
        </t-col>
        <t-col :span="4">
          <t-card title="客户分布" :bordered="true" :loading="salesLoading">
            <Chart :option="salesPieOption" height="280px" />
          </t-card>
        </t-col>
      </t-row>

      <t-row :gutter="[16, 16]" style="margin-bottom: 16px">
        <t-col :span="12">
          <t-card title="接单金额" :bordered="true" :loading="salesLoading">
            <Chart :option="salesBarOption" height="240px" />
          </t-card>
        </t-col>
      </t-row>

      <!-- Detail Table -->
      <t-table
        :data="salesDetailData"
        :columns="salesColumns"
        :row-key="'contractId'"
        :loading="salesLoading"
        :pagination="salesPagination"
        table-layout="auto"
        @page-change="onSalesPageChange"
      >
        <template #status="{ row }">
          <t-tag v-if="row.status === 3" theme="success" variant="light">已审核</t-tag>
          <t-tag v-else-if="row.status === 2" theme="warning" variant="light">待审核</t-tag>
          <t-tag v-else theme="default" variant="light">{{ row.status }}</t-tag>
        </template>
        <template #createdTime="{ row }">
          {{ formatDate(row.createdTime) }}
        </template>
      </t-table>
    </template>

    <!-- ==================== Production Tab ==================== -->
    <template v-if="activeTab === 'production'">
      <t-row :gutter="[16, 16]" style="margin: 16px 0">
        <t-col :span="3">
          <t-statistic title="已排产" :value="productionSummary?.scheduledCount ?? 0" />
        </t-col>
        <t-col :span="3">
          <t-statistic title="未排产" :value="productionSummary?.unscheduledCount ?? 0" />
        </t-col>
      </t-row>

      <t-row :gutter="[16, 16]" style="margin-bottom: 16px">
        <t-col :span="8">
          <t-card title="投坯量趋势" :bordered="true" :loading="productionLoading">
            <Chart :option="productionLineOption" height="280px" />
          </t-card>
        </t-col>
        <t-col :span="4">
          <t-card title="排产完成率" :bordered="true" :loading="productionLoading">
            <Chart :option="productionPieOption" height="280px" />
          </t-card>
        </t-col>
      </t-row>

      <t-row :gutter="[16, 16]" style="margin-bottom: 16px">
        <t-col :span="12">
          <t-card title="一等品率" :bordered="true" :loading="productionLoading">
            <Chart :option="productionBarOption" height="240px" />
          </t-card>
        </t-col>
      </t-row>

      <t-table
        :data="productionDetailData"
        :columns="productionColumns"
        :row-key="'colorId'"
        :loading="productionLoading"
        :pagination="productionPagination"
        table-layout="auto"
        @page-change="onProductionPageChange"
      />
    </template>

    <!-- ==================== Consumption Tab ==================== -->
    <template v-if="activeTab === 'consumption'">
      <t-row :gutter="[16, 16]" style="margin-bottom: 16px; margin-top: 16px">
        <t-col :span="8">
          <t-card title="TOP10 染料用量" :bordered="true" :loading="consumptionLoading">
            <Chart :option="consumptionBarOption" height="300px" />
          </t-card>
        </t-col>
        <t-col :span="4">
          <t-card title="每日消耗趋势" :bordered="true" :loading="consumptionLoading">
            <Chart :option="consumptionLineOption" height="300px" />
          </t-card>
        </t-col>
      </t-row>

      <t-table
        :data="consumptionDetailData"
        :columns="consumptionColumns"
        :row-key="'id'"
        :loading="consumptionLoading"
        :pagination="consumptionPagination"
        table-layout="auto"
        @page-change="onConsumptionPageChange"
        @row-click="onConsumptionRowClick"
      >
        <template #createdTime="{ row }">
          {{ formatDate(row.createdTime) }}
        </template>
      </t-table>

      <!-- Cost Breakdown Dialog -->
      <t-dialog
        v-model:visible="costBreakdownVisible"
        header="成本构成"
        :footer="false"
        width="600px"
      >
        <t-loading :loading="costBreakdownLoading">
          <template v-if="costBreakdownData">
            <t-row style="margin-bottom: 16px">
              <t-col :span="6">
                <t-statistic title="总成本" :value="costBreakdownData.totalCost" :decimal-places="2" suffix="元" />
              </t-col>
            </t-row>
            <t-row :gutter="[16, 16]">
              <t-col :span="6">
                <Chart :option="costPieOption" height="250px" />
              </t-col>
              <t-col :span="6">
                <t-table
                  :data="costBreakdownData.items"
                  :columns="costBreakdownColumns"
                  :row-key="'materialName'"
                  size="small"
                  table-layout="auto"
                >
                  <template #ratio="{ row }">
                    {{ costBreakdownData!.totalCost > 0 ? ((row.subtotal / costBreakdownData!.totalCost) * 100).toFixed(1) + '%' : '-' }}
                  </template>
                </t-table>
              </t-col>
            </t-row>
          </template>
        </t-loading>
      </t-dialog>
    </template>
  </t-card>
</template>
