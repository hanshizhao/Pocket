/**
 * 报价管理 API
 */
import type { PageInfo } from './model/pageModel';
import type {
  OfferInfo,
  OfferQuery,
  OfferCreateForm,
  OfferPriceForm,
  OfferReviewForm,
} from './model/offerModel';
import { request } from '@/utils/request';

const Api = {
  List: '/offer/list',
  GetById: '/offer/by-id',
  Create: '/offer/post',
  LabPrice: '/offer/lab-price',
  SalerPrice: '/offer/saler-price',
  TechReview: '/offer/tech-review',
  SalerReview: '/offer/saler-review',
  BossReview: '/offer/boss-review',
};

/** 分页查询报价单列表 */
export function getOfferList(params: OfferQuery) {
  return request.get<PageInfo<OfferInfo>>({ url: Api.List, params });
}

/** 根据 ID 获取报价单详情 */
export function getOfferById(id: number) {
  return request.get<OfferInfo>({ url: Api.GetById, params: { id } });
}

/** 创建报价单 */
export function createOffer(data: OfferCreateForm) {
  return request.post<number>({ url: Api.Create, data });
}

/** 化验室报价 */
export function labPrice(data: OfferPriceForm) {
  return request.put({ url: Api.LabPrice, data });
}

/** 销售报价 */
export function salerPrice(data: OfferPriceForm) {
  return request.put({ url: Api.SalerPrice, data });
}

/** 技术审核 */
export function techReview(data: OfferReviewForm) {
  return request.put({ url: Api.TechReview, data });
}

/** 销售审核 */
export function salerReview(data: OfferReviewForm) {
  return request.put({ url: Api.SalerReview, data });
}

/** 总经理审核 */
export function bossReview(data: OfferReviewForm) {
  return request.put({ url: Api.BossReview, data });
}
