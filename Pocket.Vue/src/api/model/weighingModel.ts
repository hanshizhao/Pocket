import type { PageQuery } from './pageModel';

/** 称料状态 */
export const WEIGHING_STATUS = [
  { label: '已发送', value: 0 },
  { label: '已接收', value: 1 },
  { label: '已完成', value: 2 },
  { label: '已终止', value: -1 },
  { label: '已撤回', value: -9 },
] as const;

/** 称料明细信息 */
export interface WeighingDetailInfo {
  id: number;
  documentNo: string;
  materialId: number;
  materialName: string;
  concentration: number;
  plannedQty: number;
  actualQty: number | null;
}

/** 称料记录信息（列表/详情） */
export interface WeighingRecordInfo {
  id: number;
  documentNo: string;
  formulaId: number;
  orderNo: string;
  colorName: string;
  displayQty: number | null;
  actualQty: number;
  operatorName: string;
  status: number;
  statusText: string;
  submitTime: string | null;
  completeTime: string | null;
  details: WeighingDetailInfo[];
}

/** 称料记录查询参数 */
export interface WeighingRecordQuery extends PageQuery {
  status?: number;
  keyword?: string;
}

/** 称料任务信息 */
export interface WeighingTaskInfo {
  id: number;
  workId: string;
  orderNo: string;
  colorId: number;
  colorName: string;
  equipmentName: string;
  planQty: number | null;
  binQuantities: string;
  status: number;
  operatorId: number | null;
  operatorName: string;
  printCount: number;
  submitTime: string | null;
}

/** 称料任务创建表单 */
export interface WeighingTaskForm {
  orderNo: string;
  colorId: number;
  colorName: string;
  equipmentName: string;
  planQty: number | null;
  binQuantities: string;
}
