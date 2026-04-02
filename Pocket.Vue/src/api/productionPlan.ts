/**
 * 生产计划 API
 */
import type { PageInfo } from './model/pageModel';
import type {
  UnscheduledColorInfo,
  ProductionPlanInfo,
  ProductionPlanQuery,
  ProductionPlanForm,
} from './model/productionPlanModel';
import { request } from '@/utils/request';

const Api = {
  UnscheduledColors: '/production-plan/unscheduled-colors',
  Create: '/production-plan/post',
  List: '/production-plan/list',
  Delete: '/production-plan/delete',
};

/** 获取未排产颜色列表 */
export function getUnscheduledColors() {
  return request.get<UnscheduledColorInfo[]>({ url: Api.UnscheduledColors });
}

/** 批量创建生产计划 */
export function createProductionPlan(data: ProductionPlanForm) {
  return request.post<number[]>({ url: Api.Create, data });
}

/** 分页查询生产计划列表 */
export function getProductionPlanList(params: ProductionPlanQuery) {
  return request.get<PageInfo<ProductionPlanInfo>>({ url: Api.List, params });
}

/** 取消生产计划 */
export function deleteProductionPlan(id: number) {
  return request.delete({ url: Api.Delete, params: { id } });
}
