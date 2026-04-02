<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import {
  getOfferById,
  labPrice,
  salerPrice,
  techReview,
  salerReview,
  bossReview,
} from '@/api/offer';
import type { OfferInfo, OfferItemPriceInput } from '@/api/model/offerModel';
import { formatDate } from '@/utils/format';

const route = useRoute();
const router = useRouter();

// ========== State ==========
const loading = ref(false);
const detail = ref<OfferInfo | null>(null);
const offerId = computed(() => Number(route.params.id));

// Validate ID — redirect if invalid
if (!offerId.value || !Number.isFinite(offerId.value) || offerId.value <= 0) {
  MessagePlugin.error('无效的报价单 ID');
  router.replace('/sales/offer');
}

// Price editing state
const priceItems = ref<OfferItemPriceInput[]>([]);
const reviewComment = ref('');
const reviewVisible = ref(false);
const reviewAction = ref<'approve' | 'reject'>('approve');
const reviewActionType = ref<'tech' | 'saler' | 'boss'>('tech');

// ========== Computed ==========
const canLabPrice = computed(() => detail.value?.status === 0);
const canSalerPrice = computed(() => detail.value?.status === 1);
const canTechReview = computed(() => detail.value?.status === 2);
const canSalerReview = computed(() => detail.value?.status === 3);
const canBossReview = computed(() => detail.value?.status === 4);

// Item columns with price editing
const itemColumns = computed<PrimaryTableCol[]>(() => {
  const cols: PrimaryTableCol[] = [
    { colKey: 'colorName', title: '色名', width: 120 },
    { colKey: 'colorSpec', title: '色样规格', width: 120 },
    { colKey: 'colorQuantity', title: '要货数量', width: 100 },
    { colKey: 'colorExample', title: '色样', width: 100 },
  ];
  if (detail.value && detail.value.status >= 0) {
    cols.push({
      colKey: 'labPrice',
      title: '化验室报价',
      width: 140,
      cell: canLabPrice.value ? 'labPriceEdit' : 'labPriceView',
    });
  }
  if (detail.value && detail.value.status >= 1) {
    cols.push({
      colKey: 'salerPrice',
      title: '销售报价',
      width: 140,
      cell: canSalerPrice.value ? 'salerPriceEdit' : 'salerPriceView',
    });
  }
  return cols;
});

// Comment columns
const commentColumns: PrimaryTableCol[] = [
  { colKey: 'typeText', title: '类型', width: 120 },
  { colKey: 'content', title: '内容', width: 300 },
  { colKey: 'userName', title: '操作人', width: 100 },
  { colKey: 'createdTime', title: '时间', width: 180, cell: 'commentTime' },
];

// ========== Methods ==========
async function fetchDetail() {
  loading.value = true;
  try {
    detail.value = await getOfferById(offerId.value);
    // Init price items for editing
    if (canLabPrice.value || canSalerPrice.value) {
      priceItems.value = (detail.value?.items || []).map((item) => ({
        itemId: item.id,
        price: canSalerPrice.value ? (item.salerPrice ?? item.labPrice ?? 0) : (item.labPrice ?? 0),
      }));
    }
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取报价详情失败');
  } finally {
    loading.value = false;
  }
}

function updatePriceItem(itemId: number, price: number) {
  priceItems.value = priceItems.value.map((p) =>
    p.itemId === itemId ? { ...p, price } : p,
  );
}

async function onLabPrice() {
  if (!priceItems.value.length) return;
  try {
    await labPrice({ offerId: offerId.value, items: priceItems.value });
    MessagePlugin.success('化验室报价成功');
    fetchDetail();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '报价失败');
  }
}

async function onSalerPrice() {
  if (!priceItems.value.length) return;
  try {
    await salerPrice({ offerId: offerId.value, items: priceItems.value });
    MessagePlugin.success('销售报价成功');
    fetchDetail();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '报价失败');
  }
}

function openReview(action: 'approve' | 'reject', type: 'tech' | 'saler' | 'boss') {
  reviewAction.value = action;
  reviewActionType.value = type;
  reviewComment.value = '';
  reviewVisible.value = true;
}

async function onReviewConfirm() {
  const approved = reviewAction.value === 'approve';
  const input = {
    offerId: offerId.value,
    approved,
    comment: reviewComment.value,
  };
  try {
    if (reviewActionType.value === 'tech') await techReview(input);
    else if (reviewActionType.value === 'saler') await salerReview(input);
    else await bossReview(input);

    MessagePlugin.success(approved ? '审核通过' : '退审成功');
    reviewVisible.value = false;
    fetchDetail();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '审核操作失败');
  }
}

function goBack() {
  router.push('/sales/offer');
}

// ========== Lifecycle ==========
onMounted(() => {
  fetchDetail();
});
</script>

