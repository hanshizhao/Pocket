/**
 * 物料消耗 API
 */
import type { PageInfo } from './model/pageModel';
import type { ConsumptionForm, ConsumptionInfo, ConsumptionQuery, ConsumptionUpdateForm, CostDetailInfo } from './model/consumptionModel';
import { request } from '@/utils/request';

const Api = {
  List: '/consumption/list',
  Create: '/consumption/post',
  Update: '/consumption/put',
  Delete: '/consumption/delete',
  CostDetail: '/consumption/cost-detail',
  Recalculate: '/consumption/recalculate',
};

/** 分页查询物料消耗列表 */
export function getConsumptionList(params: ConsumptionQuery) {
  return request.get<PageInfo<ConsumptionInfo>>({ url: Api.List, params });
}

/** 批量录入物料消耗 */
export function createConsumption(data: ConsumptionForm) {
  return request.post({ url: Api.Create, data });
}

/** 更新单条物料消耗记录 */
export function updateConsumption(id: number, data: ConsumptionUpdateForm) {
  return request.put({ url: Api.Update, params: { id }, data });
}

/** 删除物料消耗记录 */
export function deleteConsumption(id: number) {
  return request.delete({ url: Api.Delete, params: { id } });
}

/** 获取成本明细 */
export function getCostDetail(colorId: number) {
  return request.get<CostDetailInfo>({ url: Api.CostDetail, params: { colorId } });
}

/** 重新核算成本 */
export function recalculateCost(colorId: number) {
  return request.post({ url: Api.Recalculate, params: { colorId } });
}
