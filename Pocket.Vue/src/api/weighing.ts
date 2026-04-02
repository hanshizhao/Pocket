/**
 * 称料管理 API
 */
import type { PageInfo } from './model/pageModel';
import type {
  WeighingRecordInfo,
  WeighingRecordQuery,
  WeighingTaskInfo,
  WeighingTaskForm,
} from './model/weighingModel';
import { request } from '@/utils/request';

const Api = {
  Generate: '/weighing/generate',
  UpdateStatus: '/weighing/update-status',
  List: '/weighing/list',
  GetById: '/weighing/by-id',
  Task: '/weighing/task',
  RecentTasks: '/weighing/recent-tasks',
  PrintData: '/weighing/print-data',
};

/** 从处方生成称料单 */
export function generateWeighingRecord(formulaId: number) {
  return request.post<number>({ url: `${Api.Generate}/${formulaId}` });
}

/** 更新称料单状态 */
export function updateWeighingStatus(id: number, status: number) {
  return request.put({ url: Api.UpdateStatus, data: { id, status } });
}

/** 分页查询称料记录列表 */
export function getWeighingRecordList(params: WeighingRecordQuery) {
  return request.get<PageInfo<WeighingRecordInfo>>({ url: Api.List, params });
}

/** 根据 ID 获取称料记录详情 */
export function getWeighingRecordById(id: number) {
  return request.get<WeighingRecordInfo>({ url: Api.GetById, params: { id } });
}

/** 创建助剂称量任务 */
export function createWeighingTask(data: WeighingTaskForm) {
  return request.post<number>({ url: Api.Task, data });
}

/** 获取最近工单列表 */
export function getRecentTasks(count: number = 15) {
  return request.get<WeighingTaskInfo[]>({ url: Api.RecentTasks, params: { count } });
}

/** 获取打印数据 */
export function getWeighingPrintData(id: number) {
  return request.get<WeighingTaskInfo>({ url: Api.PrintData, params: { id } });
}
