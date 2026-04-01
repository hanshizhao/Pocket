import type { PageQuery } from './pageModel';

/** 物料类型枚举 */
export const MATERIAL_TYPES = [
  { label: '染料', value: 1 },
  { label: '助剂', value: 2 },
  { label: '化学品', value: 3 },
] as const;

/** 物料信息（列表/详情） */
export interface MaterialInfo {
  id: number;
  type: number;
  code: string;
  name: string;
  origin: string;
  brand: string;
  unit: string;
  unitPrice: number;
  remark: string;
  createdTime: string;
}

/** 物料查询参数（继承通用分页） */
export interface MaterialQuery extends PageQuery {
  keyword?: string;
  type?: number | null;
}

/** 物料新增/编辑表单 */
export interface MaterialForm {
  id?: number | null;
  type: number;
  code: string;
  name: string;
  origin?: string;
  brand?: string;
  unit?: string;
  unitPrice: number;
  remark?: string;
}
