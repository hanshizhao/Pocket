<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule, SubmitContext, PrimaryTableCol } from 'tdesign-vue-next';

import {
  getRoleList,
  createRole,
  updateRole,
  deleteRole as deleteRoleApi,
  getRolePermissions,
  setRolePermissions,
} from '@/api/role';
import { getTree } from '@/api/permission';
import type { RoleInfo, RoleForm } from '@/api/model/roleModel';
import type { PermissionOutput } from '@/api/model/permissionModel';
import { formatDate } from '@/utils/format';

// ========== Search ==========
const searchName = ref('');

// ========== Table ==========
const loading = ref(false);
const tableData = ref<RoleInfo[]>([]);
const pagination = ref({
  current: 1,
  pageSize: 20,
  total: 0,
});

const columns: PrimaryTableCol[] = [
  { colKey: 'name', title: '角色名称', width: 150 },
  { colKey: 'code', title: '角色编码', width: 150 },
  { colKey: 'description', title: '描述', ellipsis: true },
  { colKey: 'createdTime', title: '创建时间', width: 180, cell: 'createdTime' },
  { colKey: 'op', title: '操作', width: 280, cell: 'op', fixed: 'right' },
];

// ========== Form Dialog ==========
const formVisible = ref(false);
const isEdit = ref(false);
const formRef = ref();

const INITIAL_FORM: RoleForm = {
  name: '',
  code: '',
  description: '',
};

const formData = ref<RoleForm>({ ...INITIAL_FORM });

const formRules: Record<string, FormRule[]> = {
  name: [{ required: true, message: '请输入角色名称' }],
  code: [{ required: true, message: '请输入角色编码' }],
};

// ========== Delete Dialog ==========
const deleteVisible = ref(false);
const deleteTarget = ref<RoleInfo | null>(null);

// ========== Permission Tree Dialog ==========
const permDialogVisible = ref(false);
const permTreeData = ref<any[]>([]);
const permChecked = ref<number[]>([]);
const permLoading = ref(false);
const currentRoleId = ref<number>(0);
const currentRoleName = ref('');

// ========== Methods ==========
async function fetchData() {
  loading.value = true;
  try {
    const result = await getRoleList({
      pageNumber: pagination.value.current,
      pageSize: pagination.value.pageSize,
    });
    let items = result.items || [];
    // 前端搜索过滤
    if (searchName.value) {
      const keyword = searchName.value.toLowerCase();
      items = items.filter(
        (r: RoleInfo) => r.name.toLowerCase().includes(keyword) || r.code.toLowerCase().includes(keyword),
      );
    }
    tableData.value = items;
    pagination.value.total = searchName.value ? items.length : result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取角色列表失败');
  } finally {
    loading.value = false;
  }
}

function onSearch() {
  pagination.value.current = 1;
  fetchData();
}

function onReset() {
  searchName.value = '';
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

function handleEdit(row: RoleInfo) {
  isEdit.value = true;
  formData.value = {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description,
  };
  formVisible.value = true;
}

async function onFormSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;
  try {
    if (isEdit.value) {
      await updateRole(formData.value);
      MessagePlugin.success('编辑成功');
    } else {
      await createRole(formData.value);
      MessagePlugin.success('新增成功');
    }
    formVisible.value = false;
    fetchData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '操作失败');
  }
}

function handleDelete(row: RoleInfo) {
  deleteTarget.value = row;
  deleteVisible.value = true;
}

async function onDeleteConfirm() {
  if (!deleteTarget.value) return;
  try {
    await deleteRoleApi(deleteTarget.value.id);
    MessagePlugin.success('删除成功');
    deleteVisible.value = false;
    fetchData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

// Permission tree
function convertPermTree(permissions: PermissionOutput[]): any[] {
  return permissions.map((p) => ({
    value: p.id,
    label: p.name,
    children: p.children?.length > 0 ? convertPermTree(p.children) : undefined,
  }));
}

async function loadPermTree() {
  const tree = await getTree();
  permTreeData.value = convertPermTree(tree);
}

async function handleSetPermissions(row: RoleInfo) {
  currentRoleId.value = row.id;
  currentRoleName.value = row.name;
  permLoading.value = true;
  permDialogVisible.value = true;

  try {
    await loadPermTree();
    const perms = await getRolePermissions(row.id);
    permChecked.value = perms || [];
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取权限数据失败');
  } finally {
    permLoading.value = false;
  }
}

async function onSavePermissions() {
  try {
    await setRolePermissions(currentRoleId.value, permChecked.value);
    MessagePlugin.success('权限设置成功');
    permDialogVisible.value = false;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '设置权限失败');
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
        <t-input v-model="searchName" placeholder="角色名称/编码" clearable @clear="onSearch" @enter="onSearch" />
      </t-col>
      <t-col :span="4">
        <t-button theme="primary" @click="onSearch">查询</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="onReset">重置</t-button>
      </t-col>
    </t-row>

    <!-- Action Bar -->
    <t-row style="margin: 16px 0">
      <t-button theme="primary" @click="handleCreate">
        <template #icon><t-icon name="add" /></template>
        新增角色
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
        <t-link theme="primary" hover="color" style="margin-right: 8px" @click="handleSetPermissions(row)">权限设置</t-link>
        <t-link theme="danger" hover="color" @click="handleDelete(row)">删除</t-link>
      </template>
    </t-table>

    <!-- Create/Edit Form Dialog -->
    <t-dialog
      v-model:visible="formVisible"
      :header="isEdit ? '编辑角色' : '新增角色'"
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
        <t-form-item label="角色名称" name="name">
          <t-input v-model="formData.name" placeholder="请输入角色名称" />
        </t-form-item>
        <t-form-item label="角色编码" name="code">
          <t-input v-model="formData.code" placeholder="请输入角色编码" :disabled="isEdit" :tips="isEdit ? '角色编码创建后不可修改' : undefined" />
        </t-form-item>
        <t-form-item label="描述" name="description">
          <t-textarea v-model="formData.description" placeholder="请输入角色描述" :maxlength="200" />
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
      :body="`确认删除角色「${deleteTarget?.name}」吗？此操作不可恢复。`"
      @confirm="onDeleteConfirm"
    />

    <!-- Permission Tree Dialog -->
    <t-dialog
      v-model:visible="permDialogVisible"
      :header="`权限设置 - ${currentRoleName}`"
      :footer="false"
      :width="500"
    >
      <t-loading :loading="permLoading">
        <t-tree
          :data="permTreeData"
          :checkable="true"
          v-model:value="permChecked"
          expand-all
        />
      </t-loading>
      <div style="margin-top: 16px; text-align: right">
        <t-button theme="primary" @click="onSavePermissions">确定</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="permDialogVisible = false">取消</t-button>
      </div>
    </t-dialog>
  </t-card>
</template>
