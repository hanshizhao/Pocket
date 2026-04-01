import { defineStore } from 'pinia';

import { login as loginApi } from '@/api/auth';
import type { LoginRes } from '@/api/model/authModel';
import { usePermissionStore } from '@/store';
import type { UserInfo } from '@/types/interface';

const InitUserInfo: UserInfo = {
  name: '',
  roles: [],
};

export const useUserStore = defineStore('user', {
  state: () => ({
    token: '',
    userInfo: { ...InitUserInfo },
  }),
  getters: {
    roles: (state) => {
      return state.userInfo?.roles;
    },
  },
  actions: {
    /**
     * 用户登录
     * @param loginData 登录表单数据 { account, password } - account 映射到后端 username
     */
    async login(loginData: Record<string, unknown>) {
      const { account, password } = loginData as { account: string; password: string };

      const res = await loginApi({ username: account, password });

      // 后端 [NonUnify] 接口返回原始 LoginOutput，无 succeeded/data 包装
      const loginRes = res as LoginRes;

      this.token = loginRes.token;

      // 存储用户信息到 store
      this.userInfo = {
        name: loginRes.realName || loginRes.username,
        roles: [loginRes.roleCode],
      };

      return loginRes;
    },

    async getUserInfo() {
      // 如果没有 token，直接返回
      if (!this.token) {
        return;
      }

      // TODO: 实现获取用户信息 API
      // const res = await getCurrentUser();
      // this.userInfo = { name: res.realName, roles: [res.roleCode] };
    },

    async logout() {
      this.token = '';
      this.userInfo = { ...InitUserInfo };
    },
  },
  persist: {
    afterRestore: () => {
      const permissionStore = usePermissionStore();
      permissionStore.initRoutes();
    },
    key: 'user',
    paths: ['token'],
  },
});
