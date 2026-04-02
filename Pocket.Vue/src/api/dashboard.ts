/**
 * 数据报表看板 API
 */
import type { PageInfo } from './model/pageModel';
import type {
  ConsumptionSummary,
  ConsumptionDetailRow,
  DashboardDetailQuery,
  DashboardSummaryQuery,
  ProductionSummary,
  ProductionDetailRow,
  SalesSummary,
  SalesDetailRow,
} from './model/dashboardModel';
import type { CostDetailInfo } from './model/consumptionModel';
import { request } from '@/utils/request';

const Api = {
  SalesSummary: '/dashboard/sales-summary',
  ProductionSummary: '/dashboard/production-summary',
  ConsumptionSummary: '/dashboard/consumption-summary',
  SalesDetail: '/dashboard/sales-detail',
  ProductionDetail: '/dashboard/production-detail',
  ConsumptionDetail: '/dashboard/consumption-detail',
  CostBreakdown: '/dashboard/cost-breakdown',
};

/** 获取销售汇总 */
export function getSalesSummary(params?: DashboardSummaryQuery) {
  return request.get<SalesSummary>({ url: Api.SalesSummary, params });
}

/** 获取生产汇总 */
export function getProductionSummary(params?: DashboardSummaryQuery) {
  return request.get<ProductionSummary>({ url: Api.ProductionSummary, params });
}

/** 获取消耗汇总 */
export function getConsumptionSummary(params?: DashboardSummaryQuery) {
  return request.get<ConsumptionSummary>({ url: Api.ConsumptionSummary, params });
}

/** 获取销售明细 */
export function getSalesDetail(params: DashboardDetailQuery) {
  return request.get<PageInfo<SalesDetailRow>>({ url: Api.SalesDetail, params });
}

/** 获取生产明细 */
export function getProductionDetail(params: DashboardDetailQuery) {
  return request.get<PageInfo<ProductionDetailRow>>({ url: Api.ProductionDetail, params });
}

/** 获取消耗明细 */
export function getConsumptionDetail(params: DashboardDetailQuery) {
  return request.get<PageInfo<ConsumptionDetailRow>>({ url: Api.ConsumptionDetail, params });
}

/** 获取成本构成 */
export function getCostBreakdown(colorId: number) {
  return request.get<CostDetailInfo>({ url: Api.CostBreakdown, params: { colorId } });
}
