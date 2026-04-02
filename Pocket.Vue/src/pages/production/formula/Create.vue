<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule, SubmitContext, PrimaryTableCol } from 'tdesign-vue-next';

import { createFormula, updateFormula, getFormulaById, getFormulaList, importFormula } from '@/api/formula';
import type { FormulaForm, FormulaInfo, FormulaDyeInput, FormulaAuxiliaryInput } from '@/api/model/formulaModel';
import { FORMULA_TYPE } from '@/api/model/formulaModel';
import type { SelectOption } from 'tdesign-vue-next';

const formulaTypeOptions = FORMULA_TYPE as unknown as SelectOption[];
import { getContractList } from '@/api/contract';
import type { ContractInfo, ContractColorInfo } from '@/api/model/contractModel';
import { getMaterialList } from '@/api/material';
import type { MaterialInfo } from '@/api/model/materialModel';

const route = useRoute();
const router = useRouter();
const formRef = ref();

const isEdit = computed(() => {
  const paramId = Number(route.params.id);
  return Number.isFinite(paramId) && paramId > 0;
});
const editId = computed(() => {
  const paramId = Number(route.params.id);
  return Number.isFinite(paramId) && paramId > 0 ? paramId : 0;
});

// ========== Form ==========
const INITIAL_FORM: FormulaForm = {
  colorId: 0,
  type: 0,
  volume: null,
  semiContinuous: '',
  levelingAgentTime: '',
  motherAlkali: '',
  insurancePowder: '',
  fluePowder: '',
  catalyst: '',
  fixingAgentTime: '',
  antiWrinkle: '',
  whiteningAgent: '',
  sampleRemark: '',
  rework: '',
  sampleApproval: '',
  dyes: [],
  auxiliaries: [],
};

const formData = ref<FormulaForm>({ ...INITIAL_FORM });

const formRules: Record<string, FormRule[]> = {
  colorId: [{ required: true, message: '请选择合同色位' }],
  type: [{ required: true, message: '请选择处方类型' }],
};

// ========== Contract Color Selection ==========
const colorDialogVisible = ref(false);
const contractList = ref<ContractInfo[]>([]);
const contractLoading = ref(false);
const selectedColor = ref<{ contractId: number; colorId: number; colorName: string; orderNo: string; customer: string; spec: string } | null>(null);

const contractColumns: PrimaryTableCol[] = [
  { colKey: 'orderNo', title: '订单号', width: 140 },
  { colKey: 'customerName', title: '客户', width: 120 },
  { colKey: 'op', title: '色位', width: 200 },
];

async function loadContracts() {
  contractLoading.value = true;
  try {
    const result = await getContractList({ pageNumber: 1, pageSize: 100, status: 3 });
    contractList.value = result.items || [];
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取合同列表失败');
  } finally {
    contractLoading.value = false;
  }
}

function openColorDialog() {
  colorDialogVisible.value = true;
  loadContracts();
}

function selectColor(contract: ContractInfo, color: ContractColorInfo) {
  selectedColor.value = {
    contractId: contract.id,
    colorId: color.id,
    colorName: color.name,
    orderNo: contract.orderNo,
    customer: contract.customerName,
    spec: contract.spec,
  };
  formData.value.colorId = color.id;
  colorDialogVisible.value = false;
}

function clearColor() {
  selectedColor.value = null;
  formData.value.colorId = 0;
}

// ========== Material Selection ==========
const dyeMaterials = ref<MaterialInfo[]>([]);
const auxMaterials = ref<MaterialInfo[]>([]);

async function loadMaterials() {
  try {
    const [dyes, auxes] = await Promise.all([
      getMaterialList({ pageNumber: 1, pageSize: 500, type: 1 }),
      getMaterialList({ pageNumber: 1, pageSize: 500, type: 2 }),
    ]);
    dyeMaterials.value = dyes.items || [];
    auxMaterials.value = auxes.items || [];
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取物料列表失败');
  }
}

// ========== Dye Operations ==========
function addDye() {
  formData.value.dyes = [...formData.value.dyes, { materialId: 0, concentration: 0 }];
}

