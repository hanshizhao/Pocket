import type { PageQuery } from './pageModel';

/** 合同状态 */
export const CONTRACT_STATUS = [
  { label: '未审核', value: 0 },
  { label: '销售已审核', value: 1 },
  { label: '总工已审核', value: 2 },
  { label: '生产已审核', value: 3 },
] as const;

/** 合同颜色明细（列表/详情） */
export interface ContractColorInfo {
  id: number;
  contractId: number;
  name: string;
  assessment: string;
  demandQty: string;
  inputQty: string;
  preQuotePrice: number | null;
  orderPrice: number | null;
}

/** 合同信息（列表/详情） */
export interface ContractInfo {
  id: number;
  // 基本信息
  customerOrderNo: string;
  orderNo: string;
  customerName: string;
  deliveryDate: string | null;
  orderType: string;
  saler: string;
  // 产品规格
  spec: string;
  greyFabricOrigin: string;
  greyFabricWeight: string;
  finishedWeight: string;
  greyInputQty: string;
  finishedPackageQty: string;
  // 工艺质量
  safetyStandard: string;
  dyeingProcess: string;
  finishedWidth: string;
  colorLightSource: string;
  // 物理指标
  breakingStrength: string;
  tearStrength: string;
  washFastness: string;
  shrinkage: string;
  rubbing: string;
  drying: string;
  phValue: string;
  edgeDiff: string;
  // 包装信息
  packageMethod: string;
  paperTubeThickness: string;
  tubeInnerDiameter: string;
  plasticFilm: string;
  packageRollQty: string;
  // 唛头标签
  markContent: string;
  markAttachment: string;
  labelInfo: string;
  cutGrade: string;

  remark: string;
  status: number;
  statusText: string;

  // 审核人/时间
  salesApproveUserId: number | null;
  salesApproveUser: string;
  salesApproveTime: string | null;
  chiefApproveUserId: number | null;
  chiefApproveUser: string;
  chiefApproveTime: string | null;
  productionApproveUserId: number | null;
  productionApproveUser: string;
  productionApproveTime: string | null;

  createdTime: string;
  colors: ContractColorInfo[];
}

/** 合同查询参数 */
export interface ContractQuery extends PageQuery {
  status?: number;
  keyword?: string;
}

/** 合同创建/编辑表单 */
export interface ContractForm {
  customerOrderNo: string;
  orderNo: string;
  customerName: string;
  deliveryDate: string;
  orderType: string;
  saler: string;
  spec: string;
  greyFabricOrigin: string;
  greyFabricWeight: string;
  finishedWeight: string;
  greyInputQty: string;
  finishedPackageQty: string;
  safetyStandard: string;
  dyeingProcess: string;
  finishedWidth: string;
  colorLightSource: string;
  breakingStrength: string;
  tearStrength: string;
  washFastness: string;
  shrinkage: string;
  rubbing: string;
  drying: string;
  phValue: string;
  edgeDiff: string;
  packageMethod: string;
  paperTubeThickness: string;
  tubeInnerDiameter: string;
  plasticFilm: string;
  packageRollQty: string;
  markContent: string;
  markAttachment: string;
  labelInfo: string;
  cutGrade: string;
  remark: string;
  colors: ContractColorFormInput[];
}

/** 合同颜色明细输入 */
export interface ContractColorFormInput {
  name: string;
  assessment: string;
  demandQty: string;
  inputQty: string;
  preQuotePrice: number | null;
  orderPrice: number | null;
}

/** 合同审核输入 */
export interface ContractApproveInput {
  contractId: number;
}
