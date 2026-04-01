<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule, SubmitContext } from 'tdesign-vue-next';

import { createProcessGroup, updateProcessGroup, getAllProcessNodes } from '@/api/process';
import type { ProcessGroupForm, ProcessGroupInfo, ProcessNodeInfo, NodeMappingInput } from '@/api/model/processModel';

const props = defineProps<{
  visible: boolean;
  isEdit: boolean;
  formData: ProcessGroupInfo | null;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'success'): void;
}>();

// ========== 节点数据源 ==========
const allNodes = ref<ProcessNodeInfo[]>([]);

async function loadAllNodes() {
  try {
    allNodes.value = await getAllProcessNodes();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取工艺节点列表失败');
  }
}

// ========== 表单 ==========
const formRef = ref();

const form = ref<{
  id?: number | null;
  code: string;
  name: string;
  remark: string;
}>({
  code: '',
  name: '',
  remark: '',
});

// 已选节点 ID 列表（可排序）
const selectedNodeIds = ref<number[]>([]);

const formRules: Record<string, FormRule[]> = {
  code: [{ required: true, message: '请输入路线编码' }],
  name: [{ required: true, message: '请输入路线名称' }],
};

// 已选节点详情（按选择顺序排列）
const selectedNodes = computed(() => {
  return selectedNodeIds.value
    .map((id) => allNodes.value.find((n) => n.id === id))
    .filter(Boolean) as ProcessNodeInfo[];
});

// ========== Watch ==========
watch(
  () => props.visible,
  (val) => {
    if (val) {
      loadAllNodes();
      if (props.isEdit && props.formData) {
        form.value = {
          id: props.formData.id,
          code: props.formData.code,
          name: props.formData.name,
          remark: props.formData.remark,
        };
        // 按 sortOrder 排序回填已选节点
        selectedNodeIds.value = [...(props.formData.nodes || [])]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((n) => n.nodeId);
      } else {
        form.value = { code: '', name: '', remark: '' };
        selectedNodeIds.value = [];
      }
    }
  },
);

// ========== 节点选择 ==========
function onNodeSelect(value: number[]) {
  selectedNodeIds.value = value;
}

function moveUp(index: number) {
  if (index <= 0) return;
  const ids = [...selectedNodeIds.value];
  [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]];
  selectedNodeIds.value = ids;
}

function moveDown(index: number) {
  if (index >= selectedNodeIds.value.length - 1) return;
  const ids = [...selectedNodeIds.value];
  [ids[index], ids[index + 1]] = [ids[index + 1], ids[index]];
  selectedNodeIds.value = ids;
}

function removeNode(index: number) {
  const ids = [...selectedNodeIds.value];
  ids.splice(index, 1);
  selectedNodeIds.value = ids;
}

// ========== Submit ==========
function buildNodeMappings(): NodeMappingInput[] {
  return selectedNodeIds.value.map((nodeId, index) => ({
    nodeId,
    sortOrder: index + 1,
  }));
}

async function onSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;
  if (selectedNodeIds.value.length === 0) {
    MessagePlugin.warning('请至少选择一个工艺节点');
    return;
  }
  try {
    const payload: ProcessGroupForm = {
      ...form.value,
      nodeMappings: buildNodeMappings(),
    };
    if (props.isEdit) {
      await updateProcessGroup(payload);
      MessagePlugin.success('编辑成功');
    } else {
      await createProcessGroup(payload);
      MessagePlugin.success('新增成功');
    }
    emit('success');
  } catch (e: any) {
    MessagePlugin.error(e?.message || '操作失败');
  }
}

// ========== Lifecycle ==========
onMounted(() => {
  loadAllNodes();
});
</script>

<template>
  <t-dialog
    :visible="visible"
    :header="isEdit ? '编辑工艺路线' : '新增工艺路线'"
    :footer="false"
    :width="640"
    @close="emit('update:visible', false)"
  >
    <t-form
      ref="formRef"
      :data="form"
      :rules="formRules"
      label-width="90px"
      @submit="onSubmit"
    >
      <t-form-item label="路线编码" name="code">
        <t-input v-model="form.code" placeholder="请输入路线编码" />
      </t-form-item>
      <t-form-item label="路线名称" name="name">
        <t-input v-model="form.name" placeholder="请输入路线名称" />
      </t-form-item>
      <t-form-item label="备注" name="remark">
        <t-textarea v-model="form.remark" placeholder="请输入备注" :maxlength="200" />
      </t-form-item>

      <!-- 节点选择 -->
      <t-form-item label="选择节点">
        <t-select
          :value="selectedNodeIds"
          placeholder="请选择工艺节点"
          multiple
          clearable
          @change="onNodeSelect"
        >
          <t-option
            v-for="node in allNodes"
            :key="node.id"
            :value="node.id"
            :label="`${node.name}（${node.code}）`"
          />
        </t-select>
      </t-form-item>

      <!-- 已选节点排序列表 -->
      <t-form-item v-if="selectedNodes.length > 0" label="节点排序">
        <div style="width: 100%">
          <div
            v-for="(node, index) in selectedNodes"
            :key="node.id"
            style="display: flex; align-items: center; margin-bottom: 4px; padding: 4px 8px; background: #f5f5f5; border-radius: 4px"
          >
            <span style="flex: 1">{{ index + 1 }}. {{ node.name }}（{{ node.code }}）</span>
            <t-button
              variant="text"
              size="small"
              :disabled="index === 0"
              @click="moveUp(index)"
            >
              <template #icon><t-icon name="arrow-up" /></template>
            </t-button>
            <t-button
              variant="text"
              size="small"
              :disabled="index === selectedNodes.length - 1"
              @click="moveDown(index)"
            >
              <template #icon><t-icon name="arrow-down" /></template>
            </t-button>
            <t-button
              variant="text"
              size="small"
              theme="danger"
              @click="removeNode(index)"
            >
              <template #icon><t-icon name="close" /></template>
            </t-button>
          </div>
        </div>
      </t-form-item>

      <t-form-item>
        <t-button theme="primary" type="submit">确定</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="emit('update:visible', false)">取消</t-button>
      </t-form-item>
    </t-form>
  </t-dialog>
</template>
