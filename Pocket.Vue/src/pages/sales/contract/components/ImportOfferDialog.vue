<script setup lang="ts">
import { ref, watch } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';

import { getOfferList } from '@/api/offer';
import type { OfferInfo } from '@/api/model/offerModel';
import { importFromOffer } from '@/api/contract';

const props = defineProps<{
  visible: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void;
  (e: 'imported', contractId: number): void;
}>();

const loading = ref(false);
const importing = ref(false);
const offerList = ref<OfferInfo[]>([]);
const selectedOfferId = ref<number | null>(null);

watch(
  () => props.visible,
  async (val) => {
    if (val) {
      selectedOfferId.value = null;
      await fetchOffers();
    }
  },
);

async function fetchOffers() {
  loading.value = true;
  try {
    // TODO: Add pagination/search when completed offers grow beyond 100
    const result = await getOfferList({
      pageNumber: 1,
      pageSize: 100,
      status: 5,
    });
    offerList.value = result.items || [];
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取报价列表失败');
  } finally {
    loading.value = false;
  }
}

async function onImport() {
  if (!selectedOfferId.value) {
    MessagePlugin.warning('请选择一个报价单');
    return;
  }
  importing.value = true;
  try {
    const contractId = await importFromOffer(selectedOfferId.value);
    MessagePlugin.success('从报价导入合同成功');
    emit('update:visible', false);
    emit('imported', contractId);
  } catch (e: any) {
    MessagePlugin.error(e?.message || '导入失败');
  } finally {
    importing.value = false;
  }
}

function onClose() {
  emit('update:visible', false);
}
</script>

<template>
  <t-dialog
    :visible="visible"
    header="从报价导入"
    :width="600"
    :footer="false"
    @close="onClose"
  >
    <t-loading :loading="loading">
      <div v-if="offerList.length === 0 && !loading" style="text-align: center; padding: 24px; color: var(--td-text-color-secondary)">
        暂无已完成的报价单
      </div>
      <t-radio-group v-else v-model="selectedOfferId" style="width: 100%">
        <t-row :gutter="[8, 8]">
          <t-col v-for="offer in offerList" :key="offer.id" :span="12">
            <t-radio :value="offer.id">
              <t-card :bordered="true" size="small" style="margin: 4px 0">
                <t-row justify="space-between">
                  <span>{{ offer.orderNo }}</span>
                  <span style="color: var(--td-text-color-secondary)">{{ offer.customerName }}</span>
                </t-row>
              </t-card>
            </t-radio>
          </t-col>
        </t-row>
      </t-radio-group>
    </t-loading>
    <div style="margin-top: 16px; text-align: right">
      <t-button theme="default" style="margin-right: 8px" @click="onClose">取消</t-button>
      <t-button theme="primary" :loading="importing" :disabled="!selectedOfferId" @click="onImport">
        确认导入
      </t-button>
    </div>
  </t-dialog>
</template>
