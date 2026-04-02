<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';

import {
  getContractById,
  salesApprove,
  chiefApprove,
  productionApprove,
} from '@/api/contract';
import type { ContractInfo } from '@/api/model/contractModel';
import { formatDate, formatDateOnly } from '@/utils/format';

const route = useRoute();
const router = useRouter();

// ========== State ==========
const loading = ref(false);
const detail = ref<ContractInfo | null>(null);
const contractId = computed(() => Number(route.params.id));

// Validate ID
if (!contractId.value || !Number.isFinite(contractId.value) || contractId.value <= 0) {
  MessagePlugin.error('无效的合同 ID');
  router.replace('/sales/contract');
}

// ========== Computed ==========
const canSalesApprove = computed(() => detail.value?.status === 0);
const canChiefApprove = computed(() => detail.value?.status === 1);
const canProductionApprove = computed(() => detail.value?.status === 2);
const canEdit = computed(() => detail.value?.status === 0);

// Color columns
const colorColumns: PrimaryTableCol[] = [
  { colKey: 'name', title: '色名', width: 120 },
  { colKey: 'assessment', title: '评估', width: 120 },
  { colKey: 'demandQty', title: '要货数量', width: 100 },
  { colKey: 'inputQty', title: '投坯数量', width: 100 },
  { colKey: 'preQuotePrice', title: '参考报价', width: 120 },
  { colKey: 'orderPrice', title: '订单价格', width: 120 },
];

// ========== Methods ==========
async function fetchDetail() {
  loading.value = true;
  try {
    detail.value = await getContractById(contractId.value);
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取合同详情失败');
  } finally {
    loading.value = false;
  }
}

async function onSalesApprove() {
  try {
    await salesApprove({ contractId: contractId.value });
    MessagePlugin.success('销售审核通过');
    fetchDetail();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '审核失败');
  }
}

async function onChiefApprove() {
  try {
    await chiefApprove({ contractId: contractId.value });
    MessagePlugin.success('总工审核通过');
    fetchDetail();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '审核失败');
  }
}

async function onProductionApprove() {
  try {
    await productionApprove({ contractId: contractId.value });
    MessagePlugin.success('生产审核通过');
    fetchDetail();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '审核失败');
  }
}

function goBack() {
  router.push('/sales/contract');
}

