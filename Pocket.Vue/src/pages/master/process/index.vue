<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import {
  getProcessNodeList,
  deleteProcessNode as deleteProcessNodeApi,
  getProcessGroupList,
  deleteProcessGroup as deleteProcessGroupApi,
} from '@/api/process';
import type { ProcessNodeInfo, ProcessNodeQuery, ProcessGroupInfo, ProcessGroupQuery } from '@/api/model/processModel';
import { formatDate } from '@/utils/format';
import ProcessNodeForm from './components/ProcessNodeForm.vue';
import ProcessGroupForm from './components/ProcessGroupForm.vue';

// ========== Tab ==========
const activeTab = ref('node');

// ========== 工艺节点 ==========
const nodeQuery = ref<ProcessNodeQuery>({ pageNumber: 1, pageSize: 20, keyword: '' });
const nodeLoading = ref(false);
const nodeTableData = ref<ProcessNodeInfo[]>([]);
const nodePagination = ref({ current: 1, pageSize: 20, total: 0 });

const nodeColumns: PrimaryTableCol[] = [
  { colKey: 'sequence', title: '顺序', width: 80 },
  { colKey: 'code', title: '节点编码', width: 140 },
  { colKey: 'name', title: '节点名称', width: 160 },
  { colKey: 'remark', title: '备注', width: 200, ellipsis: true },
  { colKey: 'createdTime', title: '创建时间', width: 180, cell: 'nodeCreatedTime' },
  { colKey: 'op', title: '操作', width: 140, cell: 'nodeOp', fixed: 'right' },
];

async function fetchNodeData() {
  nodeLoading.value = true;
  try {
    const result = await getProcessNodeList({
      pageNumber: nodePagination.value.current,
      pageSize: nodePagination.value.pageSize,
      keyword: nodeQuery.value.keyword || undefined,
    });
    nodeTableData.value = result.items || [];
    nodePagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取工艺节点列表失败');
  } finally {
    nodeLoading.value = false;
  }
}

function onNodeSearch() {
  nodePagination.value.current = 1;
  fetchNodeData();
}

function onNodeReset() {
  nodeQuery.value = { pageNumber: 1, pageSize: 20, keyword: '' };
  nodePagination.value.current = 1;
  fetchNodeData();
}

function onNodePageChange({ current, pageSize }: any) {
  nodePagination.value.current = current;
  nodePagination.value.pageSize = pageSize;
  fetchNodeData();
}

// ========== 节点表单弹窗 ==========
const nodeFormVisible = ref(false);
const nodeIsEdit = ref(false);
const nodeFormData = ref<ProcessNodeInfo | null>(null);

function handleCreateNode() {
  nodeIsEdit.value = false;
  nodeFormData.value = null;
  nodeFormVisible.value = true;
}

function handleEditNode(row: ProcessNodeInfo) {
  nodeIsEdit.value = true;
  nodeFormData.value = { ...row };
  nodeFormVisible.value = true;
}

function onNodeFormSuccess() {
  nodeFormVisible.value = false;
  fetchNodeData();
}

// ========== 节点删除 ==========
const nodeDeleteVisible = ref(false);
const nodeDeleteTarget = ref<ProcessNodeInfo | null>(null);

function handleDeleteNode(row: ProcessNodeInfo) {
  nodeDeleteTarget.value = row;
  nodeDeleteVisible.value = true;
}

