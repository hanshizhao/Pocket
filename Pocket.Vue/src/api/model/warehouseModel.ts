import type { PageQuery } from './pageModel';

/** 质检入库记录（列表/详情） */
export interface WarehouseEntryInfo {
  id: number;
  contractId: number;
  orderNo: string;
  colorId: number;
  colorName: string;
  rollFirstGrade: number;
  rollCount: number;
  gradedProduct: number | null;
  separateFabric: number | null;
  rework: string | null;
  internalTransfer: number | null;
  millDowngrade: number | null;
  edgeFabric: number | null;
  pendingRedye: number | null;
  redyeReason: string | null;
  gradeReason: string | null;
  operatorName: string;
  entryDate: string;
  createdTime: string;
}

/** 质检入库查询参数 */
export interface WarehouseEntryQuery extends PageQuery {
  startDate?: string;
  endDate?: string;
  contractId?: number;
}

/** 质检入库录入表单 */
export interface WarehouseEntryForm {
  contractId: number;
  colorId: number;
  rollFirstGrade: number;
  rollCount: number;
  gradedProduct?: number | null;
  separateFabric?: number | null;
  rework?: string | null;
  internalTransfer?: number | null;
  millDowngrade?: number | null;
  edgeFabric?: number | null;
  pendingRedye?: number | null;
  redyeReason?: string | null;
  gradeReason?: string | null;
  entryDate?: string | null;
}

/** 每日入库汇总报告 */
export interface DailyReportInfo {
  date: string;
  entries: WarehouseEntryInfo[];
  totalFirstGrade: number;
  totalGraded: number;
}
