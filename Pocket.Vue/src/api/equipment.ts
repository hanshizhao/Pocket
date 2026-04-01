/**
 * 机台管理 API
 */
import type { PageInfo } from './model/pageModel';
import type { EquipmentForm, EquipmentInfo, EquipmentQuery } from './model/equipmentModel';
import { request } from '@/utils/request';

const Api = {
  List: '/equipment/list',
  GetById: '/equipment/by-id',
  All: '/equipment/all',
  Create: '/equipment/post',
  Update: '/equipment/put',
  Delete: '/equipment/delete',
};

/** 分页查询机台列表 */
export function getEquipmentList(params: EquipmentQuery) {
  return request.get<PageInfo<EquipmentInfo>>({ url: Api.List, params });
}

/** 根据 ID 获取机台 */
export function getEquipmentById(id: number) {
  return request.get<EquipmentInfo>({ url: Api.GetById, params: { id } });
}

/** 获取全部机台（不分页） */
export function getAllEquipments() {
  return request.get<EquipmentInfo[]>({ url: Api.All });
}

/** 新增机台 */
export function createEquipment(data: EquipmentForm) {
  return request.post({ url: Api.Create, data });
}

/** 编辑机台 */
export function updateEquipment(data: EquipmentForm) {
  return request.put({ url: Api.Update, data });
}

/** 删除机台 */
export function deleteEquipment(id: number) {
  return request.delete({ url: Api.Delete, params: { id } });
}
