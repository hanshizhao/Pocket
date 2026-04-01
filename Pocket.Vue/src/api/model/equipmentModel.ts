import type { PageQuery } from './pageModel';

/** 机台信息（列表/详情） */
export interface EquipmentInfo {
  id: number;
  code: string;
  name: string;
  remark: string;
  createdTime: string;
}

/** 机台查询参数（继承通用分页） */
export interface EquipmentQuery extends PageQuery {
  keyword?: string;
}

/** 机台新增/编辑表单 */
export interface EquipmentForm {
  id?: number | null;
  code: string;
  name: string;
  remark?: string;
}
