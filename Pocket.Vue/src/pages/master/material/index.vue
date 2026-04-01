<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule, SubmitContext, PrimaryTableCol } from 'tdesign-vue-next';

import {
  getMaterialList,
  createMaterial,
  updateMaterial,
  deleteMaterial as deleteMaterialApi,
} from '@/api/material';
import type { MaterialInfo, MaterialForm, MaterialQuery } from '@/api/model/materialModel';
import { MATERIAL_TYPES } from '@/api/model/materialModel';
import { formatDate } from '@/utils/format';

// ========== 常量 ==========

function getTypeName(type: number) {
  return MATERIAL_TYPES.find((t) => t.value === type)?.label || '未知';
}

// ========== Search ==========
const query = ref<MaterialQuery>({
  pageNumber: 1,
  pageSize: 20,
  keyword: '',
  type: null,
});

// ========== Table ==========
const loading = ref(false);
const tableData = ref<MaterialInfo[]>([]);
const pagination = ref({
  current: 1,
  pageSize: 20,
  total: 0,
});

const columns: PrimaryTableCol[] = [
  { colKey: 'code', title: '物料编码', width: 120 },
  { colKey: 'name', title: '物料名称', width: 140 },
  { colKey: 'type', title: '类型', width: 80, cell: 'type' },
  { colKey: 'origin', title: '产地', width: 100 },
  { colKey: 'brand', title: '品牌', width: 100 },
  { colKey: 'unit', title: '单位', width: 60 },
  { colKey: 'unitPrice', title: '单价', width: 80 },
  { colKey: 'remark', title: '备注', width: 150, ellipsis: true },
  { colKey: 'createdTime', title: '创建时间', width: 180, cell: 'createdTime' },
  { colKey: 'op', title: '操作', width: 140, cell: 'op', fixed: 'right' },
];

// ========== Form Dialog ==========
const formVisible = ref(false);
const isEdit = ref(false);
const formRef = ref();

const INITIAL_FORM: MaterialForm = {
  type: 1,
  code: '',
  name: '',
  origin: '',
  brand: '',
  unit: '',
  unitPrice: 0,
  remark: '',
};

const formData = ref<MaterialForm>({ ...INITIAL_FORM });

const formRules: Record<string, FormRule[]> = {
  type: [{ required: true, message: '请选择物料类型' }],
  code: [{ required: true, message: '请输入物料编码' }],
  name: [{ required: true, message: '请输入物料名称' }],
};

// ========== Delete Dialog ==========
const deleteVisible = ref(false);
const deleteTarget = ref<MaterialInfo | null>(null);

// ========== Methods ==========
async function fetchData() {
  loading.value = true;
  try {
    const result = await getMaterialList({
      pageNumber: pagination.value.current,
      pageSize: pagination.value.pageSize,
      keyword: query.value.keyword || undefined,
      type: query.value.type ?? undefined,
    });
    tableData.value = result.items || [];
    pagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取物料列表失败');
  } finally {
    loading.value = false;
  }
}

function onSearch() {
  pagination.value.current = 1;
  fetchData();
}

function onReset() {
  query.value = { pageNumber: 1, pageSize: 20, keyword: '', type: null };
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

function handleEdit(row: MaterialInfo) {
  isEdit.value = true;
  formData.value = {
    id: row.id,
    type: row.type,
    code: row.code,
    name: row.name,
    origin: row.origin,
    brand: row.brand,
    unit: row.unit,
    unitPrice: row.unitPrice,
    remark: row.remark,
  };
  formVisible.value = true;
}

async function onFormSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;
  try {
    if (isEdit.value) {
      await updateMaterial(formData.value);
      MessagePlugin.success('编辑成功');
    } else {
      await createMaterial(formData.value);
      MessagePlugin.success('新增成功');
    }
    formVisible.value = false;
    fetchData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '操作失败');
  }
}

function handleDelete(row: MaterialInfo) {
  deleteTarget.value = row;
  deleteVisible.value = true;
}

async function onDeleteConfirm() {
  if (!deleteTarget.value) return;
  try {
    await deleteMaterialApi(deleteTarget.value.id);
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
      <t-col :span="3">
        <t-input v-model="query.keyword" placeholder="编码/名称" clearable @clear="onSearch" @enter="onSearch" />
      </t-col>
      <t-col :span="2">
        <t-select v-model="query.type" placeholder="物料类型" clearable @change="onSearch">
          <t-option v-for="item in MATERIAL_TYPES" :key="item.value" :value="item.value" :label="item.label" />
        </t-select>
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
        新增物料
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
      <template #type="{ row }">
        <t-tag variant="light">{{ getTypeName(row.type) }}</t-tag>
      </template>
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
      :header="isEdit ? '编辑物料' : '新增物料'"
      :footer="false"
      :width="600"
    >
      <t-form
        ref="formRef"
        :data="formData"
        :rules="formRules"
        label-width="80px"
        @submit="onFormSubmit"
      >
        <t-form-item label="物料类型" name="type">
          <t-select v-model="formData.type" placeholder="请选择物料类型">
            <t-option v-for="item in MATERIAL_TYPES" :key="item.value" :value="item.value" :label="item.label" />
          </t-select>
        </t-form-item>
        <t-form-item label="物料编码" name="code">
          <t-input v-model="formData.code" placeholder="请输入物料编码" />
        </t-form-item>
        <t-form-item label="物料名称" name="name">
          <t-input v-model="formData.name" placeholder="请输入物料名称" />
        </t-form-item>
        <t-form-item label="产地" name="origin">
          <t-input v-model="formData.origin" placeholder="请输入产地" />
        </t-form-item>
        <t-form-item label="品牌" name="brand">
          <t-input v-model="formData.brand" placeholder="请输入品牌" />
        </t-form-item>
        <t-form-item label="单位" name="unit">
          <t-input v-model="formData.unit" placeholder="请输入单位" />
        </t-form-item>
        <t-form-item label="单价" name="unitPrice">
          <t-input-number v-model="formData.unitPrice" :decimal-places="2" theme="normal" placeholder="请输入单价" />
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
      :body="`确认删除物料「${deleteTarget?.name}」吗？此操作不可恢复。`"
      @confirm="onDeleteConfirm"
    />
  </t-card>
</template>
