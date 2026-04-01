<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule, SubmitContext, PrimaryTableCol } from 'tdesign-vue-next';

import {
  getEquipmentList,
  createEquipment,
  updateEquipment,
  deleteEquipment as deleteEquipmentApi,
} from '@/api/equipment';
import type { EquipmentInfo, EquipmentForm, EquipmentQuery } from '@/api/model/equipmentModel';
import { formatDate } from '@/utils/format';

// ========== Search ==========
const query = ref<EquipmentQuery>({
  pageNumber: 1,
  pageSize: 20,
  keyword: '',
});

// ========== Table ==========
const loading = ref(false);
const tableData = ref<EquipmentInfo[]>([]);
const pagination = ref({
  current: 1,
  pageSize: 20,
  total: 0,
});

const columns: PrimaryTableCol[] = [
  { colKey: 'code', title: '机台编码', width: 140 },
  { colKey: 'name', title: '机台名称', width: 160 },
  { colKey: 'remark', title: '备注', width: 200, ellipsis: true },
  { colKey: 'createdTime', title: '创建时间', width: 180, cell: 'createdTime' },
  { colKey: 'op', title: '操作', width: 140, cell: 'op', fixed: 'right' },
];

// ========== Form Dialog ==========
const formVisible = ref(false);
const isEdit = ref(false);
const formRef = ref();

const INITIAL_FORM: EquipmentForm = {
  code: '',
  name: '',
  remark: '',
};

const formData = ref<EquipmentForm>({ ...INITIAL_FORM });

const formRules: Record<string, FormRule[]> = {
  code: [{ required: true, message: '请输入机台编码' }],
  name: [{ required: true, message: '请输入机台名称' }],
};

// ========== Delete Dialog ==========
const deleteVisible = ref(false);
const deleteTarget = ref<EquipmentInfo | null>(null);

// ========== Methods ==========
async function fetchData() {
  loading.value = true;
  try {
    const result = await getEquipmentList({
      pageNumber: pagination.value.current,
      pageSize: pagination.value.pageSize,
      keyword: query.value.keyword || undefined,
    });
    tableData.value = result.items || [];
    pagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取机台列表失败');
  } finally {
    loading.value = false;
  }
}

function onSearch() {
  pagination.value.current = 1;
  fetchData();
}

function onReset() {
  query.value = { pageNumber: 1, pageSize: 20, keyword: '' };
  pagination.value.current = 1;
  fetchData();
}

function onPageChange({ current, pageSize }: any) {
  pagination.value.current = current;
  pagination.value.pageSize = pageSize;
  fetchData();
}

function handleCreate() {
  isEdit.value = false;
  formData.value = { ...INITIAL_FORM };
  formVisible.value = true;
}

function handleEdit(row: EquipmentInfo) {
  isEdit.value = true;
  formData.value = {
    id: row.id,
    code: row.code,
    name: row.name,
    remark: row.remark,
  };
  formVisible.value = true;
}

async function onFormSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;
  try {
    if (isEdit.value) {
      await updateEquipment(formData.value);
      MessagePlugin.success('编辑成功');
    } else {
      await createEquipment(formData.value);
      MessagePlugin.success('新增成功');
    }
    formVisible.value = false;
    fetchData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '操作失败');
  }
}

function handleDelete(row: EquipmentInfo) {
  deleteTarget.value = row;
  deleteVisible.value = true;
}

async function onDeleteConfirm() {
  if (!deleteTarget.value) return;
  try {
    await deleteEquipmentApi(deleteTarget.value.id);
    MessagePlugin.success('删除成功');
    deleteVisible.value = false;
    fetchData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

// ========== Lifecycle ==========
onMounted(() => {
  fetchData();
});
</script>

<template>
  <t-card :bordered="false">
    <!-- Search Bar -->
    <t-row :gutter="[16, 16]">
      <t-col :span="4">
        <t-input v-model="query.keyword" placeholder="编码/名称" clearable @clear="onSearch" @enter="onSearch" />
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
        新增机台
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
      <template #createdTime="{ row }">
        {{ formatDate(row.createdTime) }}
      </template>
      <template #op="{ row }">
        <t-link theme="primary" hover="color" style="margin-right: 8px" @click="handleEdit(row)">编辑</t-link>
        <t-link theme="danger" hover="color" @click="handleDelete(row)">删除</t-link>
      </template>
    </t-table>

    <!-- Create/Edit Form Dialog -->
    <t-dialog
      v-model:visible="formVisible"
      :header="isEdit ? '编辑机台' : '新增机台'"
      :footer="false"
      :width="500"
    >
      <t-form
        ref="formRef"
        :data="formData"
        :rules="formRules"
        label-width="80px"
        @submit="onFormSubmit"
      >
        <t-form-item label="机台编码" name="code">
          <t-input v-model="formData.code" placeholder="请输入机台编码" />
        </t-form-item>
        <t-form-item label="机台名称" name="name">
          <t-input v-model="formData.name" placeholder="请输入机台名称" />
        </t-form-item>
        <t-form-item label="备注" name="remark">
          <t-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="200" />
        </t-form-item>
        <t-form-item>
          <t-button theme="primary" type="submit">确定</t-button>
          <t-button theme="default" style="margin-left: 8px" @click="formVisible = false">取消</t-button>
        </t-form-item>
      </t-form>
    </t-dialog>

    <!-- Delete Confirm Dialog -->
    <t-dialog
      v-model:visible="deleteVisible"
      header="确认删除"
      theme="warning"
      :body="`确认删除机台「${deleteTarget?.name}」吗？此操作不可恢复。`"
      @confirm="onDeleteConfirm"
    />
  </t-card>
</template>
