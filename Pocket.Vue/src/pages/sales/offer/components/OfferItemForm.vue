<script setup lang="ts">
import { ref, watch } from 'vue';
import type { OfferItemFormInput } from '@/api/model/offerModel';

const props = withDefaults(defineProps<{
  modelValue: OfferItemFormInput[];
  editable?: boolean;
}>(), {
  editable: true,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: OfferItemFormInput[]): void;
}>();

const items = ref<OfferItemFormInput[]>([]);

watch(
  () => props.modelValue,
  (val) => {
    items.value = val?.length ? val.map((v) => ({ ...v })) : [];
  },
  { immediate: true },
);

function addRow() {
  const newRow: OfferItemFormInput = {
    colorName: '',
    colorSpec: '',
    colorQuantity: '',
    colorExample: '',
  };
  items.value = [...items.value, newRow];
  emit('update:modelValue', items.value);
}

function removeRow(index: number) {
  items.value = items.value.filter((_, i) => i !== index);
  emit('update:modelValue', items.value);
}

function updateField(index: number, field: keyof OfferItemFormInput, value: string) {
  items.value = items.value.map((item, i) => (i === index ? { ...item, [field]: value } : item));
  emit('update:modelValue', items.value);
}
</script>

<template>
  <div class="offer-item-form">
    <!-- Header -->
    <t-row class="item-header">
      <t-col :span="5"><span>色名</span></t-col>
      <t-col :span="5"><span>色样规格</span></t-col>
      <t-col :span="4"><span>要货数量</span></t-col>
      <t-col :span="5"><span>色样</span></t-col>
      <t-col :span="3"><span>操作</span></t-col>
    </t-row>
    <!-- Rows -->
    <t-row v-for="(item, index) in items" :key="index" :gutter="[8, 8]" class="item-row">
      <t-col :span="5">
        <t-input
          v-if="editable !== false"
          :value="item.colorName"
          placeholder="色名"
          size="small"
          @change="(val: any) => updateField(index, 'colorName', String(val ?? ''))"
        />
        <span v-else>{{ item.colorName || '-' }}</span>
      </t-col>
      <t-col :span="5">
        <t-input
          v-if="editable !== false"
          :value="item.colorSpec"
          placeholder="色样规格"
          size="small"
          @change="(val: any) => updateField(index, 'colorSpec', String(val ?? ''))"
        />
        <span v-else>{{ item.colorSpec || '-' }}</span>
      </t-col>
      <t-col :span="4">
        <t-input
          v-if="editable !== false"
          :value="item.colorQuantity"
          placeholder="要货数量"
          size="small"
          @change="(val: any) => updateField(index, 'colorQuantity', String(val ?? ''))"
        />
        <span v-else>{{ item.colorQuantity || '-' }}</span>
      </t-col>
      <t-col :span="5">
        <t-input
          v-if="editable !== false"
          :value="item.colorExample"
          placeholder="色样"
          size="small"
          @change="(val: any) => updateField(index, 'colorExample', String(val ?? ''))"
        />
        <span v-else>{{ item.colorExample || '-' }}</span>
      </t-col>
      <t-col :span="3">
        <t-link
          v-if="editable !== false"
          theme="danger"
          hover="color"
          @click="removeRow(index)"
        >
          删除
        </t-link>
      </t-col>
    </t-row>
    <t-button
      v-if="editable !== false"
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
