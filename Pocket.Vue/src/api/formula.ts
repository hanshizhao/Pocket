/**
 * 处方管理 API
 */
import type { PageInfo } from './model/pageModel';
import type {
  FormulaInfo,
  FormulaQuery,
  FormulaForm,
  ProcessExecutionSheetForm,
} from './model/formulaModel';
import { request } from '@/utils/request';

const Api = {
  List: '/formula/list',
  GetById: '/formula/by-id',
  Create: '/formula/post',
  Update: '/formula/put',
  Delete: '/formula/delete',
  Import: '/formula/import/',
  Complete: '/formula/complete',
  Use: '/formula/use',
  ExecutionSheet: '/formula/execution-sheet',
};

/** 分页查询处方列表 */
export function getFormulaList(params: FormulaQuery) {
  return request.get<PageInfo<FormulaInfo>>({ url: Api.List, params });
}

/** 根据 ID 获取处方详情 */
export function getFormulaById(id: number) {
  return request.get<FormulaInfo>({ url: Api.GetById, params: { id } });
}

/** 创建处方 */
export function createFormula(data: FormulaForm) {
  return request.post<number>({ url: Api.Create, data });
}

/** 更新处方 */
export function updateFormula(id: number, data: FormulaForm) {
  return request.put({ url: Api.Update, params: { id }, data });
}

/** 删除处方 */
export function deleteFormula(id: number) {
  return request.delete({ url: Api.Delete, params: { id } });
}

/** 从已有处方导入模板 */
export function importFormula(sourceId: number, targetColorId: number) {
  return request.post<number>({ url: `${Api.Import}${sourceId}`, params: { targetColorId } });
}

/** 标记完成 */
export function completeFormula(id: number) {
  return request.put({ url: Api.Complete, params: { id } });
}

/** 投入生产 */
export function useFormula(id: number) {
  return request.put({ url: Api.Use, params: { id } });
}

/** 保存工艺执行单 */
export function saveExecutionSheet(formulaId: number, data: ProcessExecutionSheetForm) {
  return request.put({ url: Api.ExecutionSheet, params: { formulaId }, data });
}
