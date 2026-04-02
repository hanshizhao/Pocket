<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol, FormRule, SubmitContext } from 'tdesign-vue-next';

import {
  getFormulaById,
  completeFormula,
  useFormula,
  saveExecutionSheet,
} from '@/api/formula';
import type { FormulaInfo, ProcessExecutionSheetForm } from '@/api/model/formulaModel';
import { FORMULA_TYPE } from '@/api/model/formulaModel';
import { formatDate } from '@/utils/format';

const route = useRoute();
const router = useRouter();

// ========== State ==========
const loading = ref(false);
const detail = ref<FormulaInfo | null>(null);
const formulaId = computed(() => Number(route.params.id));

if (!formulaId.value || !Number.isFinite(formulaId.value) || formulaId.value <= 0) {
  MessagePlugin.error('无效的处方 ID');
  router.replace('/production/formula');
}

// ========== Computed ==========
const canEdit = computed(() => detail.value?.status === 0);
const canComplete = computed(() => detail.value?.status === 0);
const canUse = computed(() => detail.value?.status === 1);
const canCreateSheet = computed(() => detail.value?.status === 1);

// ========== Dye / Auxiliary columns ==========
const dyeColumns: PrimaryTableCol[] = [
  { colKey: 'materialName', title: '染料名称', width: 200 },
  { colKey: 'concentration', title: '浓度', width: 120 },
  { colKey: 'usage', title: '用量', width: 120 },
  { colKey: 'originalConc', title: '原始浓度', width: 120 },
];

const auxColumns: PrimaryTableCol[] = [
  { colKey: 'materialName', title: '助剂名称', width: 200 },
  { colKey: 'usage', title: '用量', width: 120 },
];

// ========== Execution Sheet ==========
const sheetVisible = ref(false);
const sheetForm = ref<ProcessExecutionSheetForm>({
  vacuumTemp: '',
  phValue: '',
  materialQty: null,
  combinedQty: null,
  liquidQty: null,
  postTreat1: '',
  postTreat2: '',
  postTreat3: '',
  emptyMethod: '',
  level: '',
  waterPressure: '',
  operatorName: '',
  operationDate: null,
});

function openSheetDialog() {
  if (detail.value?.executionSheet) {
    const s = detail.value.executionSheet;
    sheetForm.value = {
      vacuumTemp: s.vacuumTemp || '',
      phValue: s.phValue || '',
      materialQty: s.materialQty,
      combinedQty: s.combinedQty,
      liquidQty: s.liquidQty,
      postTreat1: s.postTreat1 || '',
      postTreat2: s.postTreat2 || '',
      postTreat3: s.postTreat3 || '',
      emptyMethod: s.emptyMethod || '',
      level: s.level || '',
      waterPressure: s.waterPressure || '',
      operatorName: s.operatorName || '',
      operationDate: s.operationDate ? s.operationDate.split('T')[0] : null,
    };
  } else {
    sheetForm.value = {
      vacuumTemp: '', phValue: '', materialQty: null, combinedQty: null, liquidQty: null,
      postTreat1: '', postTreat2: '', postTreat3: '', emptyMethod: '', level: '',
      waterPressure: '', operatorName: '', operationDate: null,
    };
  }
  sheetVisible.value = true;
}

async function onSubmitSheet() {
  try {
    await saveExecutionSheet(formulaId.value, sheetForm.value);
    MessagePlugin.success('工艺执行单保存成功');
    sheetVisible.value = false;
    fetchDetail();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  }
}

// ========== Methods ==========
async function fetchDetail() {
  loading.value = true;
  try {
    detail.value = await getFormulaById(formulaId.value);
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取处方详情失败');
  } finally {
    loading.value = false;
  }
}

async function onComplete() {
  const confirmDialog = DialogPlugin.confirm({
    header: '确认完成',
    body: '确定要将该处方标记为已完成吗？',
    confirmBtn: { content: '确认', theme: 'primary' },
    cancelBtn: { content: '取消' },
    onConfirm: async () => {
      try {
        await completeFormula(formulaId.value);
        MessagePlugin.success('已完成');
        fetchDetail();
      } catch (e: any) {
        MessagePlugin.error(e?.message || '操作失败');
      }
      confirmDialog.destroy();
    },
  });
}

