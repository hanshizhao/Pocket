import type { PageQuery } from './pageModel';

/** 用户信息（列表/详情） */
export interface UserInfo {
  id: number;
  username: string;
  realName: string;
  phone: string;
  department: string;
  roleId: number | null;
  roleName: string;
  status: number;
  createdTime: string;
}

/** 用户查询参数（继承通用分页） */
export interface UserQuery extends PageQuery {
  username?: string;
  realName?: string;
  department?: string;
  status?: number | null;
}

/** 用户新增/编辑表单 */
export interface UserForm {
  id?: number | null;
  username: string;
  password?: string;
  realName: string;
  phone?: string;
  department?: string;
  roleId?: number | null;
  status: number;
}

/** 重置密码表单 */
export interface ResetPasswordForm {
  id: number;
  newPassword: string;
}
