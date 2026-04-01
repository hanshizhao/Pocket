<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule, SubmitContext } from 'tdesign-vue-next';

import { createProcessNode, updateProcessNode } from '@/api/process';
import type { ProcessNodeForm, ProcessNodeInfo } from '@/api/model/processModel';
import { getAllEquipments } from '@/api/equipment';
import type { EquipmentInfo } from '@/api/model/equipmentModel';

const props = defineProps<{
  visible: boolean;
  isEdit: boolean;
  formData: ProcessNodeInfo | null;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'success'): void;
}>();

// ========== 设备数据源（多选下拉） ==========
const equipmentOptions = ref<EquipmentInfo[]>([]);

async function loadEquipments() {
  try {
    equipmentOptions.value = await getAllEquipments();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取设备列表失败');
  }
}

// ========== 表单 ==========
const formRef = ref();

const INITIAL_FORM: ProcessNodeForm = {
  sequence: 1,
  code: '',
  name: '',
  remark: '',
  equipmentIds: [],
};

const form = ref<ProcessNodeForm>({ ...INITIAL_FORM });

const formRules: Record<string, FormRule[]> = {
  sequence: [{ required: true, message: '请输入顺序' }],
  code: [{ required: true, message: '请输入节点编码' }],
  name: [{ required: true, message: '请输入节点名称' }],
};

// ========== Watch ==========
watch(
  () => props.visible,
  (val) => {
    if (val) {
      loadEquipments();
      if (props.isEdit && props.formData) {
        form.value = {
          id: props.formData.id,
          sequence: props.formData.sequence,
          code: props.formData.code,
          name: props.formData.name,
          remark: props.formData.remark,
          equipmentIds: [...(props.formData.equipmentIds || [])],
        };
      } else {
        form.value = { ...INITIAL_FORM };
      }
    }
  },
);

// ========== Submit ==========
async function onSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;
  try {
    if (props.isEdit) {
      await updateProcessNode(form.value);
      MessagePlugin.success('编辑成功');
    } else {
      await createProcessNode(form.value);
      MessagePlugin.success('新增成功');
    }
    emit('success');
  } catch (e: any) {
    MessagePlugin.error(e?.message || '操作失败');
  }
}

// ========== Lifecycle ==========
onMounted(() => {
  loadEquipments();
});
</script>

<template>
  <t-dialog
    :visible="visible"
    :header="isEdit ? '编辑工艺节点' : '新增工艺节点'"
    :footer="false"
    :width="560"
    @close="emit('update:visible', false)"
  >
    <t-form
      ref="formRef"
      :data="form"
      :rules="formRules"
      label-width="90px"
      @submit="onSubmit"
    >
      <t-form-item label="顺序" name="sequence">
        <t-input-number v-model="form.sequence" theme="normal" :min="1" :max="9999" placeholder="请输入顺序" />
      </t-form-item>
      <t-form-item label="节点编码" name="code">
        <t-input v-model="form.code" placeholder="请输入节点编码" />
      </t-form-item>
      <t-form-item label="节点名称" name="name">
        <t-input v-model="form.name" placeholder="请输入节点名称" />
      </t-form-item>
      <t-form-item label="备注" name="remark">
        <t-textarea v-model="form.remark" placeholder="请输入备注" :maxlength="200" />
      </t-form-item>
      <t-form-item label="关联设备" name="equipmentIds">
        <t-select
          v-model="form.equipmentIds"
          placeholder="请选择关联设备"
          multiple
          clearable
          :max="10"
        >
          <t-option
            v-for="eq in equipmentOptions"
            :key="eq.id"
            :value="eq.id"
            :label="`${eq.name}（${eq.code}）`"
          />
        </t-select>
      </t-form-item>
      <t-form-item>
        <t-button theme="primary" type="submit">确定</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="emit('update:visible', false)">取消</t-button>
      </t-form-item>
    </t-form>
  </t-dialog>
</template>
