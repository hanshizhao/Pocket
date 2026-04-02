<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import { getOfferList } from '@/api/offer';
import type { OfferInfo, OfferQuery } from '@/api/model/offerModel';
import { OFFER_STATUS } from '@/api/model/offerModel';
import { formatDate } from '@/utils/format';

const router = useRouter();

// ========== Tab ==========
// Each tab maps to a single backend status value for correct server-side pagination
const activeTab = ref<string>('all');

const tabList = [
  { label: '全部', value: 'all' },
  { label: '待化验室报价', value: '0' },
  { label: '待销售报价', value: '1' },
  { label: '待技术审核', value: '2' },
  { label: '待销售审核', value: '3' },
  { label: '待总经理审核', value: '4' },
  { label: '已完成', value: '5' },
];

// ========== Search ==========
const query = ref<OfferQuery>({
  pageNumber: 1,
  pageSize: 20,
  keyword: '',
  status: undefined,
});

// ========== Table ==========
const loading = ref(false);
const tableData = ref<OfferInfo[]>([]);
const pagination = ref({
  current: 1,
  pageSize: 20,
  total: 0,
});

const columns: PrimaryTableCol[] = [
  { colKey: 'orderNo', title: '订单编号', width: 160 },
  { colKey: 'customerName', title: '客户名称', width: 160 },
  { colKey: 'breadth', title: '幅宽', width: 100 },
  { colKey: 'lightSource', title: '光源', width: 100 },
  { colKey: 'status', title: '状态', width: 140, cell: 'status' },
  { colKey: 'createdTime', title: '创建时间', width: 180, cell: 'createdTime' },
  { colKey: 'op', title: '操作', width: 120, cell: 'op', fixed: 'right' },
];

// ========== Methods ==========
async function fetchData() {
  loading.value = true;
  try {
    const params: OfferQuery = {
      pageNumber: pagination.value.current,
      pageSize: pagination.value.pageSize,
      keyword: query.value.keyword || undefined,
      status: query.value.status,
    };
    const result = await getOfferList(params);
    tableData.value = result.items || [];
    pagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取报价列表失败');
  } finally {
    loading.value = false;
  }
}

function onSearch() {
  pagination.value.current = 1;
  fetchData();
}

function onReset() {
  query.value = { pageNumber: 1, pageSize: 20, keyword: '', status: undefined };
  activeTab.value = 'all';
  pagination.value.current = 1;
  fetchData();
}

function onPageChange({ current, pageSize }: any) {
  pagination.value.current = current;
  pagination.value.pageSize = pageSize;
  fetchData();
}

function onTabChange(tab: string | number) {
  const tabStr = String(tab);
  activeTab.value = tabStr;
  query.value.status = tabStr === 'all' ? undefined : Number(tabStr);
  pagination.value.current = 1;
  fetchData();
}

function getStatusTheme(status: number): 'success' | 'warning' | 'default' | 'primary' | 'danger' {
  if (status === 5) return 'success';
  if (status >= 2 && status <= 4) return 'warning';
  return 'default';
}

function goCreate() {
  router.push('/sales/offer/create');
}

function goDetail(row: OfferInfo) {
  router.push(`/sales/offer/detail/${row.id}`);
}

// ========== Lifecycle ==========
onMounted(() => {
  fetchData();
});
</script>

<template>
  <t-card :bordered="false">
    <t-tabs v-model="activeTab" :list="tabList" @change="onTabChange" />

    <!-- Search Bar -->
    <t-row :gutter="[16, 16]" style="margin-top: 16px">
      <t-col :span="4">
        <t-input v-model="query.keyword" placeholder="订单编号/客户名称" clearable @clear="onSearch" @enter="onSearch" />
      </t-col>
      <t-col :span="3">
        <t-button theme="primary" @click="onSearch">查询</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="onReset">重置</t-button>
      </t-col>
    </t-row>

    <!-- Action Bar -->
    <t-row style="margin: 16px 0">
      <t-button theme="primary" @click="goCreate">
        <template #icon><t-icon name="add" /></template>
        新建报价
      </t-button>
    </t-row>

    <!-- Data Table -->
    <t-table
      :data="tableData"
      :columns="columns"
      :row-key="'id'"
      :loading="loading"
      :pagination="pagination"
      @page-change="onPageChange"
    >
      <template #status="{ row }">
        <t-tag variant="light" :theme="getStatusTheme(row.status)">
          {{ row.statusText }}
        </t-tag>
      </template>
      <template #createdTime="{ row }">
        {{ formatDate(row.createdTime) }}
      </template>
      <template #op="{ row }">
        <t-link theme="primary" hover="color" @click="goDetail(row)">查看详情</t-link>
      </template>
    </t-table>
  </t-card>
</template>
