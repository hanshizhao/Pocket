<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import { getWeighingRecordList } from '@/api/weighing';
import type { WeighingRecordInfo, WeighingRecordQuery } from '@/api/model/weighingModel';
import { formatDate } from '@/utils/format';

const router = useRouter();

// ========== Tab ==========
const activeTab = ref<string>('all');

const tabList = [
  { label: '全部', value: 'all' },
  { label: '已发送', value: '0' },
  { label: '已接收', value: '1' },
  { label: '已完成', value: '2' },
];

// ========== Search ==========
const query = ref<WeighingRecordQuery>({
  pageNumber: 1,
  pageSize: 20,
  keyword: '',
  status: undefined,
});

// ========== Table ==========
const loading = ref(false);
const tableData = ref<WeighingRecordInfo[]>([]);
const pagination = ref({ current: 1, pageSize: 20, total: 0 });

const columns: PrimaryTableCol[] = [
  { colKey: 'documentNo', title: '称料单号', width: 160 },
  { colKey: 'orderNo', title: '订单号', width: 140 },
  { colKey: 'colorName', title: '色名', width: 100 },
  { colKey: 'displayQty', title: '显示数量', width: 100 },
  { colKey: 'actualQty', title: '实际数量', width: 100 },
  { colKey: 'operatorName', title: '操作人', width: 100 },
  { colKey: 'status', title: '状态', width: 100, cell: 'status' },
  { colKey: 'submitTime', title: '提交时间', width: 180, cell: 'submitTime' },
  { colKey: 'op', title: '操作', width: 120, cell: 'op', fixed: 'right' },
];

// ========== Methods ==========
async function fetchData() {
  loading.value = true;
  try {
    const params: WeighingRecordQuery = {
      pageNumber: pagination.value.current,
      pageSize: pagination.value.pageSize,
      keyword: query.value.keyword || undefined,
      status: query.value.status,
    };
    const result = await getWeighingRecordList(params);
    tableData.value = result.items || [];
    pagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取称料记录失败');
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

function getStatusTheme(status: number): 'success' | 'warning' | 'default' | 'primary' {
  if (status === 2) return 'success';
  if (status === 1) return 'primary';
  if (status === 0) return 'warning';
  return 'default';
}

function goDetail(row: WeighingRecordInfo) {
  router.push(`/production/weighing/detail/${row.id}`);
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
        <t-input v-model="query.keyword" placeholder="称料单号/订单号" clearable @clear="onSearch" @enter="onSearch" />
      </t-col>
      <t-col :span="3">
        <t-button theme="primary" @click="onSearch">查询</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="onReset">重置</t-button>
      </t-col>
    </t-row>

    <!-- Data Table -->
    <t-table
      :data="tableData"
      :columns="columns"
      :row-key="'id'"
      :loading="loading"
      :pagination="pagination"
      @page-change="onPageChange"
      @row-dblclick="(ctx: any) => goDetail(ctx.row)"
    >
      <template #status="{ row }">
        <t-tag variant="light" :theme="getStatusTheme(row.status)">
          {{ row.statusText }}
        </t-tag>
      </template>
      <template #submitTime="{ row }">
        {{ formatDate(row.submitTime) }}
      </template>
      <template #op="{ row }">
        <t-link theme="primary" hover="color" @click="goDetail(row)">查看详情</t-link>
      </template>
    </t-table>
  </t-card>
</template>
