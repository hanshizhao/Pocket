<script setup lang="ts">
import { ref, watch } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule, SubmitContext } from 'tdesign-vue-next';
import type { WarehouseEntryForm, WarehouseEntryInfo } from '@/api/model/warehouseModel';

const props = defineProps<{
  visible: boolean;
  isEdit: boolean;
  editId: number | null;
  editData: WarehouseEntryInfo | null;
  selectedColor: {
    contractId: number;
    colorId: number;
    colorName: string;
  } | null;
}>();

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void;
  (e: 'submit', data: WarehouseEntryForm): void;
}>();

const INITIAL_FORM: WarehouseEntryForm = {
  contractId: 0,
  colorId: 0,
  rollFirstGrade: 0,
  rollCount: 0,
};

const formData = ref<WarehouseEntryForm>({ ...INITIAL_FORM });

const formRules: Record<string, FormRule[]> = {
  rollFirstGrade: [
    { required: true, message: '请输入一等品量' },
    { validator: (val: number) => val > 0, message: '一等品量必须大于0' },
  ],
  rollCount: [
    { required: true, message: '请输入卷数' },
    { validator: (val: number) => val > 0, message: '卷数必须大于0' },
  ],
};

watch(
  () => props.visible,
  (val) => {
    if (val && props.selectedColor) {
      if (props.isEdit && props.editData) {
        formData.value = {
          contractId: props.selectedColor.contractId,
          colorId: props.selectedColor.colorId,
          rollFirstGrade: props.editData.rollFirstGrade,
          rollCount: props.editData.rollCount,
          gradedProduct: props.editData.gradedProduct,
          separateFabric: props.editData.separateFabric,
          rework: props.editData.rework,
          internalTransfer: props.editData.internalTransfer,
          millDowngrade: props.editData.millDowngrade,
          edgeFabric: props.editData.edgeFabric,
          pendingRedye: props.editData.pendingRedye,
          redyeReason: props.editData.redyeReason,
          gradeReason: props.editData.gradeReason,
        };
      } else {
        formData.value = {
          ...INITIAL_FORM,
          contractId: props.selectedColor.contractId,
          colorId: props.selectedColor.colorId,
        };
      }
    }
  },
);

function onSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;
  if (!props.selectedColor) return;

  emit('submit', {
    ...formData.value,
    contractId: props.selectedColor.contractId,
    colorId: props.selectedColor.colorId,
  });
}

function onClose() {
  emit('update:visible', false);
}
</script>

<template>
  <t-dialog
    :visible="visible"
    :header="isEdit ? '编辑入库记录' : '质检入库'"
    :footer="false"
    :width="600"
    @close="onClose"
  >
    <t-form
      :data="formData"
      :rules="formRules"
      label-width="100px"
      @submit="onSubmit"
    >
      <t-form-item label="色位">
        <t-tag variant="light" theme="primary">{{ selectedColor?.colorName }}</t-tag>
      </t-form-item>

      <t-form-item label="一等品量" name="rollFirstGrade">
        <t-input-number v-model="formData.rollFirstGrade" :decimal-places="2" theme="normal" placeholder="请输入一等品量" />
      </t-form-item>

      <t-form-item label="卷数" name="rollCount">
        <t-input-number v-model="formData.rollCount" :decimal-places="2" theme="normal" placeholder="请输入卷数" />
      </t-form-item>

      <t-form-item label="定等品">
        <t-input-number v-model="formData.gradedProduct" :decimal-places="2" theme="normal" placeholder="可选" />
      </t-form-item>

      <t-form-item label="分离布">
        <t-input-number v-model="formData.separateFabric" :decimal-places="2" theme="normal" placeholder="可选" />
      </t-form-item>

      <t-form-item label="返工">
        <t-input v-model="formData.rework" placeholder="可选" />
      </t-form-item>

      <t-form-item label="内部转移">
        <t-input-number v-model="formData.internalTransfer" :decimal-places="2" theme="normal" placeholder="可选" />
      </t-form-item>

      <t-form-item label="厂降级">
        <t-input-number v-model="formData.millDowngrade" :decimal-places="2" theme="normal" placeholder="可选" />
      </t-form-item>

      <t-form-item label="边布">
        <t-input-number v-model="formData.edgeFabric" :decimal-places="2" theme="normal" placeholder="可选" />
      </t-form-item>

      <t-form-item label="待回染">
        <t-input-number v-model="formData.pendingRedye" :decimal-places="2" theme="normal" placeholder="可选" />
      </t-form-item>

      <t-form-item label="回染原因">
        <t-input v-model="formData.redyeReason" placeholder="可选" />
      </t-form-item>

      <t-form-item label="定等原因">
        <t-input v-model="formData.gradeReason" placeholder="可选" />
      </t-form-item>

      <t-form-item label="入库日期">
        <t-date-picker v-model="formData.entryDate" clearable mode="date" placeholder="不填则使用当前时间" />
      </t-form-item>

      <t-form-item>
        <t-button theme="primary" type="submit">确定</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="onClose">取消</t-button>
      </t-form-item>
    </t-form>
  </t-dialog>
</template>
