<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import { getFormulaList, deleteFormula } from '@/api/formula';
import type { FormulaInfo, FormulaQuery } from '@/api/model/formulaModel';
import { formatDate } from '@/utils/format';

const router = useRouter();

// ========== Tab ==========
const activeTab = ref<string>('all');

const tabList = [
  { label: '全部', value: 'all' },
  { label: '未完成', value: '0' },
  { label: '已完成', value: '1' },
  { label: '已使用', value: '2' },
];

// ========== Search ==========
const query = ref<FormulaQuery>({
  pageNumber: 1,
  pageSize: 20,
  keyword: '',
  status: undefined,
});

// ========== Table ==========
const loading = ref(false);
const tableData = ref<FormulaInfo[]>([]);
const pagination = ref({
  current: 1,
  pageSize: 20,
  total: 0,
});

const columns: PrimaryTableCol[] = [
  { colKey: 'orderNo', title: '订单号', width: 140 },
  { colKey: 'customer', title: '客户', width: 120 },
  { colKey: 'colorName', title: '色位', width: 100 },
  { colKey: 'typeText', title: '类型', width: 80 },
  { colKey: 'status', title: '状态', width: 100, cell: 'status' },
  { colKey: 'createdTime', title: '创建时间', width: 180, cell: 'createdTime' },
  { colKey: 'op', title: '操作', width: 200, cell: 'op', fixed: 'right' },
];

// ========== Methods ==========
async function fetchData() {
  loading.value = true;
  try {
    const params: FormulaQuery = {
      pageNumber: pagination.value.current,
      pageSize: pagination.value.pageSize,
      keyword: query.value.keyword || undefined,
      status: query.value.status,
    };
    const result = await getFormulaList(params);
    tableData.value = result.items || [];
    pagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取处方列表失败');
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
  return 'default';
}

function goCreate() {
  router.push('/production/formula/create');
}

function goDetail(row: FormulaInfo) {
  router.push(`/production/formula/detail/${row.id}`);
}

async function onDelete(row: FormulaInfo) {
  const confirmDialog = DialogPlugin.confirm({
    header: '删除确认',
    body: `确定要删除处方 ${row.orderNo} - ${row.colorName} 吗？`,
    confirmBtn: { content: '删除', theme: 'danger' },
    cancelBtn: { content: '取消' },
    onConfirm: async () => {
      try {
        await deleteFormula(row.id);
        MessagePlugin.success('删除成功');
        fetchData();
      } catch (e: any) {
        MessagePlugin.error(e?.message || '删除失败');
      }
      confirmDialog.destroy();
    },
  });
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
        <t-input v-model="query.keyword" placeholder="订单号/客户/色名" clearable @clear="onSearch" @enter="onSearch" />
      </t-col>
      <t-col :span="3">
        <t-button theme="primary" @click="onSearch">查询</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="onReset">重置</t-button>
      </t-col>
    </t-row>

    <!-- Action Bar -->
    <t-row style="margin: 16px 0">
      <t-space>
        <t-button theme="primary" @click="goCreate">
          <template #icon><t-icon name="add" /></template>
          新建处方
        </t-button>
      </t-space>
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
        <t-space>
          <t-link theme="primary" hover="color" @click="goDetail(row)">查看详情</t-link>
          <t-link v-if="row.status === 0" theme="danger" hover="color" @click="onDelete(row)">删除</t-link>
        </t-space>
      </template>
    </t-table>
  </t-card>
</template>
