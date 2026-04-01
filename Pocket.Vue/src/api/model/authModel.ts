/**
 * 认证模块类型定义
 */

/**
 * 登录请求参数
 */
export interface LoginData {
  username: string;
  password: string;
}

/**
 * 登录响应
 */
export interface LoginRes {
  /** JWT Token */
  token: string;
  /** 用户 ID */
  userId: number;
  /** 用户名 */
  username: string;
  /** 真实姓名 */
  realName: string;
  /** 部门 */
  department: string;
  /** 角色编码 */
  roleCode: string;
}
