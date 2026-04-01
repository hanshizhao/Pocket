/**
 * 工艺管理 API
 */
import type { PageInfo } from './model/pageModel';
import type {
  ProcessNodeForm,
  ProcessNodeInfo,
  ProcessNodeQuery,
  ProcessGroupForm,
  ProcessGroupInfo,
  ProcessGroupQuery,
} from './model/processModel';
import { request } from '@/utils/request';

// ========== 工艺节点 ==========
const NodeApi = {
  List: '/process-node/list',
  GetById: '/process-node/by-id',
  All: '/process-node/all',
  Create: '/process-node/post',
  Update: '/process-node/put',
  Delete: '/process-node/delete',
};

/** 分页查询工艺节点列表 */
export function getProcessNodeList(params: ProcessNodeQuery) {
  return request.get<PageInfo<ProcessNodeInfo>>({ url: NodeApi.List, params });
}

/** 根据 ID 获取工艺节点 */
export function getProcessNodeById(id: number) {
  return request.get<ProcessNodeInfo>({ url: NodeApi.GetById, params: { id } });
}

/** 获取全部工艺节点（不分页） */
export function getAllProcessNodes() {
  return request.get<ProcessNodeInfo[]>({ url: NodeApi.All });
}

/** 新增工艺节点 */
export function createProcessNode(data: ProcessNodeForm) {
  return request.post({ url: NodeApi.Create, data });
}

/** 编辑工艺节点 */
export function updateProcessNode(data: ProcessNodeForm) {
  return request.put({ url: NodeApi.Update, data });
}

/** 删除工艺节点 */
export function deleteProcessNode(id: number) {
  return request.delete({ url: NodeApi.Delete, params: { id } });
}

// ========== 工艺路线 ==========
const GroupApi = {
  List: '/process-group/list',
  GetById: '/process-group/by-id',
  Create: '/process-group/post',
  Update: '/process-group/put',
  Delete: '/process-group/delete',
};

/** 分页查询工艺路线列表 */
export function getProcessGroupList(params: ProcessGroupQuery) {
  return request.get<PageInfo<ProcessGroupInfo>>({ url: GroupApi.List, params });
}

/** 根据 ID 获取工艺路线 */
export function getProcessGroupById(id: number) {
  return request.get<ProcessGroupInfo>({ url: GroupApi.GetById, params: { id } });
}

/** 新增工艺路线 */
export function createProcessGroup(data: ProcessGroupForm) {
  return request.post({ url: GroupApi.Create, data });
}

/** 编辑工艺路线 */
export function updateProcessGroup(data: ProcessGroupForm) {
  return request.put({ url: GroupApi.Update, data });
}

/** 删除工艺路线 */
export function deleteProcessGroup(id: number) {
  return request.delete({ url: GroupApi.Delete, params: { id } });
}
