<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule, SubmitContext } from 'tdesign-vue-next';

import { createContract, updateContract, getContractById } from '@/api/contract';
import type { ContractForm, ContractColorFormInput } from '@/api/model/contractModel';
import ContractColorForm from './components/ContractColorForm.vue';

const route = useRoute();
const router = useRouter();
const formRef = ref();

const isEdit = computed(() => {
  const paramId = Number(route.params.id);
  const queryId = Number(route.query.id);
  return (Number.isFinite(paramId) && paramId > 0) || (Number.isFinite(queryId) && queryId > 0);
});
const editId = computed(() => {
  const paramId = Number(route.params.id);
  if (Number.isFinite(paramId) && paramId > 0) return paramId;
  const queryId = Number(route.query.id);
  return Number.isFinite(queryId) && queryId > 0 ? queryId : 0;
});

const INITIAL_FORM: ContractForm = {
  customerOrderNo: '',
  orderNo: '',
  customerName: '',
  deliveryDate: '',
  orderType: '',
  saler: '',
  spec: '',
  greyFabricOrigin: '',
  greyFabricWeight: '',
  finishedWeight: '',
  greyInputQty: '',
  finishedPackageQty: '',
  safetyStandard: '',
  dyeingProcess: '',
  finishedWidth: '',
  colorLightSource: '',
  breakingStrength: '',
  tearStrength: '',
  washFastness: '',
  shrinkage: '',
  rubbing: '',
  drying: '',
  phValue: '',
  edgeDiff: '',
  packageMethod: '',
  paperTubeThickness: '',
  tubeInnerDiameter: '',
  plasticFilm: '',
  packageRollQty: '',
  markContent: '',
  markAttachment: '',
  labelInfo: '',
  cutGrade: '',
  remark: '',
  colors: [],
};

const formData = ref<ContractForm>({ ...INITIAL_FORM });

const formRules: Record<string, FormRule[]> = {
  orderNo: [{ required: true, message: '请输入订单编号' }],
  customerName: [{ required: true, message: '请输入客户名称' }],
};

// Collapse panels
const collapseValue = ref<string[]>(['basic', 'spec', 'process', 'physical', 'package', 'mark', 'colors']);

async function loadEditData() {
  if (!isEdit.value) return;
  try {
    const detail = await getContractById(editId.value);
    if (detail.status !== 0) {
      MessagePlugin.warning('只能编辑未审核的合同');
      router.replace('/sales/contract');
      return;
    }
    formData.value = {
      customerOrderNo: detail.customerOrderNo || '',
      orderNo: detail.orderNo || '',
      customerName: detail.customerName || '',
      deliveryDate: detail.deliveryDate ? detail.deliveryDate.split('T')[0] : '',
      orderType: detail.orderType || '',
      saler: detail.saler || '',
      spec: detail.spec || '',
      greyFabricOrigin: detail.greyFabricOrigin || '',
      greyFabricWeight: detail.greyFabricWeight || '',
      finishedWeight: detail.finishedWeight || '',
      greyInputQty: detail.greyInputQty || '',
      finishedPackageQty: detail.finishedPackageQty || '',
      safetyStandard: detail.safetyStandard || '',
      dyeingProcess: detail.dyeingProcess || '',
      finishedWidth: detail.finishedWidth || '',
      colorLightSource: detail.colorLightSource || '',
      breakingStrength: detail.breakingStrength || '',
      tearStrength: detail.tearStrength || '',
      washFastness: detail.washFastness || '',
      shrinkage: detail.shrinkage || '',
      rubbing: detail.rubbing || '',
      drying: detail.drying || '',
      phValue: detail.phValue || '',
      edgeDiff: detail.edgeDiff || '',
      packageMethod: detail.packageMethod || '',
      paperTubeThickness: detail.paperTubeThickness || '',
      tubeInnerDiameter: detail.tubeInnerDiameter || '',
      plasticFilm: detail.plasticFilm || '',
      packageRollQty: detail.packageRollQty || '',
      markContent: detail.markContent || '',
      markAttachment: detail.markAttachment || '',
      labelInfo: detail.labelInfo || '',
      cutGrade: detail.cutGrade || '',
      remark: detail.remark || '',
      colors: (detail.colors || []).map((c) => ({
        name: c.name || '',
        assessment: c.assessment || '',
        demandQty: c.demandQty || '',
        inputQty: c.inputQty || '',
        preQuotePrice: c.preQuotePrice,
        orderPrice: c.orderPrice,
      })),
    };
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取合同详情失败');
    router.replace('/sales/contract');
  }
}

async function onSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;

  if (!formData.value.colors?.length) {
    MessagePlugin.warning('请至少添加一条颜色明细');
    return;
  }

  try {
    if (isEdit.value) {
      await updateContract(editId.value, formData.value);
      MessagePlugin.success('合同更新成功');
    } else {
      await createContract(formData.value);
      MessagePlugin.success('合同创建成功');
    }
    router.push('/sales/contract');
  } catch (e: any) {
    MessagePlugin.error(e?.message || (isEdit.value ? '更新失败' : '创建失败'));
  }
}

function goBack() {
  router.push('/sales/contract');
}

onMounted(() => {
  loadEditData();
});
</script>