function removeDye(index: number) {
  const list = [...formData.value.dyes];
  list.splice(index, 1);
  formData.value.dyes = list;
}

// ========== Auxiliary Operations ==========
function addAuxiliary() {
  formData.value.auxiliaries = [...formData.value.auxiliaries, { materialId: 0, usage: 0 }];
}

function removeAuxiliary(index: number) {
  const list = [...formData.value.auxiliaries];
  list.splice(index, 1);
  formData.value.auxiliaries = list;
}

// ========== Import Template ==========
const importDialogVisible = ref(false);
const importFormulaList = ref<FormulaInfo[]>([]);
const importLoading = ref(false);

const importColumns: PrimaryTableCol[] = [
  { colKey: 'orderNo', title: '订单号', width: 140 },
  { colKey: 'customer', title: '客户', width: 120 },
  { colKey: 'colorName', title: '色位', width: 100 },
  { colKey: 'typeText', title: '类型', width: 80 },
  { colKey: 'statusText', title: '状态', width: 80 },
  { colKey: 'op', title: '操作', width: 80, cell: 'importOp' },
];

async function openImportDialog() {
  if (!selectedColor.value) {
    MessagePlugin.warning('请先选择目标色位');
    return;
  }
  importDialogVisible.value = true;
  importLoading.value = true;
  try {
    const result = await getFormulaList({ pageNumber: 1, pageSize: 100 });
    importFormulaList.value = (result.items || []).filter(
      (f: FormulaInfo) => f.colorId !== formData.value.colorId,
    );
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取处方列表失败');
  } finally {
    importLoading.value = false;
  }
}

async function doImport(sourceFormulaId: number) {
  try {
    const newId = await importFormula(sourceFormulaId, formData.value.colorId);
    MessagePlugin.success('导入成功');
    importDialogVisible.value = false;
    router.push(`/production/formula/detail/${newId}`);
  } catch (e: any) {
    MessagePlugin.error(e?.message || '导入失败');
  }
}

// ========== Submit ==========
async function onSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;

  if (!formData.value.colorId) {
    MessagePlugin.warning('请选择合同色位');
    return;
  }

  if (!formData.value.dyes.length && !formData.value.auxiliaries.length) {
    MessagePlugin.warning('请至少添加一条染料或化助料');
    return;
  }

  try {
    if (isEdit.value) {
      await updateFormula(editId.value, formData.value);
      MessagePlugin.success('处方更新成功');
    } else {
      await createFormula(formData.value);
      MessagePlugin.success('处方创建成功');
    }
    router.push('/production/formula');
  } catch (e: any) {
    MessagePlugin.error(e?.message || (isEdit.value ? '更新失败' : '创建失败'));
  }
}

function goBack() {
  router.push('/production/formula');
}

// ========== Edit Mode ==========
async function loadEditData() {
  if (!isEdit.value) return;
  try {
    const detail = await getFormulaById(editId.value);
    if (detail.status !== 0) {
      MessagePlugin.warning('只能编辑未完成的处方');
      router.replace('/production/formula');
      return;
    }
    formData.value = {
      colorId: detail.colorId,
      type: detail.type,
      volume: detail.volume,
      semiContinuous: detail.semiContinuous || '',
      levelingAgentTime: detail.levelingAgentTime || '',
      motherAlkali: detail.motherAlkali || '',
      insurancePowder: detail.insurancePowder || '',
      fluePowder: detail.fluePowder || '',
      catalyst: detail.catalyst || '',
      fixingAgentTime: detail.fixingAgentTime || '',
      antiWrinkle: detail.antiWrinkle || '',
      whiteningAgent: detail.whiteningAgent || '',
      sampleRemark: detail.sampleRemark || '',
      rework: detail.rework || '',
      sampleApproval: detail.sampleApproval || '',
      dyes: (detail.dyes || []).map((d) => ({ materialId: d.materialId, concentration: d.concentration })),
      auxiliaries: (detail.auxiliaries || []).map((a) => ({ materialId: a.materialId, usage: a.usage })),
    };
    selectedColor.value = {
      contractId: 0,
      colorId: detail.colorId,
      colorName: detail.colorName,
      orderNo: detail.orderNo,
      customer: detail.customer,
      spec: detail.spec,
    };
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取处方详情失败');
    router.replace('/production/formula');
  }
}

