import type { PageQuery } from './pageModel';

/** 未排产颜色信息 */
export interface UnscheduledColorInfo {
  contractId: number;
  colorId: number;
  customerName: string;
  orderNo: string;
  spec: string;
  colorName: string;
  demandQty: string | null;
}

/** 生产计划信息（列表） */
export interface ProductionPlanInfo {
  id: number;
  planDate: string;
  contractId: number;
  colorId: number;
  customerName: string;
  orderNo: string;
  spec: string;
  colorName: string;
  demandQty: number | null;
  inputQty: number;
  remark: string;
}

/** 生产计划查询参数 */
export interface ProductionPlanQuery extends PageQuery {
  planDate?: string;
}

/** 生产计划明细输入 */
export interface ProductionPlanItemInput {
  colorId: number;
  inputQty: number;
  remark: string;
}

/** 生产计划创建表单 */
export interface ProductionPlanForm {
  planDate: string;
  items: ProductionPlanItemInput[];
}
