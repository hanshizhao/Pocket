<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import { getContractList, deleteContract } from '@/api/contract';
import type { ContractInfo, ContractQuery } from '@/api/model/contractModel';
import { formatDate, formatDateOnly } from '@/utils/format';
import ImportOfferDialog from './components/ImportOfferDialog.vue';

const router = useRouter();

// ========== Tab ==========
const activeTab = ref<string>('all');

const tabList = [
  { label: '全部', value: 'all' },
  { label: '未审核', value: '0' },
  { label: '销售已审核', value: '1' },
  { label: '总工已审核', value: '2' },
  { label: '生产已审核', value: '3' },
];

// ========== Search ==========
const query = ref<ContractQuery>({
  pageNumber: 1,
  pageSize: 20,
  keyword: '',
  status: undefined,
});

// ========== Table ==========
const loading = ref(false);
const tableData = ref<ContractInfo[]>([]);
const pagination = ref({
  current: 1,
  pageSize: 20,
  total: 0,
});

const columns: PrimaryTableCol[] = [
  { colKey: 'orderNo', title: '订单编号', width: 160 },
  { colKey: 'customerName', title: '客户名称', width: 160 },
  { colKey: 'deliveryDate', title: '交期', width: 120, cell: 'deliveryDate' },
  { colKey: 'orderType', title: '订单类型', width: 100 },
  { colKey: 'saler', title: '销售员', width: 100 },
  { colKey: 'status', title: '状态', width: 120, cell: 'status' },
  { colKey: 'createdTime', title: '创建时间', width: 180, cell: 'createdTime' },
  { colKey: 'op', title: '操作', width: 200, cell: 'op', fixed: 'right' },
];

// ========== Import Dialog ==========
const importVisible = ref(false);

// ========== Methods ==========
async function fetchData() {
  loading.value = true;
  try {
    const params: ContractQuery = {
      pageNumber: pagination.value.current,
      pageSize: pagination.value.pageSize,
      keyword: query.value.keyword || undefined,
      status: query.value.status,
    };
    const result = await getContractList(params);
    tableData.value = result.items || [];
    pagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取合同列表失败');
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

function getStatusTheme(status: number): 'success' | 'warning' | 'default' {
  if (status === 3) return 'success';
  if (status >= 1 && status <= 2) return 'warning';
  return 'default';
}

function goCreate() {
  router.push('/sales/contract/create');
}

function goDetail(row: ContractInfo) {
  router.push(`/sales/contract/detail/${row.id}`);
}

function openImportDialog() {
  importVisible.value = true;
}

function onImportSuccess(contractId: number) {
  router.push(`/sales/contract/detail/${contractId}`);
}

async function onDelete(row: ContractInfo) {
  const confirmDialog = DialogPlugin.confirm({
    header: '删除确认',
    body: `确定要删除合同 ${row.orderNo} 吗？`,
    confirmBtn: { content: '删除', theme: 'danger' },
    cancelBtn: { content: '取消' },
    onConfirm: async () => {
      try {
        await deleteContract(row.id);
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
        <t-input v-model="query.keyword" placeholder="订单编号/客户名称" clearable @clear="onSearch" @enter="onSearch" />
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
          新建合同
        </t-button>
        <t-button theme="default" @click="openImportDialog">
          <template #icon><t-icon name="file-import" /></template>
          从报价导入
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
      <template #deliveryDate="{ row }">
        {{ row.deliveryDate ? formatDateOnly(row.deliveryDate) : '-' }}
      </template>
      <template #op="{ row }">
        <t-space>
          <t-link theme="primary" hover="color" @click="goDetail(row)">查看详情</t-link>
          <t-link v-if="row.status === 0" theme="danger" hover="color" @click="onDelete(row)">删除</t-link>
        </t-space>
      </template>
    </t-table>

    <!-- Import Dialog -->
    <ImportOfferDialog
      v-model:visible="importVisible"
      @imported="onImportSuccess"
    />
  </t-card>
</template>
