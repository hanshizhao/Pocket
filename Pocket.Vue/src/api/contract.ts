/**
 * 合同管理 API
 */
import type { PageInfo } from './model/pageModel';
import type {
  ContractInfo,
  ContractQuery,
  ContractForm,
  ContractApproveInput,
} from './model/contractModel';
import { request } from '@/utils/request';

const Api = {
  List: '/contract/list',
  GetById: '/contract/by-id',
  Create: '/contract/post',
  Update: '/contract/put',
  Delete: '/contract/delete',
  ImportFromOffer: '/contract/import-offer/',
  SalesApprove: '/contract/sales-approve',
  ChiefApprove: '/contract/chief-approve',
  ProductionApprove: '/contract/production-approve',
};

/** 分页查询合同列表 */
export function getContractList(params: ContractQuery) {
  return request.get<PageInfo<ContractInfo>>({ url: Api.List, params });
}

/** 根据 ID 获取合同详情 */
export function getContractById(id: number) {
  return request.get<ContractInfo>({ url: Api.GetById, params: { id } });
}

/** 创建合同 */
export function createContract(data: ContractForm) {
  return request.post<number>({ url: Api.Create, data });
}

/** 更新合同 */
export function updateContract(id: number, data: ContractForm) {
  return request.put({ url: Api.Update, params: { id }, data });
}

/** 删除合同 */
export function deleteContract(id: number) {
  return request.delete({ url: Api.Delete, params: { id } });
}

/** 从报价单导入创建合同 */
export function importFromOffer(offerId: number) {
  return request.post<number>({ url: `${Api.ImportFromOffer}${offerId}` });
}

/** 销售审核 */
export function salesApprove(data: ContractApproveInput) {
  return request.put({ url: Api.SalesApprove, data });
}

/** 总工审核 */
export function chiefApprove(data: ContractApproveInput) {
  return request.put({ url: Api.ChiefApprove, data });
}

/** 生产审核 */
export function productionApprove(data: ContractApproveInput) {
  return request.put({ url: Api.ProductionApprove, data });
}
