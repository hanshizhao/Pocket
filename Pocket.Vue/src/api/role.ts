/**
 * 角色管理 API
 */
import type { PageInfo, PageQuery } from './model/pageModel';
import type { RoleInfo, RoleForm } from './model/roleModel';
import { request } from '@/utils/request';

const Api = {
  List: '/role/list',
  GetById: '/role/by-id',
  All: '/role/all',
  Create: '/role/post',
  Update: '/role/put',
  Delete: '/role/delete',
  Permissions: '/role/permissions',
};

/** 分页查询角色列表 */
export function getRoleList(params: PageQuery) {
  return request.get<PageInfo<RoleInfo>>({ url: Api.List, params });
}

/** 根据 ID 获取角色 */
export function getRoleById(id: number) {
  return request.get<RoleInfo>({ url: Api.GetById, params: { id } });
}

/** 获取所有角色（不分页） */
export function getAllRoles() {
  return request.get<RoleInfo[]>({ url: Api.All });
}

/** 新增角色 */
export function createRole(data: RoleForm) {
  return request.post({ url: Api.Create, data });
}

/** 编辑角色 */
export function updateRole(data: RoleForm) {
  return request.put({ url: Api.Update, data });
}

/** 删除角色 */
export function deleteRole(id: number) {
  return request.delete({ url: `${Api.Delete}?id=${id}` });
}

/** 获取角色权限 ID 列表 */
export function getRolePermissions(roleId: number) {
  return request.get<number[]>({ url: Api.Permissions, params: { roleId } });
}

/** 设置角色权限 */
export function setRolePermissions(roleId: number, permissionIds: number[]) {
  return request.post({ url: Api.Permissions, params: { roleId }, data: permissionIds });
}
