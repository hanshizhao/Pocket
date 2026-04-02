import type { PageQuery } from './pageModel';

/** 报价单状态 */
export const OFFER_STATUS = [
  { label: '待化验室报价', value: 0 },
  { label: '待销售报价', value: 1 },
  { label: '待技术审核', value: 2 },
  { label: '待销售审核', value: 3 },
  { label: '待总经理审核', value: 4 },
  { label: '已完成', value: 5 },
] as const;

/** 报价单颜色明细（列表/详情） */
export interface OfferItemInfo {
  id: number;
  offerId: number;
  colorName: string;
  colorSpec: string;
  colorQuantity: string;
  colorExample: string;
  labPrice: number | null;
  salerPrice: number | null;
}

/** 报价单退审记录 */
export interface OfferCommentInfo {
  id: number;
  type: number;
  typeText: string;
  content: string;
  userId: number | null;
  userName: string;
  createdTime: string;
}

/** 报价单信息（列表/详情） */
export interface OfferInfo {
  id: number;
  orderNo: string;
  customerName: string;
  breadth: string;
  lightSource: string;
  remark: string;
  status: number;
  statusText: string;
  labPriceUserId: number | null;
  labPriceUser: string;
  labPriceTime: string | null;
  salerPriceUserId: number | null;
  salerPriceUser: string;
  salerPriceTime: string | null;
  techReviewUserId: number | null;
  techReviewUser: string;
  techReviewTime: string | null;
  salerReviewUserId: number | null;
  salerReviewUser: string;
  salerReviewTime: string | null;
  bossReviewUserId: number | null;
  bossReviewUser: string;
  bossReviewTime: string | null;
  createdTime: string;
  items: OfferItemInfo[];
  comments: OfferCommentInfo[];
}

/** 报价单查询参数 */
export interface OfferQuery extends PageQuery {
  status?: number;
  keyword?: string;
}

/** 报价单创建表单（含颜色明细） */
export interface OfferCreateForm {
  orderNo: string;
  customerName: string;
  breadth: string;
  lightSource: string;
  remark: string;
  items: OfferItemFormInput[];
}

/** 报价单颜色明细输入 */
export interface OfferItemFormInput {
  colorName: string;
  colorSpec: string;
  colorQuantity: string;
  colorExample: string;
}

/** 报价单报价输入 */
export interface OfferPriceForm {
  offerId: number;
  items: OfferItemPriceInput[];
}

/** 报价单颜色报价输入 */
export interface OfferItemPriceInput {
  itemId: number;
  price: number;
}

/** 报价单审核输入 */
export interface OfferReviewForm {
  offerId: number;
  approved: boolean;
  comment: string;
}
