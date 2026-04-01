<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule, SubmitContext, PrimaryTableCol } from 'tdesign-vue-next';

import {
  getUserList,
  createUser,
  updateUser,
  deleteUser as deleteUserApi,
  resetPassword as resetPasswordApi,
} from '@/api/user';
import { getAllRoles } from '@/api/role';
import type { UserInfo, UserForm, UserQuery, ResetPasswordForm } from '@/api/model/userModel';
import type { RoleInfo } from '@/api/model/roleModel';
import { formatDate } from '@/utils/format';

// ========== Search ==========
const query = ref<UserQuery>({
  pageNumber: 1,
  pageSize: 20,
  username: '',
  realName: '',
  department: '',
  status: null,
});

// ========== Table ==========
const loading = ref(false);
const tableData = ref<UserInfo[]>([]);
const pagination = ref({
  current: 1,
  pageSize: 20,
  total: 0,
});

const columns: PrimaryTableCol[] = [
  { colKey: 'username', title: '用户名', width: 120 },
  { colKey: 'realName', title: '真实姓名', width: 120 },
  { colKey: 'phone', title: '手机号', width: 140 },
  { colKey: 'department', title: '部门', width: 120 },
  { colKey: 'roleName', title: '角色', width: 120 },
  { colKey: 'status', title: '状态', width: 80, cell: 'status' },
  { colKey: 'createdTime', title: '创建时间', width: 180, cell: 'createdTime' },
  { colKey: 'op', title: '操作', width: 220, cell: 'op', fixed: 'right' },
];

// ========== Role Options ==========
const roleOptions = ref<{ label: string; value: number }[]>([]);

// ========== Form Dialog ==========
const formVisible = ref(false);
const isEdit = ref(false);
const formRef = ref();

const INITIAL_FORM: UserForm = {
  username: '',
  password: '',
  realName: '',
  phone: '',
  department: '',
  roleId: null,
  status: 1,
};

const formData = ref<UserForm>({ ...INITIAL_FORM });

const formRules: Record<string, FormRule[]> = {
  username: [{ required: true, message: '请输入用户名' }],
  realName: [{ required: true, message: '请输入真实姓名' }],
  password: [
    { required: true, message: '请输入密码' },
    { min: 6, message: '密码长度不能少于6位', type: 'error' },
  ],
};

// ========== Delete Dialog ==========
const deleteVisible = ref(false);
const deleteTarget = ref<UserInfo | null>(null);

// ========== Reset Password Dialog ==========
const resetPwdVisible = ref(false);
const resetPwdForm = ref<ResetPasswordForm>({ id: 0, newPassword: '' });
const resetPwdRules: Record<string, FormRule[]> = {
  newPassword: [
    { required: true, message: '请输入新密码' },
    { min: 6, message: '密码长度不能少于6位', type: 'error' },
  ],
};

// ========== Methods ==========
async function fetchData() {
  loading.value = true;
  try {
    const result = await getUserList({
      pageNumber: pagination.value.current,
      pageSize: pagination.value.pageSize,
      username: query.value.username || undefined,
      realName: query.value.realName || undefined,
      department: query.value.department || undefined,
      status: query.value.status ?? undefined,
    });
    tableData.value = result.items || [];
    pagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取用户列表失败');
  } finally {
    loading.value = false;
  }
}

async function fetchRoles() {
  try {
    const roles = await getAllRoles();
    roleOptions.value = (roles || []).map((r: RoleInfo) => ({ label: r.name, value: r.id }));
  } catch (e: any) {
    console.warn('获取角色列表失败:', e?.message);
  }
}

function onSearch() {
  pagination.value.current = 1;
  fetchData();
}

function onReset() {
  query.value = { pageNumber: 1, pageSize: 20, username: '', realName: '', department: '', status: null };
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

function handleEdit(row: UserInfo) {
  isEdit.value = true;
  formData.value = {
    id: row.id,
    username: row.username,
    password: '',
    realName: row.realName,
    phone: row.phone,
    department: row.department,
    roleId: row.roleId,
    status: row.status,
  };
  formVisible.value = true;
}

async function onFormSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;
  try {
    if (isEdit.value) {
      await updateUser(formData.value);
      MessagePlugin.success('编辑成功');
    } else {
      await createUser(formData.value);
      MessagePlugin.success('新增成功');
    }
    formVisible.value = false;
    fetchData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '操作失败');
  }
}

function handleDelete(row: UserInfo) {
  deleteTarget.value = row;
  deleteVisible.value = true;
}