<template>
  <t-card :bordered="false">
    <template #header>
      <t-row justify="space-between" align="middle">
        <span>{{ isEdit ? '编辑合同' : '新建合同' }}</span>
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
      <t-collapse v-model="collapseValue">
        <!-- 基本信息 -->
        <t-collapse-panel value="basic" header="基本信息">
          <t-row :gutter="[16, 16]">
            <t-col :span="6">
              <t-form-item label="客户订单号" name="customerOrderNo">
                <t-input v-model="formData.customerOrderNo" placeholder="请输入客户订单号" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="订单编号" name="orderNo">
                <t-input v-model="formData.orderNo" placeholder="请输入订单编号" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="客户名称" name="customerName">
                <t-input v-model="formData.customerName" placeholder="请输入客户名称" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="交期" name="deliveryDate">
                <t-date-picker v-model="formData.deliveryDate" clearable style="width: 100%" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="订单类型" name="orderType">
                <t-input v-model="formData.orderType" placeholder="请输入订单类型" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="销售员" name="saler">
                <t-input v-model="formData.saler" placeholder="请输入销售员" />
              </t-form-item>
            </t-col>
          </t-row>
        </t-collapse-panel>

        <!-- 产品规格 -->
        <t-collapse-panel value="spec" header="产品规格">
          <t-row :gutter="[16, 16]">
            <t-col :span="6">
              <t-form-item label="规格" name="spec">
                <t-input v-model="formData.spec" placeholder="请输入规格" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="坯布产地" name="greyFabricOrigin">
                <t-input v-model="formData.greyFabricOrigin" placeholder="请输入坯布产地" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="坯布克重" name="greyFabricWeight">
                <t-input v-model="formData.greyFabricWeight" placeholder="请输入坯布克重" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="成品克重" name="finishedWeight">
                <t-input v-model="formData.finishedWeight" placeholder="请输入成品克重" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="投坯数量" name="greyInputQty">
                <t-input v-model="formData.greyInputQty" placeholder="请输入投坯数量" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="成包数量" name="finishedPackageQty">
                <t-input v-model="formData.finishedPackageQty" placeholder="请输入成包数量" />
              </t-form-item>
            </t-col>
          </t-row>
        </t-collapse-panel>

        <!-- 工艺质量 -->
        <t-collapse-panel value="process" header="工艺质量">
          <t-row :gutter="[16, 16]">
            <t-col :span="6">
              <t-form-item label="安全规范" name="safetyStandard">
                <t-input v-model="formData.safetyStandard" placeholder="请输入安全规范" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="印染工艺" name="dyeingProcess">
                <t-input v-model="formData.dyeingProcess" placeholder="请输入印染工艺" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="成品幅宽" name="finishedWidth">
                <t-input v-model="formData.finishedWidth" placeholder="请输入成品幅宽" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="对色光源" name="colorLightSource">
                <t-input v-model="formData.colorLightSource" placeholder="请输入对色光源" />
              </t-form-item>
            </t-col>
          </t-row>
        </t-collapse-panel>

        <!-- 物理指标 -->
        <t-collapse-panel value="physical" header="物理指标">
          <t-row :gutter="[16, 16]">
            <t-col :span="6">
              <t-form-item label="断裂强力" name="breakingStrength">
                <t-input v-model="formData.breakingStrength" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="撕破强力" name="tearStrength">
                <t-input v-model="formData.tearStrength" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="皂洗牢度" name="washFastness">
                <t-input v-model="formData.washFastness" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="缩水" name="shrinkage">
                <t-input v-model="formData.shrinkage" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="摩擦" name="rubbing">
                <t-input v-model="formData.rubbing" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="烘干" name="drying">
                <t-input v-model="formData.drying" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="PH值" name="phValue">
                <t-input v-model="formData.phValue" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="边中差" name="edgeDiff">
                <t-input v-model="formData.edgeDiff" placeholder="请输入" />
              </t-form-item>
            </t-col>
          </t-row>
        </t-collapse-panel>

        <!-- 包装信息 -->
        <t-collapse-panel value="package" header="包装信息">
          <t-row :gutter="[16, 16]">
            <t-col :span="6">
              <t-form-item label="包装方式" name="packageMethod">
                <t-input v-model="formData.packageMethod" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="纸管厚度" name="paperTubeThickness">
                <t-input v-model="formData.paperTubeThickness" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="管内直径" name="tubeInnerDiameter">
                <t-input v-model="formData.tubeInnerDiameter" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="塑料薄膜" name="plasticFilm">
                <t-input v-model="formData.plasticFilm" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="成包卷数量" name="packageRollQty">
                <t-input v-model="formData.packageRollQty" placeholder="请输入" />
              </t-form-item>
            </t-col>
          </t-row>
        </t-collapse-panel>

        <!-- 唛头标签 -->
        <t-collapse-panel value="mark" header="唛头标签">
          <t-row :gutter="[16, 16]">
            <t-col :span="6">
              <t-form-item label="唛头内容" name="markContent">
                <t-input v-model="formData.markContent" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="唛头附件" name="markAttachment">
                <t-input v-model="formData.markAttachment" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="标签" name="labelInfo">
                <t-input v-model="formData.labelInfo" placeholder="请输入" />
              </t-form-item>
            </t-col>
            <t-col :span="6">
              <t-form-item label="开剪等级" name="cutGrade">
                <t-input v-model="formData.cutGrade" placeholder="请输入" />
              </t-form-item>
            </t-col>
          </t-row>
        </t-collapse-panel>

        <!-- 颜色明细 -->
        <t-collapse-panel value="colors" header="颜色明细">
          <t-form-item label="">
            <div style="width: 100%">
              <ContractColorForm v-model="formData.colors" />
            </div>
          </t-form-item>
        </t-collapse-panel>
      </t-collapse>

      <!-- Remark -->
      <t-form-item label="备注" name="remark" style="margin-top: 16px">
        <t-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="500" style="max-width: 600px" />
      </t-form-item>

      <t-form-item>
        <t-button theme="primary" type="submit">{{ isEdit ? '保存修改' : '提交' }}</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="goBack">取消</t-button>
      </t-form-item>
    </t-form>
  </t-card>
</template>
