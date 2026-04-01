import type { PageQuery } from './pageModel';

/** 工艺节点信息（列表/详情） */
export interface ProcessNodeInfo {
  id: number;
  sequence: number;
  code: string;
  name: string;
  remark: string;
  equipmentIds: number[];
  createdTime: string;
}

/** 工艺节点查询参数 */
export interface ProcessNodeQuery extends PageQuery {
  keyword?: string;
}

/** 工艺节点新增/编辑表单 */
export interface ProcessNodeForm {
  id?: number | null;
  sequence: number;
  code: string;
  name: string;
  remark?: string;
  equipmentIds: number[];
}

/** 工艺路线中的节点信息 */
export interface ProcessNodeInGroup {
  nodeId: number;
  nodeName: string;
  sortOrder: number;
}

/** 工艺路线信息（列表/详情） */
export interface ProcessGroupInfo {
  id: number;
  code: string;
  name: string;
  remark: string;
  nodes: ProcessNodeInGroup[];
  createdTime: string;
}

/** 工艺路线查询参数 */
export interface ProcessGroupQuery extends PageQuery {
  keyword?: string;
}

/** 节点排序映射 */
export interface NodeMappingInput {
  nodeId: number;
  sortOrder: number;
}

/** 工艺路线新增/编辑表单 */
export interface ProcessGroupForm {
  id?: number | null;
  code: string;
  name: string;
  remark?: string;
  nodeMappings: NodeMappingInput[];
}