async function onDeleteConfirm() {
  if (!deleteTarget.value) return;
  try {
    await deleteUserApi(deleteTarget.value.id);
    MessagePlugin.success('删除成功');
    deleteVisible.value = false;
    fetchData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

function handleResetPwd(row: UserInfo) {
  resetPwdForm.value = { id: row.id, newPassword: '' };
  resetPwdVisible.value = true;
}

async function onResetPwdSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;
  try {
    await resetPasswordApi(resetPwdForm.value);
    MessagePlugin.success('密码重置成功');
    resetPwdVisible.value = false;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '重置密码失败');
  }
}

// ========== Lifecycle ==========
onMounted(() => {
  fetchData();
  fetchRoles();
});
</script>

<template>
  <t-card :bordered="false">
    <!-- Search Bar -->
    <t-row :gutter="[16, 16]">
      <t-col :span="3">
        <t-input v-model="query.username" placeholder="用户名" clearable @clear="onSearch" @enter="onSearch" />
      </t-col>
      <t-col :span="3">
        <t-input v-model="query.realName" placeholder="真实姓名" clearable @clear="onSearch" @enter="onSearch" />
      </t-col>
      <t-col :span="3">
        <t-input v-model="query.department" placeholder="部门" clearable @clear="onSearch" @enter="onSearch" />
      </t-col>
      <t-col :span="2">
        <t-select v-model="query.status" placeholder="状态" clearable @change="onSearch">
          <t-option :value="1" label="启用" />
          <t-option :value="0" label="禁用" />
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
        新增用户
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
        <t-tag :theme="row.status === 1 ? 'success' : 'danger'" variant="light">
          {{ row.status === 1 ? '启用' : '禁用' }}
        </t-tag>
      </template>
      <template #createdTime="{ row }">
        {{ formatDate(row.createdTime) }}
      </template>
      <template #op="{ row }">
        <t-link theme="primary" hover="color" style="margin-right: 8px" @click="handleEdit(row)">编辑</t-link>
        <t-link theme="primary" hover="color" style="margin-right: 8px" @click="handleResetPwd(row)">重置密码</t-link>
        <t-link theme="danger" hover="color" @click="handleDelete(row)">删除</t-link>
      </template>
    </t-table>

    <!-- Create/Edit Form Dialog -->
    <t-dialog
      v-model:visible="formVisible"
      :header="isEdit ? '编辑用户' : '新增用户'"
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
        <t-form-item label="用户名" name="username">
          <t-input v-model="formData.username" placeholder="请输入用户名" :disabled="isEdit" />
        </t-form-item>
        <t-form-item v-if="!isEdit" label="密码" name="password">
          <t-input v-model="formData.password" type="password" placeholder="请输入密码" />
        </t-form-item>
        <t-form-item label="真实姓名" name="realName">
          <t-input v-model="formData.realName" placeholder="请输入真实姓名" />
        </t-form-item>
        <t-form-item label="手机号" name="phone">
          <t-input v-model="formData.phone" placeholder="请输入手机号" />
        </t-form-item>
        <t-form-item label="部门" name="department">
          <t-input v-model="formData.department" placeholder="请输入部门" />
        </t-form-item>
        <t-form-item label="角色" name="roleId">
          <t-select v-model="formData.roleId" placeholder="请选择角色" clearable :options="roleOptions" />
        </t-form-item>
        <t-form-item label="状态" name="status">
          <t-radio-group v-model="formData.status">
            <t-radio :value="1">启用</t-radio>
            <t-radio :value="0">禁用</t-radio>
          </t-radio-group>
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
      :body="`确认删除用户「${deleteTarget?.username}」吗？此操作不可恢复。`"
      @confirm="onDeleteConfirm"
    />

    <!-- Reset Password Dialog -->
    <t-dialog
      v-model:visible="resetPwdVisible"
      header="重置密码"
      :footer="false"
      :width="400"
    >
      <t-form
        :data="resetPwdForm"
        :rules="resetPwdRules"
        label-width="80px"
        @submit="onResetPwdSubmit"
      >
        <t-form-item label="新密码" name="newPassword">
          <t-input v-model="resetPwdForm.newPassword" type="password" placeholder="请输入新密码" />
        </t-form-item>
        <t-form-item>
          <t-button theme="primary" type="submit">确定</t-button>
          <t-button theme="default" style="margin-left: 8px" @click="resetPwdVisible = false">取消</t-button>
        </t-form-item>
      </t-form>
    </t-dialog>
  </t-card>
</template>