<template>
  <t-card :bordered="false" :loading="loading">
    <template #header>
      <t-row justify="space-between" align="middle">
        <span>报价详情 — {{ detail?.orderNo || '' }}</span>
        <t-button theme="default" variant="text" @click="goBack">返回列表</t-button>
      </t-row>
    </template>

    <template v-if="detail">
      <!-- Status -->
      <t-row style="margin-bottom: 16px">
        <t-tag variant="light" theme="primary" size="large">
          {{ detail.statusText }}
        </t-tag>
      </t-row>

      <!-- Basic Info -->
      <t-card :bordered="true" title="基本信息" style="margin-bottom: 16px">
        <t-row :gutter="[24, 16]">
          <t-col :span="4"><span class="info-label">订单编号：</span>{{ detail.orderNo }}</t-col>
          <t-col :span="4"><span class="info-label">客户名称：</span>{{ detail.customerName }}</t-col>
          <t-col :span="4"><span class="info-label">幅宽：</span>{{ detail.breadth || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">光源：</span>{{ detail.lightSource || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">备注：</span>{{ detail.remark || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">创建时间：</span>{{ formatDate(detail.createdTime) }}</t-col>
        </t-row>
      </t-card>

      <!-- Color Items -->
      <t-card :bordered="true" title="颜色明细" style="margin-bottom: 16px">
        <t-table
          :data="detail.items"
          :columns="itemColumns"
          :row-key="'id'"
          size="small"
        >
          <template #labPriceView="{ row }">
            {{ row.labPrice != null ? row.labPrice : '-' }}
          </template>
          <template #labPriceEdit="{ row }">
            <t-input-number
              :value="priceItems.find(p => p.itemId === row.id)?.price ?? 0"
              :decimal-places="2"
              theme="normal"
              size="small"
              style="width: 120px"
              @change="(val: any) => updatePriceItem(row.id, Number(val ?? 0))"
            />
          </template>
          <template #salerPriceView="{ row }">
            {{ row.salerPrice != null ? row.salerPrice : '-' }}
          </template>
          <template #salerPriceEdit="{ row }">
            <t-input-number
              :value="priceItems.find(p => p.itemId === row.id)?.price ?? 0"
              :decimal-places="2"
              theme="normal"
              size="small"
              style="width: 120px"
              @change="(val: any) => updatePriceItem(row.id, Number(val ?? 0))"
            />
          </template>
        </t-table>
      </t-card>

      <!-- Approval Actions -->
      <t-card :bordered="true" title="审批操作" style="margin-bottom: 16px">
        <t-space>
          <!-- Lab Price -->
          <t-button v-if="canLabPrice" theme="primary" @click="onLabPrice">
            提交化验室报价
          </t-button>
          <!-- Saler Price -->
          <t-button v-if="canSalerPrice" theme="primary" @click="onSalerPrice">
            提交销售报价
          </t-button>
          <!-- Tech Review -->
          <template v-if="canTechReview">
            <t-button theme="success" @click="openReview('approve', 'tech')">技术审核通过</t-button>
            <t-button theme="danger" @click="openReview('reject', 'tech')">技术退审</t-button>
          </template>
          <!-- Saler Review -->
          <template v-if="canSalerReview">
            <t-button theme="success" @click="openReview('approve', 'saler')">销售审核通过</t-button>
            <t-button theme="danger" @click="openReview('reject', 'saler')">销售退审</t-button>
          </template>
          <!-- Boss Review -->
          <template v-if="canBossReview">
            <t-button theme="success" @click="openReview('approve', 'boss')">总经理审核通过</t-button>
            <t-button theme="danger" @click="openReview('reject', 'boss')">总经理退审</t-button>
          </template>
          <!-- Completed -->
          <t-tag v-if="detail.status === 5" variant="light" theme="success" size="large">
            报价已完成
          </t-tag>
        </t-space>

        <!-- Approval History -->
        <t-row :gutter="[24, 12]" style="margin-top: 16px; color: var(--td-text-color-secondary)">
          <t-col v-if="detail.labPriceUser" :span="6">化验室报价：{{ detail.labPriceUser }} / {{ formatDate(detail.labPriceTime!) }}</t-col>
          <t-col v-if="detail.salerPriceUser" :span="6">销售报价：{{ detail.salerPriceUser }} / {{ formatDate(detail.salerPriceTime!) }}</t-col>
          <t-col v-if="detail.techReviewUser" :span="6">技术审核：{{ detail.techReviewUser }} / {{ formatDate(detail.techReviewTime!) }}</t-col>
          <t-col v-if="detail.salerReviewUser" :span="6">销售审核：{{ detail.salerReviewUser }} / {{ formatDate(detail.salerReviewTime!) }}</t-col>
          <t-col v-if="detail.bossReviewUser" :span="6">总经理审核：{{ detail.bossReviewUser }} / {{ formatDate(detail.bossReviewTime!) }}</t-col>
        </t-row>
      </t-card>

      <!-- Comments (Rejection Records) -->
      <t-card v-if="detail.comments && detail.comments.length > 0" :bordered="true" title="退审记录">
        <t-table
          :data="detail.comments"
          :columns="commentColumns"
          :row-key="'id'"
          size="small"
        >
          <template #commentTime="{ row }">
            {{ formatDate(row.createdTime) }}
          </template>
        </t-table>
      </t-card>
    </template>

    <!-- Review Dialog -->
    <t-dialog
      v-model:visible="reviewVisible"
      :header="reviewAction === 'approve' ? '审核通过确认' : '退审确认'"
      :footer="false"
      :width="450"
    >
      <t-textarea
        v-model="reviewComment"
        :placeholder="reviewAction === 'reject' ? '请输入退审原因（必填）' : '备注（可选）'"
        :maxlength="500"
        :autosize="{ minRows: 3, maxRows: 6 }"
      />
      <div style="margin-top: 16px; text-align: right">
        <t-button theme="default" style="margin-right: 8px" @click="reviewVisible = false">取消</t-button>
        <t-button :theme="reviewAction === 'approve' ? 'success' : 'danger'" @click="onReviewConfirm">
          {{ reviewAction === 'approve' ? '确认通过' : '确认退审' }}
        </t-button>
      </div>
    </t-dialog>
  </t-card>
</template>

<style scoped>
.info-label {
  color: var(--td-text-color-secondary);
  margin-right: 4px;
}
</style>