async function onUse() {
  const confirmDialog = DialogPlugin.confirm({
    header: '投入生产',
    body: '确定要将该处方投入生产吗？',
    confirmBtn: { content: '确认', theme: 'primary' },
    cancelBtn: { content: '取消' },
    onConfirm: async () => {
      try {
        await useFormula(formulaId.value);
        MessagePlugin.success('已投入生产');
        fetchDetail();
      } catch (e: any) {
        MessagePlugin.error(e?.message || '操作失败');
      }
      confirmDialog.destroy();
    },
  });
}

function goBack() {
  router.push('/production/formula');
}

function goEdit() {
  router.push(`/production/formula/edit/${formulaId.value}`);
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
        <span>处方详情 — {{ detail?.orderNo || '' }} / {{ detail?.colorName || '' }}</span>
        <t-space>
          <t-button v-if="canEdit" theme="default" @click="goEdit">编辑</t-button>
          <t-button theme="default" variant="text" @click="goBack">返回列表</t-button>
        </t-space>
      </t-row>
    </template>

    <template v-if="detail">
      <!-- Status -->
      <t-row style="margin-bottom: 16px">
        <t-tag variant="light" :theme="detail.status === 2 ? 'success' : detail.status === 1 ? 'primary' : 'default'" size="large">
          {{ detail.statusText }}
        </t-tag>
        <t-tag variant="light" theme="primary" size="large" style="margin-left: 8px">{{ detail.typeText }}</t-tag>
      </t-row>

      <!-- 基本信息 -->
      <t-card :bordered="true" title="基本信息" style="margin-bottom: 16px">
        <t-row :gutter="[24, 16]">
          <t-col :span="4"><span class="info-label">订单号：</span>{{ detail.orderNo }}</t-col>
          <t-col :span="4"><span class="info-label">客户：</span>{{ detail.customer }}</t-col>
          <t-col :span="4"><span class="info-label">色位：</span>{{ detail.colorName }}</t-col>
          <t-col :span="4"><span class="info-label">规格：</span>{{ detail.spec || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">处方类型：</span>{{ detail.typeText }}</t-col>
          <t-col :span="4"><span class="info-label">毫升数：</span>{{ detail.volume ?? '-' }}</t-col>
          <t-col :span="4"><span class="info-label">创建时间：</span>{{ formatDate(detail.createdTime) }}</t-col>
          <t-col v-if="detail.postDate" :span="4"><span class="info-label">投产时间：</span>{{ formatDate(detail.postDate) }}</t-col>
        </t-row>
      </t-card>

      <!-- 工艺参数 -->
      <t-card :bordered="true" title="工艺参数" style="margin-bottom: 16px">
        <t-row :gutter="[24, 16]">
          <t-col :span="4"><span class="info-label">半连续：</span>{{ detail.semiContinuous || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">匀染剂时间：</span>{{ detail.levelingAgentTime || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">母碱：</span>{{ detail.motherAlkali || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">保险粉：</span>{{ detail.insurancePowder || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">烟粉：</span>{{ detail.fluePowder || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">催化剂：</span>{{ detail.catalyst || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">固色剂时间：</span>{{ detail.fixingAgentTime || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">防皱剂：</span>{{ detail.antiWrinkle || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">荧光增白剂：</span>{{ detail.whiteningAgent || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">打样备注：</span>{{ detail.sampleRemark || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">返修：</span>{{ detail.rework || '-' }}</t-col>
          <t-col :span="4"><span class="info-label">打样确认：</span>{{ detail.sampleApproval || '-' }}</t-col>
        </t-row>
      </t-card>

      <!-- 染料明细 -->
      <t-card :bordered="true" title="染料明细" style="margin-bottom: 16px">
        <t-table :data="detail.dyes" :columns="dyeColumns" :row-key="'id'" size="small">
          <template #concentration="{ row }">{{ row.concentration }}</template>
          <template #usage="{ row }">{{ row.usage }}</template>
          <template #originalConc="{ row }">{{ row.originalConc ?? '-' }}</template>
        </t-table>
        <t-tag v-if="!detail.dyes?.length" variant="light" style="margin-top: 8px">暂无染料</t-tag>
      </t-card>

      <!-- 化助料明细 -->
      <t-card :bordered="true" title="化助料明细" style="margin-bottom: 16px">
        <t-table :data="detail.auxiliaries" :columns="auxColumns" :row-key="'id'" size="small">
          <template #usage="{ row }">{{ row.usage }}</template>
        </t-table>
        <t-tag v-if="!detail.auxiliaries?.length" variant="light" style="margin-top: 8px">暂无助剂</t-tag>
      </t-card>

      <!-- 工艺执行单 -->
      <t-card :bordered="true" title="工艺执行单" style="margin-bottom: 16px">
        <template #actions>
          <t-button
            v-if="canCreateSheet || detail.executionSheet"
            size="small"
            theme="primary"
            variant="outline"
            @click="openSheetDialog"
          >
            {{ detail.executionSheet ? '编辑' : '创建' }}
          </t-button>
        </template>
        <template v-if="detail.executionSheet">
          <t-row :gutter="[24, 16]">
            <t-col :span="4"><span class="info-label">真空温度：</span>{{ detail.executionSheet.vacuumTemp || '-' }}</t-col>
            <t-col :span="4"><span class="info-label">PH值：</span>{{ detail.executionSheet.phValue || '-' }}</t-col>
            <t-col :span="4"><span class="info-label">料量：</span>{{ detail.executionSheet.materialQty ?? '-' }}</t-col>
            <t-col :span="4"><span class="info-label">组合量：</span>{{ detail.executionSheet.combinedQty ?? '-' }}</t-col>
            <t-col :span="4"><span class="info-label">液量：</span>{{ detail.executionSheet.liquidQty ?? '-' }}</t-col>
            <t-col :span="4"><span class="info-label">后处理1：</span>{{ detail.executionSheet.postTreat1 || '-' }}</t-col>
            <t-col :span="4"><span class="info-label">后处理2：</span>{{ detail.executionSheet.postTreat2 || '-' }}</t-col>
            <t-col :span="4"><span class="info-label">后处理3：</span>{{ detail.executionSheet.postTreat3 || '-' }}</t-col>
            <t-col :span="4"><span class="info-label">空方法：</span>{{ detail.executionSheet.emptyMethod || '-' }}</t-col>
            <t-col :span="4"><span class="info-label">水平：</span>{{ detail.executionSheet.level || '-' }}</t-col>
            <t-col :span="4"><span class="info-label">水压：</span>{{ detail.executionSheet.waterPressure || '-' }}</t-col>
            <t-col :span="4"><span class="info-label">操作员：</span>{{ detail.executionSheet.operatorName || '-' }}</t-col>
            <t-col :span="4"><span class="info-label">操作日期：</span>{{ detail.executionSheet.operationDate || '-' }}</t-col>
          </t-row>
        </template>
        <t-tag v-else variant="light">暂未创建</t-tag>
      </t-card>

      <!-- 操作按钮 -->
      <t-card :bordered="true" title="操作" style="margin-bottom: 16px">
        <t-space>
          <t-button v-if="canComplete" theme="success" @click="onComplete">标记完成</t-button>
          <t-button v-if="canUse" theme="primary" @click="onUse">投入生产</t-button>
          <t-tag v-if="detail.status === 2" variant="light" theme="success" size="large">已投入生产</t-tag>
        </t-space>
      </t-card>
    </template>

    <!-- 工艺执行单弹窗 -->
    <t-dialog v-model:visible="sheetVisible" header="工艺执行单" :confirm-btn="{ content: '保存', theme: 'primary' }" @confirm="onSubmitSheet" width="700px">
      <t-form label-width="100px">
        <t-row :gutter="[16, 16]">
          <t-col :span="6">
            <t-form-item label="真空温度"><t-input v-model="sheetForm.vacuumTemp" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="PH值"><t-input v-model="sheetForm.phValue" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="料量"><t-input-number v-model="sheetForm.materialQty" :decimal-places="2" style="width: 100%" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="组合量"><t-input-number v-model="sheetForm.combinedQty" :decimal-places="2" style="width: 100%" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="液量"><t-input-number v-model="sheetForm.liquidQty" :decimal-places="2" style="width: 100%" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="后处理1"><t-input v-model="sheetForm.postTreat1" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="后处理2"><t-input v-model="sheetForm.postTreat2" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="后处理3"><t-input v-model="sheetForm.postTreat3" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="空方法"><t-input v-model="sheetForm.emptyMethod" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="水平"><t-input v-model="sheetForm.level" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="水压"><t-input v-model="sheetForm.waterPressure" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="操作员"><t-input v-model="sheetForm.operatorName" /></t-form-item>
          </t-col>
          <t-col :span="6">
            <t-form-item label="操作日期"><t-date-picker v-model="sheetForm.operationDate" clearable style="width: 100%" /></t-form-item>
          </t-col>
        </t-row>
      </t-form>
    </t-dialog>
  </t-card>
</template>

<style scoped>
.info-label {
  color: var(--td-text-color-secondary);
  margin-right: 4px;
}
</style>