// ========== Lifecycle ==========
onMounted(() => {
  loadMaterials();
  loadEditData();
});
</script>

<template>
  <t-card :bordered="false">
    <template #header>
      <t-row justify="space-between" align="middle">
        <span>{{ isEdit ? '编辑处方' : '新建处方' }}</span>
        <t-button theme="default" variant="text" @click="goBack">返回列表</t-button>
      </t-row>
    </template>

    <t-form
      ref="formRef"
      :data="formData"
      :rules="formRules"
      label-width="120px"
      @submit="onSubmit"
    >
      <!-- 色位选择 -->
      <t-card :bordered="true" title="色位信息" style="margin-bottom: 16px">
        <t-row :gutter="[16, 16]" align="middle">
          <t-col :span="8">
            <div v-if="selectedColor" style="display: flex; align-items: center; gap: 12px">
              <t-tag variant="light" theme="primary" size="large">{{ selectedColor.colorName }}</t-tag>
              <span style="color: var(--td-text-color-secondary)">
                {{ selectedColor.orderNo }} / {{ selectedColor.customer }} / {{ selectedColor.spec }}
              </span>
              <t-link v-if="!isEdit" theme="danger" hover="color" @click="clearColor">清除</t-link>
            </div>
            <t-button v-else theme="primary" variant="outline" @click="openColorDialog">
              选择合同色位
            </t-button>
          </t-col>
        </t-row>
      </t-card>

      <!-- 处方参数 -->
      <t-card :bordered="true" title="处方参数" style="margin-bottom: 16px">
        <t-row :gutter="[16, 16]">
          <t-col :span="4">
            <t-form-item label="处方类型" name="type">
              <t-select v-model="formData.type" :options="formulaTypeOptions" />
            </t-form-item>
          </t-col>
          <t-col v-if="formData.type === 0" :span="4">
            <t-form-item label="毫升数" name="volume">
              <t-input-number v-model="formData.volume" :decimal-places="2" placeholder="轧染毫升数" style="width: 100%" />
            </t-form-item>
          </t-col>
        </t-row>
      </t-card>

      <!-- 工艺参数 -->
      <t-card :bordered="true" title="工艺参数" style="margin-bottom: 16px">
        <t-row :gutter="[16, 16]">
          <t-col :span="4">
            <t-form-item label="半连续"><t-input v-model="formData.semiContinuous" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="匀染剂时间"><t-input v-model="formData.levelingAgentTime" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="母碱"><t-input v-model="formData.motherAlkali" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="保险粉"><t-input v-model="formData.insurancePowder" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="烟粉"><t-input v-model="formData.fluePowder" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="催化剂"><t-input v-model="formData.catalyst" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="固色剂时间"><t-input v-model="formData.fixingAgentTime" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="防皱剂"><t-input v-model="formData.antiWrinkle" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="荧光增白剂"><t-input v-model="formData.whiteningAgent" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="打样备注"><t-input v-model="formData.sampleRemark" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="返修"><t-input v-model="formData.rework" /></t-form-item>
          </t-col>
          <t-col :span="4">
            <t-form-item label="打样确认"><t-input v-model="formData.sampleApproval" /></t-form-item>
          </t-col>
        </t-row>
      </t-card>

      <!-- 染料明细 -->
      <t-card :bordered="true" title="染料明细" style="margin-bottom: 16px">
        <template #actions>
          <t-button size="small" @click="addDye">
            <template #icon><t-icon name="add" /></template>
            添加染料
          </t-button>
        </template>
        <t-table :data="formData.dyes" :columns="[
          { colKey: 'materialId', title: '染料', width: 250 },
          { colKey: 'concentration', title: '浓度', width: 150 },
          { colKey: 'op', title: '操作', width: 80 },
        ]" row-key="materialId" size="small">
          <template #materialId="{ row, rowIndex }">
            <t-select
              :value="row.materialId"
              :options="dyeMaterials.map(m => ({ label: m.name, value: m.id }))"
              placeholder="选择染料"
              filterable
              @change="(val: any) => { formData.dyes[rowIndex].materialId = Number(val) }"
            />
          </template>
          <template #concentration="{ row, rowIndex }">
            <t-input-number
              :value="row.concentration"
              :decimal-places="4"
              placeholder="浓度"
              style="width: 100%"
              @change="(val: any) => { formData.dyes[rowIndex].concentration = Number(val) || 0 }"
            />
          </template>
          <template #op="{ rowIndex }">
            <t-link theme="danger" hover="color" @click="removeDye(rowIndex)">删除</t-link>
          </template>
        </t-table>
        <t-tag v-if="!formData.dyes.length" variant="light" style="margin-top: 8px">暂无染料</t-tag>
      </t-card>

      <!-- 化助料明细 -->
      <t-card :bordered="true" title="化助料明细" style="margin-bottom: 16px">
        <template #actions>
          <t-button size="small" @click="addAuxiliary">
            <template #icon><t-icon name="add" /></template>
            添加助剂
          </t-button>
        </template>
        <t-table :data="formData.auxiliaries" :columns="[
          { colKey: 'materialId', title: '助剂', width: 250 },
          { colKey: 'usage', title: '用量', width: 150 },
          { colKey: 'op', title: '操作', width: 80 },
        ]" row-key="materialId" size="small">
          <template #materialId="{ row, rowIndex }">
            <t-select
              :value="row.materialId"
              :options="auxMaterials.map(m => ({ label: m.name, value: m.id }))"
              placeholder="选择助剂"
              filterable
              @change="(val: any) => { formData.auxiliaries[rowIndex].materialId = Number(val) }"
            />
          </template>
          <template #usage="{ row, rowIndex }">
            <t-input-number
              :value="row.usage"
              :decimal-places="4"
              placeholder="用量"
              style="width: 100%"
              @change="(val: any) => { formData.auxiliaries[rowIndex].usage = Number(val) || 0 }"
            />
          </template>
          <template #op="{ rowIndex }">
            <t-link theme="danger" hover="color" @click="removeAuxiliary(rowIndex)">删除</t-link>
          </template>
        </t-table>
        <t-tag v-if="!formData.auxiliaries.length" variant="light" style="margin-top: 8px">暂无助剂</t-tag>
      </t-card>

      <!-- Actions -->
      <t-form-item>
        <t-space>
          <t-button theme="primary" type="submit">{{ isEdit ? '保存修改' : '提交' }}</t-button>
          <t-button v-if="!isEdit" theme="default" @click="openImportDialog">从已有处方导入</t-button>
          <t-button theme="default" @click="goBack">取消</t-button>
        </t-space>
      </t-form-item>
    </t-form>

    <!-- 合同色位选择弹窗 -->
    <t-dialog v-model:visible="colorDialogVisible" header="选择合同色位" :footer="false" width="700px">
      <t-table
        :data="contractList"
        :columns="contractColumns"
        :loading="contractLoading"
        :row-key="'id'"
        size="small"
      >
        <template #op="{ row }">
          <t-space>
            <t-link
              v-for="color in (row.colors || [])"
              :key="color.id"
              theme="primary"
              hover="color"
              @click="selectColor(row, color)"
            >
              {{ color.name }}
            </t-link>
            <t-tag v-if="!row.colors?.length" variant="light">无色位</t-tag>
          </t-space>
        </template>
      </t-table>
    </t-dialog>

    <!-- 导入模板弹窗 -->
    <t-dialog v-model:visible="importDialogVisible" header="从已有处方导入" :footer="false" width="700px">
      <p style="margin-bottom: 12px; color: var(--td-text-color-secondary)">
        选择源处方，将复制其染料和化助料明细到当前处方
      </p>
      <t-table
        :data="importFormulaList"
        :columns="importColumns"
        :loading="importLoading"
        :row-key="'id'"
        size="small"
      >
        <template #importOp="{ row }">
          <t-link theme="primary" hover="color" @click="doImport(row.id)">导入</t-link>
        </template>
      </t-table>
    </t-dialog>
  </t-card>
</template>
