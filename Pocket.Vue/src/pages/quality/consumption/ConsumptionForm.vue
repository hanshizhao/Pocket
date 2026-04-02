<script setup lang="ts">
import { ref } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule } from 'tdesign-vue-next';
import { createConsumption } from '@/api/consumption';
import type { ConsumptionForm, ConsumptionFormDisplayItem } from '@/api/model/consumptionModel';
import { getMaterialList } from '@/api/material';
import type { MaterialInfo } from '@/api/model/materialModel';

const props = defineProps<{
  visible: boolean;
  selectedColor: {
    colorId: number;
    colorName: string;
  } | null;
}>();

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void;
  (e: 'submit'): void;
}>();

const loading = ref(false);

// Material search
const materialKeyword = ref('');
const materialList = ref<MaterialInfo[]>([]);
const materialLoading = ref(false);
const showMaterialDropdown = ref(false);

async function searchMaterial() {
  if (!materialKeyword.value.trim()) return;
  materialLoading.value = true;
  try {
    const result = await getMaterialList({
      pageNumber: 1,
      pageSize: 20,
      keyword: materialKeyword.value,
    });
    materialList.value = result.items || [];
    showMaterialDropdown.value = true;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '搜索物料失败');
  } finally {
    materialLoading.value = false;
  }
}

function addMaterial(material: MaterialInfo) {
  const existing = items.value.find((i) => i.materialId === material.id);
  if (existing) {
    MessagePlugin.warning('该物料已添加');
    return;
  }
  items.value.push({
    materialId: material.id,
    materialName: material.name,
    consumedQty: 0,
    materialPrice: material.unitPrice,
  });
  materialKeyword.value = '';
  showMaterialDropdown.value = false;
}

function removeItem(index: number) {
  items.value.splice(index, 1);
}

const items = ref<ConsumptionFormDisplayItem[]>([]);

async function onSubmit() {
  if (!props.selectedColor) return;
  if (items.value.length === 0) {
    MessagePlugin.warning('请至少添加一条物料消耗');
    return;
  }

  const hasZeroQty = items.value.some((i) => !i.consumedQty || i.consumedQty <= 0);
  if (hasZeroQty) {
    MessagePlugin.warning('消耗量必须大于 0');
    return;
  }

  loading.value = true;
  try {
    const data: ConsumptionForm = {
      colorId: props.selectedColor.colorId,
      items: items.value.map(({ materialId, consumedQty, materialPrice }) => ({
        materialId,
        consumedQty,
        materialPrice,
      })),
    };
    await createConsumption(data);
    MessagePlugin.success('录入成功');
    items.value = [];
    emit('submit');
    emit('update:visible', false);
  } catch (e: any) {
    MessagePlugin.error(e?.message || '录入失败');
  } finally {
    loading.value = false;
  }
}

function onClose() {
  items.value = [];
  materialKeyword.value = '';
  showMaterialDropdown.value = false;
  emit('update:visible', false);
}
</script>

<template>
  <t-dialog
    :visible="visible"
    header="添加物料消耗"
    :footer="false"
    :width="600"
    @close="onClose"
  >
    <div v-if="selectedColor" style="margin-bottom: 16px">
      <t-tag variant="light" theme="primary">当前色位: {{ selectedColor.colorName }}</t-tag>
    </div>

    <!-- Material Search -->
    <t-row :gutter="8" style="margin-bottom: 16px">
      <t-col :span="8">
        <t-input
          v-model="materialKeyword"
          placeholder="搜索物料名称/编码"
          clearable
          @enter="searchMaterial"
          @clear="showMaterialDropdown = false"
        />
      </t-col>
      <t-col :span="2">
        <t-button theme="primary" :loading="materialLoading" @click="searchMaterial">搜索</t-button>
      </t-col>
    </t-row>

    <!-- Search Results -->
    <div v-if="showMaterialDropdown && materialList.length > 0" style="margin-bottom: 16px; max-height: 200px; overflow-y: auto; border: 1px solid var(--td-border-level-2-color); border-radius: 3px;">
      <div
        v-for="mat in materialList"
        :key="mat.id"
        style="padding: 8px 12px; cursor: pointer; display: flex; justify-content: space-between"
        class="material-item"
        @click="addMaterial(mat)"
      >
        <span>{{ mat.name }} ({{ mat.code }})</span>
        <span style="color: var(--td-text-color-secondary)">单价: {{ mat.unitPrice }}</span>
      </div>
    </div>

    <!-- Added Items -->
    <div v-if="items.length > 0">
      <t-table :data="items" :row-key="'materialId'" size="small" table-layout="auto">
        <template #columns>
          <t-table-column title="物料名称" col-key="materialName" />
          <t-table-column title="消耗量" col-key="consumedQty">
            <template #cell="{ row, rowIndex }">
              <t-input-number
                v-model="row.consumedQty"
                :decimal-places="2"
                :min="0"
                theme="normal"
                style="width: 120px"
              />
            </template>
          </t-table-column>
          <t-table-column title="单价" col-key="materialPrice">
            <template #cell="{ row }">
              <t-input-number
                v-model="row.materialPrice"
                :decimal-places="2"
                :min="0"
                theme="normal"
                style="width: 120px"
              />
            </template>
          </t-table-column>
          <t-table-column title="操作">
            <template #cell="{ rowIndex }">
              <t-link theme="danger" hover="color" @click="removeItem(rowIndex)">移除</t-link>
            </template>
          </t-table-column>
        </template>
      </t-table>
    </div>

    <t-alert v-else theme="info" message="请搜索并添加物料" style="margin-bottom: 16px" />

    <!-- Actions -->
    <t-row justify="end" style="margin-top: 16px">
      <t-button theme="default" @click="onClose" style="margin-right: 8px">取消</t-button>
      <t-button theme="primary" :loading="loading" @click="onSubmit">保存</t-button>
    </t-row>
  </t-dialog>
</template>

<style scoped>
.material-item:hover {
  background-color: var(--td-bg-color-container-hover);
}
</style>
