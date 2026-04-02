<script setup lang="ts">
import { ref, watch } from 'vue';
import type { ContractColorFormInput } from '@/api/model/contractModel';

const props = withDefaults(defineProps<{
  modelValue: ContractColorFormInput[];
  editable?: boolean;
}>(), {
  editable: true,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: ContractColorFormInput[]): void;
}>();

const items = ref<ContractColorFormInput[]>([]);

watch(
  () => props.modelValue,
  (val) => {
    items.value = val?.length ? val.map((v) => ({ ...v })) : [];
  },
  { immediate: true },
);

function addRow() {
  const newRow: ContractColorFormInput = {
    name: '',
    assessment: '',
    demandQty: '',
    inputQty: '',
    preQuotePrice: null,
    orderPrice: null,
  };
  items.value = [...items.value, newRow];
  emit('update:modelValue', items.value);
}

function removeRow(index: number) {
  items.value = items.value.filter((_, i) => i !== index);
  emit('update:modelValue', items.value);
}

function updateField(index: number, field: keyof ContractColorFormInput, value: string | number | null) {
  items.value = items.value.map((item, i) => (i === index ? { ...item, [field]: value } : item));
  emit('update:modelValue', items.value);
}
</script>

<template>
  <div class="contract-color-form">
    <!-- Header -->
    <t-row class="item-header">
      <t-col :span="3"><span>色名</span></t-col>
      <t-col :span="3"><span>评估</span></t-col>
      <t-col :span="3"><span>要货数量</span></t-col>
      <t-col :span="3"><span>投坯数量</span></t-col>
      <t-col :span="3"><span>参考报价</span></t-col>
      <t-col :span="3"><span>订单价格</span></t-col>
      <t-col :span="2"><span>操作</span></t-col>
    </t-row>
    <!-- Rows -->
    <t-row v-for="(item, index) in items" :key="index" :gutter="[8, 8]" class="item-row">
      <t-col :span="3">
        <t-input
          v-if="editable"
          :value="item.name"
          placeholder="色名"
          size="small"
          @change="(val: any) => updateField(index, 'name', String(val ?? ''))"
        />
        <span v-else>{{ item.name || '-' }}</span>
      </t-col>
      <t-col :span="3">
        <t-input
          v-if="editable"
          :value="item.assessment"
          placeholder="评估"
          size="small"
          @change="(val: any) => updateField(index, 'assessment', String(val ?? ''))"
        />
        <span v-else>{{ item.assessment || '-' }}</span>
      </t-col>
      <t-col :span="3">
        <t-input
          v-if="editable"
          :value="item.demandQty"
          placeholder="要货数量"
          size="small"
          @change="(val: any) => updateField(index, 'demandQty', String(val ?? ''))"
        />
        <span v-else>{{ item.demandQty || '-' }}</span>
      </t-col>
      <t-col :span="3">
        <t-input
          v-if="editable"
          :value="item.inputQty"
          placeholder="投坯数量"
          size="small"
          @change="(val: any) => updateField(index, 'inputQty', String(val ?? ''))"
        />
        <span v-else>{{ item.inputQty || '-' }}</span>
      </t-col>
      <t-col :span="3">
        <t-input-number
          v-if="editable"
          :value="item.preQuotePrice"
          :decimal-places="2"
          placeholder="参考报价"
          theme="normal"
          size="small"
          style="width: 100%"
          @change="(val: any) => updateField(index, 'preQuotePrice', val ?? null)"
        />
        <span v-else>{{ item.preQuotePrice != null ? item.preQuotePrice : '-' }}</span>
      </t-col>
      <t-col :span="3">
        <t-input-number
          v-if="editable"
          :value="item.orderPrice"
          :decimal-places="2"
          placeholder="订单价格"
          theme="normal"
          size="small"
          style="width: 100%"
          @change="(val: any) => updateField(index, 'orderPrice', val ?? null)"
        />
        <span v-else>{{ item.orderPrice != null ? item.orderPrice : '-' }}</span>
      </t-col>
      <t-col :span="2">
        <t-link
          v-if="editable"
          theme="danger"
          hover="color"
          @click="removeRow(index)"
        >
          删除
        </t-link>
      </t-col>
    </t-row>
    <t-button
      v-if="editable"
      theme="default"
      variant="dashed"
      block
      style="margin-top: 8px"
      @click="addRow"
    >
      <template #icon><t-icon name="add" /></template>
      添加颜色
    </t-button>
  </div>
</template>

<style scoped>
.item-header {
  padding: 8px 0;
  font-weight: 600;
  color: var(--td-text-color-secondary);
  border-bottom: 1px solid var(--td-border-level-2-color);
}
.item-row {
  padding: 8px 0;
  border-bottom: 1px solid var(--td-border-level-1-color);
  align-items: center;
}
</style>
