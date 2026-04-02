<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import type { FormRule, SubmitContext } from 'tdesign-vue-next';

import { createOffer } from '@/api/offer';
import type { OfferCreateForm, OfferItemFormInput } from '@/api/model/offerModel';
import OfferItemForm from './components/OfferItemForm.vue';

const router = useRouter();
const formRef = ref();

const INITIAL_FORM: OfferCreateForm = {
  orderNo: '',
  customerName: '',
  breadth: '',
  lightSource: '',
  remark: '',
  items: [],
};

const formData = ref<OfferCreateForm>({ ...INITIAL_FORM });

const formRules: Record<string, FormRule[]> = {
  orderNo: [{ required: true, message: '请输入订单编号' }],
  customerName: [{ required: true, message: '请输入客户名称' }],
};

async function onSubmit({ validateResult }: SubmitContext) {
  if (validateResult !== true) return;

  if (!formData.value.items?.length) {
    MessagePlugin.warning('请至少添加一条颜色明细');
    return;
  }

  try {
    await createOffer(formData.value);
    MessagePlugin.success('报价单创建成功');
    router.push('/sales/offer');
  } catch (e: any) {
    MessagePlugin.error(e?.message || '创建失败');
  }
}

function goBack() {
  router.push('/sales/offer');
}
</script>

<template>
  <t-card :bordered="false">
    <template #header>
      <t-row justify="space-between" align="middle">
        <span>新建报价</span>
        <t-button theme="default" variant="text" @click="goBack">返回列表</t-button>
      </t-row>
    </template>

    <t-form
      ref="formRef"
      :data="formData"
      :rules="formRules"
      label-width="100px"
      @submit="onSubmit"
    >
      <t-form-item label="订单编号" name="orderNo">
        <t-input v-model="formData.orderNo" placeholder="请输入订单编号" style="max-width: 400px" />
      </t-form-item>
      <t-form-item label="客户名称" name="customerName">
        <t-input v-model="formData.customerName" placeholder="请输入客户名称" style="max-width: 400px" />
      </t-form-item>
      <t-form-item label="幅宽" name="breadth">
        <t-input v-model="formData.breadth" placeholder="请输入幅宽" style="max-width: 400px" />
      </t-form-item>
      <t-form-item label="光源" name="lightSource">
        <t-input v-model="formData.lightSource" placeholder="请输入对色光源" style="max-width: 400px" />
      </t-form-item>
      <t-form-item label="备注" name="remark">
        <t-textarea v-model="formData.remark" placeholder="请输入备注" :maxlength="500" style="max-width: 400px" />
      </t-form-item>
      <t-form-item label="颜色明细">
        <div style="width: 100%">
          <OfferItemForm v-model="formData.items" />
        </div>
      </t-form-item>
      <t-form-item>
        <t-button theme="primary" type="submit">提交</t-button>
        <t-button theme="default" style="margin-left: 8px" @click="goBack">取消</t-button>
      </t-form-item>
    </t-form>
  </t-card>
</template>
