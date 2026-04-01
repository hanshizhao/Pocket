/**
 * 用户管理 API
 */
import type { PageInfo } from './model/pageModel';
import type { UserForm, UserInfo, UserQuery, ResetPasswordForm } from './model/userModel';
import { request } from '@/utils/request';

const Api = {
  List: '/user/list',
  GetById: '/user/by-id',
  Create: '/user/post',
  Update: '/user/put',
  Delete: '/user/delete',
  ResetPassword: '/user/reset-password',
};

/** 分页查询用户列表 */
export function getUserList(params: UserQuery) {
  return request.get<PageInfo<UserInfo>>({ url: Api.List, params });
}

/** 根据 ID 获取用户 */
export function getUserById(id: number) {
  return request.get<UserInfo>({ url: Api.GetById, params: { id } });
}

/** 新增用户 */
export function createUser(data: UserForm) {
  return request.post({ url: Api.Create, data });
}

/** 编辑用户 */
export function updateUser(data: UserForm) {
  return request.put({ url: Api.Update, data });
}

/** 删除用户 */
export function deleteUser(id: number) {
  return request.delete({ url: `${Api.Delete}?id=${id}` });
}

/** 重置密码 */
export function resetPassword(data: ResetPasswordForm) {
  return request.put({ url: Api.ResetPassword, data });
}