function goEdit() {
  router.push(`/sales/contract/edit/${contractId.value}`);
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
        <span>合同详情 — {{ detail?.orderNo || '' }}</span>
        <t-space>
          <t-button v-if="canEdit" theme="default" @click="goEdit">编辑</t-button>
          <t-button theme="default" variant="text" @click="goBack">返回列表</t-button>
        </t-space>
      </t-row>
    </template>

    <template v-if="detail">
      <!-- Status -->
      <t-row style="margin-bottom: 16px">
        <t-tag variant="light" theme="primary" size="large">
          {{ detail.statusText }}
        </t-tag>
      </t-row>

      <!-- 基本信息 -->
      <t-card :bordered="true" title="基本信息" style="margin-bottom: 16px">
        <t-row :gutter="[24, 16]">
          <t-col :span="4"><span class="info-label">客户订单号：</span>{{ detail.customerOrderNo || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">订单编号：</span>{{ detail.orderNo }}</t-col>
          <t-col :span="4"><span class="info-label">客户名称：</span>{{ detail.customerName }}</t-col>
          <t-col :span="4"><span class="info-label">交期：</span>{{ detail.deliveryDate ? formatDateOnly(detail.deliveryDate) : '-' }}</t-col>
          <t-col :span="4"><span class="info-label">订单类型：</span>{{ detail.orderType || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">销售员：</span>{{ detail.saler || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">创建时间：</span>{{ formatDate(detail.createdTime) }}</t-col>
        </t-row>
      </t-card>

      <!-- 产品规格 -->
      <t-card :bordered="true" title="产品规格" style="margin-bottom: 16px">
        <t-row :gutter="[24, 16]">
          <t-col :span="4"><span class="info-label">规格：</span>{{ detail.spec || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">坯布产地：</span>{{ detail.greyFabricOrigin || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">坯布克重：</span>{{ detail.greyFabricWeight || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">成品克重：</span>{{ detail.finishedWeight || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">投坯数量：</span>{{ detail.greyInputQty || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">成包数量：</span>{{ detail.finishedPackageQty || '-' }}</t-col>
        </t-row>
      </t-card>

      <!-- 工艺质量 -->
      <t-card :bordered="true" title="工艺质量" style="margin-bottom: 16px">
        <t-row :gutter="[24, 16]">
          <t-col :span="4"><span class="info-label">安全规范：</span>{{ detail.safetyStandard || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">印染工艺：</span>{{ detail.dyeingProcess || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">成品幅宽：</span>{{ detail.finishedWidth || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">对色光源：</span>{{ detail.colorLightSource || '-' }}</t-col>
        </t-row>
      </t-card>

      <!-- 物理指标 -->
      <t-card :bordered="true" title="物理指标" style="margin-bottom: 16px">
        <t-row :gutter="[24, 16]">
          <t-col :span="4"><span class="info-label">断裂强力：</span>{{ detail.breakingStrength || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">撕破强力：</span>{{ detail.tearStrength || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">皂洗牢度：</span>{{ detail.washFastness || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">缩水：</span>{{ detail.shrinkage || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">摩擦：</span>{{ detail.rubbing || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">烘干：</span>{{ detail.drying || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">PH值：</span>{{ detail.phValue || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">边中差：</span>{{ detail.edgeDiff || '-' }}</t-col>
        </t-row>
      </t-card>

      <!-- 包装信息 -->
      <t-card :bordered="true" title="包装信息" style="margin-bottom: 16px">
        <t-row :gutter="[24, 16]">
          <t-col :span="4"><span class="info-label">包装方式：</span>{{ detail.packageMethod || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">纸管厚度：</span>{{ detail.paperTubeThickness || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">管内直径：</span>{{ detail.tubeInnerDiameter || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">塑料薄膜：</span>{{ detail.plasticFilm || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">成包卷数量：</span>{{ detail.packageRollQty || '-' }}</t-col>
        </t-row>
      </t-card>

      <!-- 唛头标签 -->
      <t-card :bordered="true" title="唛头标签" style="margin-bottom: 16px">
        <t-row :gutter="[24, 16]">
          <t-col :span="4"><span class="info-label">唛头内容：</span>{{ detail.markContent || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">唛头附件：</span>{{ detail.markAttachment || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">标签：</span>{{ detail.labelInfo || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">开剪等级：</span>{{ detail.cutGrade || '-' }}</t-col>
        </t-row>
      </t-card>

      <!-- 备注 -->
      <t-card v-if="detail.remark" :bordered="true" title="备注" style="margin-bottom: 16px">
        {{ detail.remark }}
      </t-card>

      <!-- 颜色明细 -->
      <t-card :bordered="true" title="颜色明细" style="margin-bottom: 16px">
        <t-table
          :data="detail.colors"
          :columns="colorColumns"
          :row-key="'id'"
          size="small"
        >
          <template #preQuotePrice="{ row }">
            {{ row.preQuotePrice != null ? row.preQuotePrice : '-' }}
          </template>
          <template #orderPrice="{ row }">
            {{ row.orderPrice != null ? row.orderPrice : '-' }}
          </template>
        </t-table>
      </t-card>

      <!-- 审批操作 -->
      <t-card :bordered="true" title="审批操作" style="margin-bottom: 16px">
        <t-space>
          <t-button v-if="canSalesApprove" theme="success" @click="onSalesApprove">销售审核通过</t-button>
          <t-button v-if="canChiefApprove" theme="success" @click="onChiefApprove">总工审核通过</t-button>
          <t-button v-if="canProductionApprove" theme="success" @click="onProductionApprove">生产审核通过</t-button>
          <t-tag v-if="detail.status === 3" variant="light" theme="success" size="large">
            审核已完成
          </t-tag>
        </t-space>

        <!-- 审批历史 -->
        <t-row :gutter="[24, 12]" style="margin-top: 16px; color: var(--td-text-color-secondary)">
          <t-col v-if="detail.salesApproveUser" :span="8">销售审核：{{ detail.salesApproveUser }} / {{ formatDate(detail.salesApproveTime) }}</t-col>
          <t-col v-if="detail.chiefApproveUser" :span="8">总工审核：{{ detail.chiefApproveUser }} / {{ formatDate(detail.chiefApproveTime) }}</t-col>
          <t-col v-if="detail.productionApproveUser" :span="8">生产审核：{{ detail.productionApproveUser }} / {{ formatDate(detail.productionApproveTime) }}</t-col>
        </t-row>
      </t-card>
    </template>
  </t-card>
</template>

<style scoped>
.info-label {
  color: var(--td-text-color-secondary);
  margin-right: 4px;
}
</style>
