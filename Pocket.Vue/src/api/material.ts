/**
 * 物料管理 API
 */
import type { PageInfo } from './model/pageModel';
import type { MaterialForm, MaterialInfo, MaterialQuery } from './model/materialModel';
import { request } from '@/utils/request';

const Api = {
  List: '/material/list',
  GetById: '/material/by-id',
  All: '/material/all',
  Create: '/material/post',
  Update: '/material/put',
  Delete: '/material/delete',
};

/** 分页查询物料列表 */
export function getMaterialList(params: MaterialQuery) {
  return request.get<PageInfo<MaterialInfo>>({ url: Api.List, params });
}

/** 根据 ID 获取物料 */
export function getMaterialById(id: number) {
  return request.get<MaterialInfo>({ url: Api.GetById, params: { id } });
}

/** 获取全部物料（不分页） */
export function getAllMaterials() {
  return request.get<MaterialInfo[]>({ url: Api.All });
}

/** 新增物料 */
export function createMaterial(data: MaterialForm) {
  return request.post({ url: Api.Create, data });
}

/** 编辑物料 */
export function updateMaterial(data: MaterialForm) {
  return request.put({ url: Api.Update, data });
}

/** 删除物料 */
export function deleteMaterial(id: number) {
  return request.delete({ url: Api.Delete, params: { id } });
}
