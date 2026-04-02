import { ref } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import type { PrimaryTableCol } from 'tdesign-vue-next';
import { getContractList } from '@/api/contract';
import type { ContractInfo, ContractColorInfo } from '@/api/model/contractModel';

export interface SelectedColorBase {
  contractId: number;
  colorId: number;
  colorName: string;
  orderNo: string;
  customer: string;
  [key: string]: any;
}

export function useColorSelector<T extends SelectedColorBase = SelectedColorBase>() {
  const colorDialogVisible = ref(false);
  const contractList = ref<ContractInfo[]>([]);
  const contractLoading = ref(false);
  const selectedColor = ref<T | null>(null);

  const contractColumns: PrimaryTableCol[] = [
    { colKey: 'orderNo', title: '订单号', width: 140 },
    { colKey: 'customerName', title: '客户', width: 120 },
    { colKey: 'op', title: '色位', width: 300 },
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

  function selectColor(contract: ContractInfo, color: ContractColorInfo, extra?: Record<string, any>) {
    selectedColor.value = {
      contractId: contract.id,
      colorId: color.id,
      colorName: color.name,
      orderNo: contract.orderNo,
      customer: contract.customerName,
      ...extra,
    } as T;
    colorDialogVisible.value = false;
  }

  function clearColor() {
    selectedColor.value = null;
  }

  return {
    colorDialogVisible,
    contractList,
    contractLoading,
    contractColumns,
    selectedColor,
    loadContracts,
    openColorDialog,
    selectColor,
    clearColor,
  };
}
