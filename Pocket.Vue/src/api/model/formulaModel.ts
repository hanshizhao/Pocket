import type { PageQuery } from './pageModel';

/** 处方状态 */
export const FORMULA_STATUS = [
  { label: '未完成', value: 0 },
  { label: '已完成', value: 1 },
  { label: '已使用', value: 2 },
] as const;

/** 处方类型 */
export const FORMULA_TYPE = [
  { label: '轧染', value: 0 },
  { label: '卷染', value: 1 },
  { label: '溢流', value: 2 },
] as const;

/** 处方染料信息（详情） */
export interface FormulaDyeInfo {
  id: number;
  materialId: number;
  materialName: string;
  usage: number;
  concentration: number;
  originalConc: number | null;
}

/** 处方化助料信息（详情） */
export interface FormulaAuxiliaryInfo {
  id: number;
  materialId: number;
  materialName: string;
  usage: number;
}

/** 工艺执行单信息（详情） */
export interface ProcessExecutionSheetInfo {
  id: number;
  formulaId: number;
  vacuumTemp: string;
  phValue: string;
  materialQty: number | null;
  combinedQty: number | null;
  liquidQty: number | null;
  postTreat1: string;
  postTreat2: string;
  postTreat3: string;
  emptyMethod: string;
  level: string;
  waterPressure: string;
  operatorName: string;
  operationDate: string | null;
}

/** 处方信息（列表/详情） */
export interface FormulaInfo {
  id: number;
  colorId: number;
  colorName: string;
  orderNo: string;
  customer: string;
  spec: string;
  shade: string;
  lightSource: string;
  batchCount: string;
  greyFabric: string;
  equipment: string;
  speed: string;
  type: number;
  typeText: string;
  volume: number | null;
  // 工艺参数
  semiContinuous: string;
  levelingAgentTime: string;
  motherAlkali: string;
  insurancePowder: string;
  fluePowder: string;
  catalyst: string;
  fixingAgentTime: string;
  antiWrinkle: string;
  whiteningAgent: string;
  sampleRemark: string;
  rework: string;
  sampleApproval: string;
  // 状态
  status: number;
  statusText: string;
  postDate: string | null;
  createdTime: string;
  // 导航
  dyes: FormulaDyeInfo[];
  auxiliaries: FormulaAuxiliaryInfo[];
  executionSheet: ProcessExecutionSheetInfo | null;
}

/** 处方查询参数 */
export interface FormulaQuery extends PageQuery {
  status?: number;
  colorId?: number;
  keyword?: string;
}

/** 染料输入 */
export interface FormulaDyeInput {
  materialId: number;
  concentration: number;
}

/** 化助料输入 */
export interface FormulaAuxiliaryInput {
  materialId: number;
  usage: number;
}

/** 处方创建/编辑表单 */
export interface FormulaForm {
  colorId: number;
  type: number;
  volume: number | null;
  semiContinuous: string;
  levelingAgentTime: string;
  motherAlkali: string;
  insurancePowder: string;
  fluePowder: string;
  catalyst: string;
  fixingAgentTime: string;
  antiWrinkle: string;
  whiteningAgent: string;
  sampleRemark: string;
  rework: string;
  sampleApproval: string;
  dyes: FormulaDyeInput[];
  auxiliaries: FormulaAuxiliaryInput[];
}

/** 工艺执行单表单 */
export interface ProcessExecutionSheetForm {
  vacuumTemp: string;
  phValue: string;
  materialQty: number | null;
  combinedQty: number | null;
  liquidQty: number | null;
  postTreat1: string;
  postTreat2: string;
  postTreat3: string;
  emptyMethod: string;
  level: string;
  waterPressure: string;
  operatorName: string;
  operationDate: string | null;
}
