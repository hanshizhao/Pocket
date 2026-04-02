/**
 * 质检入库 API
 */
import type { PageInfo } from './model/pageModel';
import type { WarehouseEntryForm, WarehouseEntryInfo, WarehouseEntryQuery, DailyReportInfo } from './model/warehouseModel';
import { request } from '@/utils/request';

const Api = {
  List: '/warehouse/list',
  GetById: '/warehouse/get-by-id',
  Create: '/warehouse/post',
  Update: '/warehouse/put',
  Delete: '/warehouse/delete',
  DailyReport: '/warehouse/daily-report',
};

/** 分页查询质检入库列表 */
export function getWarehouseList(params: WarehouseEntryQuery) {
  return request.get<PageInfo<WarehouseEntryInfo>>({ url: Api.List, params });
}

/** 根据 ID 获取质检入库记录 */
export function getWarehouseById(id: number) {
  return request.get<WarehouseEntryInfo>({ url: Api.GetById, params: { id } });
}

/** 新增质检入库记录 */
export function createWarehouseEntry(data: WarehouseEntryForm) {
  return request.post<number>({ url: Api.Create, data });
}

/** 编辑质检入库记录 */
export function updateWarehouseEntry(id: number, data: WarehouseEntryForm) {
  return request.put({ url: Api.Update, params: { id }, data });
}

/** 删除质检入库记录 */
export function deleteWarehouseEntry(id: number) {
  return request.delete({ url: Api.Delete, params: { id } });
}

/** 获取每日入库汇总报告 */
export function getDailyReport(params?: { startDate?: string; endDate?: string }) {
  return request.get<DailyReportInfo[]>({ url: Api.DailyReport, params });
}