async function onNodeDeleteConfirm() {
  if (!nodeDeleteTarget.value) return;
  try {
    await deleteProcessNodeApi(nodeDeleteTarget.value.id);
    MessagePlugin.success('删除成功');
    nodeDeleteVisible.value = false;
    fetchNodeData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

// ========== 工艺路线 ==========
const groupQuery = ref<ProcessGroupQuery>({ pageNumber: 1, pageSize: 20, keyword: '' });
const groupLoading = ref(false);
const groupTableData = ref<ProcessGroupInfo[]>([]);
const groupPagination = ref({ current: 1, pageSize: 20, total: 0 });

const groupColumns: PrimaryTableCol[] = [
  { colKey: 'code', title: '路线编码', width: 140 },
  { colKey: 'name', title: '路线名称', width: 160 },
  { colKey: 'nodes', title: '包含节点', width: 300, cell: 'groupNodes' },
  { colKey: 'remark', title: '备注', width: 200, ellipsis: true },
  { colKey: 'createdTime', title: '创建时间', width: 180, cell: 'groupCreatedTime' },
  { colKey: 'op', title: '操作', width: 140, cell: 'groupOp', fixed: 'right' },
];

async function fetchGroupData() {
  groupLoading.value = true;
  try {
    const result = await getProcessGroupList({
      pageNumber: groupPagination.value.current,
      pageSize: groupPagination.value.pageSize,
      keyword: groupQuery.value.keyword || undefined,
    });
    groupTableData.value = result.items || [];
    groupPagination.value.total = result.totalItemCount;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取工艺路线列表失败');
  } finally {
    groupLoading.value = false;
  }
}

function onGroupSearch() {
  groupPagination.value.current = 1;
  fetchGroupData();
}

function onGroupReset() {
  groupQuery.value = { pageNumber: 1, pageSize: 20, keyword: '' };
  groupPagination.value.current = 1;
  fetchGroupData();
}

function onGroupPageChange({ current, pageSize }: any) {
  groupPagination.value.current = current;
  groupPagination.value.pageSize = pageSize;
  fetchGroupData();
}

// ========== 路线表单弹窗 ==========
const groupFormVisible = ref(false);
const groupIsEdit = ref(false);
const groupFormData = ref<ProcessGroupInfo | null>(null);

function handleCreateGroup() {
  groupIsEdit.value = false;
  groupFormData.value = null;
  groupFormVisible.value = true;
}

function handleEditGroup(row: ProcessGroupInfo) {
  groupIsEdit.value = true;
  groupFormData.value = { ...row };
  groupFormVisible.value = true;
}

function onGroupFormSuccess() {
  groupFormVisible.value = false;
  fetchGroupData();
}

// ========== 路线删除 ==========
const groupDeleteVisible = ref(false);
const groupDeleteTarget = ref<ProcessGroupInfo | null>(null);

function handleDeleteGroup(row: ProcessGroupInfo) {
  groupDeleteTarget.value = row;
  groupDeleteVisible.value = true;
}

async function onGroupDeleteConfirm() {
  if (!groupDeleteTarget.value) return;
  try {
    await deleteProcessGroupApi(groupDeleteTarget.value.id);
    MessagePlugin.success('删除成功');
    groupDeleteVisible.value = false;
    fetchGroupData();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

// ========== Tab 切换 ==========
function onTabChange(tab: string | number) {
  if (tab === 'node' && nodeTableData.value.length === 0) fetchNodeData();
  if (tab === 'group' && groupTableData.value.length === 0) fetchGroupData();
}

// ========== Lifecycle ==========
onMounted(() => {
  fetchNodeData();
});
</script>

<template>
  <t-card :bordered="false">
    <t-tabs v-model="activeTab" @change="onTabChange">
      <!-- ===== 工艺节点 Tab ===== -->
      <t-tab-panel value="node" label="工艺节点">
        <!-- Search Bar -->
        <t-row :gutter="[16, 16]" style="margin-top: 16px">
          <t-col :span="4">
            <t-input v-model="nodeQuery.keyword" placeholder="编码/名称" clearable @clear="onNodeSearch" @enter="onNodeSearch" />
          </t-col>
          <t-col :span="3">
            <t-button theme="primary" @click="onNodeSearch">查询</t-button>
            <t-button theme="default" style="margin-left: 8px" @click="onNodeReset">重置</t-button>
          </t-col>
        </t-row>

        <!-- Action Bar -->
        <t-row style="margin: 16px 0">
          <t-button theme="primary" @click="handleCreateNode">
            <template #icon><t-icon name="add" /></template>
            新增节点
          </t-button>
        </t-row>

        <!-- Data Table -->
        <t-table
          :data="nodeTableData"
          :columns="nodeColumns"
          :row-key="'id'"
          :loading="nodeLoading"
          :pagination="nodePagination"
          @page-change="onNodePageChange"
        >
          <template #nodeCreatedTime="{ row }">
            {{ formatDate(row.createdTime) }}
          </template>
          <template #nodeOp="{ row }">
            <t-link theme="primary" hover="color" style="margin-right: 8px" @click="handleEditNode(row)">编辑</t-link>
            <t-link theme="danger" hover="color" @click="handleDeleteNode(row)">删除</t-link>
          </template>
        </t-table>
      </t-tab-panel>

      <!-- ===== 工艺路线 Tab ===== -->
      <t-tab-panel value="group" label="工艺路线">
        <!-- Search Bar -->
        <t-row :gutter="[16, 16]" style="margin-top: 16px">
          <t-col :span="4">
            <t-input v-model="groupQuery.keyword" placeholder="编码/名称" clearable @clear="onGroupSearch" @enter="onGroupSearch" />
          </t-col>
          <t-col :span="3">
            <t-button theme="primary" @click="onGroupSearch">查询</t-button>
            <t-button theme="default" style="margin-left: 8px" @click="onGroupReset">重置</t-button>
          </t-col>
        </t-row>

        <!-- Action Bar -->
        <t-row style="margin: 16px 0">
          <t-button theme="primary" @click="handleCreateGroup">
            <template #icon><t-icon name="add" /></template>
            新增路线
          </t-button>
        </t-row>

        <!-- Data Table -->
        <t-table
          :data="groupTableData"
          :columns="groupColumns"
          :row-key="'id'"
          :loading="groupLoading"
          :pagination="groupPagination"
          @page-change="onGroupPageChange"
        >
          <template #groupNodes="{ row }">
            <template v-if="row.nodes && row.nodes.length > 0">
              <t-tag
                v-for="node in row.nodes"
                :key="node.nodeId"
                variant="light"
                style="margin: 2px 4px 2px 0"
              >
                {{ node.nodeName }}
              </t-tag>
            </template>
            <span v-else style="color: #999">-</span>
          </template>
          <template #groupCreatedTime="{ row }">
            {{ formatDate(row.createdTime) }}
          </template>
          <template #groupOp="{ row }">
            <t-link theme="primary" hover="color" style="margin-right: 8px" @click="handleEditGroup(row)">编辑</t-link>
            <t-link theme="danger" hover="color" @click="handleDeleteGroup(row)">删除</t-link>
          </template>
        </t-table>
      </t-tab-panel>
    </t-tabs>

    <!-- 节点表单弹窗 -->
    <ProcessNodeForm
      v-model:visible="nodeFormVisible"
      :is-edit="nodeIsEdit"
      :form-data="nodeFormData"
      @success="onNodeFormSuccess"
    />

    <!-- 路线表单弹窗 -->
    <ProcessGroupForm
      v-model:visible="groupFormVisible"
      :is-edit="groupIsEdit"
      :form-data="groupFormData"
      @success="onGroupFormSuccess"
    />

    <!-- 节点删除确认 -->
    <t-dialog
      v-model:visible="nodeDeleteVisible"
      header="确认删除"
      theme="warning"
      :body="`确认删除工艺节点「${nodeDeleteTarget?.name}」吗？此操作不可恢复。`"
      @confirm="onNodeDeleteConfirm"
    />

    <!-- 路线删除确认 -->
    <t-dialog
      v-model:visible="groupDeleteVisible"
      header="确认删除"
      theme="warning"
      :body="`确认删除工艺路线「${groupDeleteTarget?.name}」吗？此操作不可恢复。`"
      @confirm="onGroupDeleteConfirm"
    />
  </t-card>
</template>
