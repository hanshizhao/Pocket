import type { PageQuery } from './pageModel';

/** 物料消耗记录（列表/详情） */
export interface ConsumptionInfo {
  id: number;
  colorId: number;
  materialId: number;
  materialName: string;
  materialPrice: number;
  consumedQty: number;
  operatorName: string;
  createdTime: string;
}

/** 物料消耗查询参数 */
export interface ConsumptionQuery extends PageQuery {
  colorId?: number;
}

/** 物料消耗批量录入表单 */
export interface ConsumptionForm {
  colorId: number;
  items: ConsumptionFormItem[];
}

/** 单条物料消耗项 */
export interface ConsumptionFormItem {
  materialId: number;
  consumedQty: number;
  materialPrice?: number | null;
}

/** 物料消耗单条更新表单（PUT） */
export interface ConsumptionUpdateForm {
  materialId: number;
  consumedQty: number;
  materialPrice?: number | null;
}

/** 成本明细 */
export interface CostDetailInfo {
  colorId: number;
  totalCost: number;
  items: CostDetailItem[];
}

/** 成本明细项 */
export interface CostDetailItem {
  materialName: string;
  consumedQty: number;
  unitPrice: number;
  subtotal: number;
}

/** 物料消耗表单展示项（含物料名称用于显示） */
export interface ConsumptionFormDisplayItem extends ConsumptionFormItem {
  materialName?: string;
}
