/**
 * 权限 API
 */
import type { PermissionOutput } from './model/permissionModel';
import { request } from '@/utils/request';

const Api = {
  /** 获取权限树 */
  Tree: '/permission/tree',
  /** 获取当前用户权限编码列表 */
  UserCodes: '/permission/user-codes',
};

/**
 * 获取权限树
 * 后端 GET /api/permission/tree 返回 Furion 统一响应 { succeeded, data: PermissionOutput[] }
 */
export function getTree() {
  return request.get<PermissionOutput[]>({
    url: Api.Tree,
  });
}

/**
 * 获取当前用户的权限编码列表
 * 后端 GET /api/permission/user-codes 返回 Furion 统一响应 { succeeded, data: string[] }
 */
export function getUserCodes() {
  return request.get<string[]>({
    url: Api.UserCodes,
  });
}
