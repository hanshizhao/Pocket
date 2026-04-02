import { defineStore } from 'pinia';
import type { RouteRecordRaw } from 'vue-router';

import type { RouteItem } from '@/api/model/permissionModel';
import { getTree as getPermissionTree } from '@/api/permission';
import router, { fixedRouterList, homepageRouterList } from '@/router';
import { store } from '@/store';
import { transformObjectToRoute } from '@/utils/route';

/**
 * 将后端 Permission 树转换为 RouteItem 格式
 * 后端 PermissionOutput: Id, ParentId, Name, Code, Type, Path, Icon, Sort, Children
 * Type 层级: 1=目录(LAYOUT) 2=菜单(页面) 3=按钮(过滤)
 * 前端 RouteItem: path, name, component, redirect, meta, children
 */
function convertPermissionToRoute(permissions: any[]): RouteItem[] {
  return permissions.map((perm) => {
    // 按钮类型（type === 3）不作为路由
    if (perm.type === 3) {
      return null;
    }

    const routeItem: RouteItem = {
      path: perm.path || `/${perm.code.toLowerCase()}`,
      name: perm.code,
      component: perm.type === 1 ? 'LAYOUT' : perm.path?.replace(/^\//, ''),
      meta: {
        title: typeof perm.name === 'object' ? perm.name : { zh: perm.name, en: perm.name },
        icon: perm.icon || undefined,
        orderNo: perm.sort,
      },
      children: perm.children?.length > 0 ? convertPermissionToRoute(perm.children) : undefined,
    };

    return routeItem;
  }).filter(Boolean) as RouteItem[];
}

export const usePermissionStore = defineStore('permission', {
  state: () => ({
    whiteListRouters: ['/login'],
    routers: [],
    removeRoutes: [],
    asyncRoutes: [],
    isRoutesBuilt: false,
  }),
  actions: {
    async initRoutes() {
      const accessedRouters = this.asyncRoutes;

      // 在菜单展示全部路由
      this.routers = [...homepageRouterList, ...accessedRouters, ...fixedRouterList];
      // 在菜单只展示动态路由和首页
      // this.routers = [...homepageRouterList, ...accessedRouters];
      // 在菜单只展示动态路由
      // this.routers = [...accessedRouters];
    },
    /**
     * 从后端获取权限树并构建前端路由
     * 后端 API: GET /api/permission/tree
     * 返回 PermissionOutput[] 树形结构
     */
    async buildAsyncRoutes() {
      try {
        // 从后端获取权限树
        const permissionTree = await getPermissionTree();

        // 转换为前端路由格式
        let routeItems = convertPermissionToRoute(permissionTree);

        // 去重：跳过已在 fixedRouterList 中静态定义的路由（如系统管理）
        const fixedPaths = new Set(
          fixedRouterList.map((r: RouteRecordRaw) => r.path),
        );
        routeItems = routeItems.filter((r) => !fixedPaths.has(r.path));

        // 使用 transformObjectToRoute 处理路由组件
        this.asyncRoutes = routeItems.length > 0 ? transformObjectToRoute(routeItems) : [];
        this.isRoutesBuilt = true;
        await this.initRoutes();
        return this.asyncRoutes;
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        throw new Error(`构建路由失败: ${msg}`, { cause: error });
      }
    },
    async restoreRoutes() {
      // 不需要在此额外调用initRoutes更新侧边导肮内容，在登录后asyncRoutes为空会调用
      this.asyncRoutes.forEach((item: RouteRecordRaw) => {
        if (item.name) {
          router.removeRoute(item.name);
        }
      });
      this.asyncRoutes = [];
      this.isRoutesBuilt = false;
    },
  },
});

export function getPermissionStore() {
  return usePermissionStore(store);
}
