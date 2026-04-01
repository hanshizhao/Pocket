import type { defineComponent } from 'vue';

import type { RouteMeta } from '@/types/interface';

export interface MenuListResult {
  list: Array<RouteItem>;
}

export type Component<T = any> =
  | ReturnType<typeof defineComponent>
  | (() => Promise<typeof import('*.vue')>)
  | (() => Promise<T>);

export interface RouteItem {
  path: string;
  name: string;
  component?: Component | string;
  components?: Component;
  redirect?: string;
  meta: RouteMeta;
  children?: Array<RouteItem>;
}

/**
 * 后端权限输出（树形结构）
 * 对应后端 PermissionOutput
 */
export interface PermissionOutput {
  id: number;
  parentId: number | null;
  name: string;
  code: string;
  type: number;
  path: string;
  icon: string;
  sort: number;
  children: PermissionOutput[];
}
