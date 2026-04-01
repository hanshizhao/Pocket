/**
 * 认证 API
 */
import { request } from '@/utils/request';

import type { LoginData, LoginRes } from './model/authModel';

const Api = {
  Login: '/auth/login',
  GetCurrentUser: '/auth/get-current-user',
};

/**
 * 用户登录
 * 注意：后端 Login 接口标记了 [NonUnify]，返回原始 LoginOutput 对象，无 succeeded/data 包装
 */
export function login(data: LoginData) {
  return request.post<LoginRes>(
    { url: Api.Login, data },
    { isTransformResponse: false },
  );
}

/**
 * 获取当前登录用户信息
 */
export function getCurrentUser() {
  return request.get<LoginRes>({
    url: Api.GetCurrentUser,
  });
}
