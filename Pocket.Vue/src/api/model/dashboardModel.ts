import type { PageQuery } from './pageModel';

// ==================== Sales Summary ====================

export interface MonthlyTrend {
  month: string;
  count: number;
  amount: number;
}

export interface CustomerDistribution {
  customer: string;
  amount: number;
}

export interface SalesSummary {
  totalContracts: number;
  totalOrderAmount: number;
  monthlyTrends: MonthlyTrend[];
  customerDistributions: CustomerDistribution[];
}

// ==================== Production Summary ====================

export interface DailyInputTrend {
  date: string;
  qty: number;
}

export interface DailyFirstGradeRate {
  date: string;
  rate: number;
}

export interface ProductionSummary {
  scheduledCount: number;
  unscheduledCount: number;
  dailyInputTrends: DailyInputTrend[];
  dailyFirstGradeRates: DailyFirstGradeRate[];
}

// ==================== Consumption Summary ====================

export interface TopMaterial {
  materialName: string;
  totalQty: number;
}

export interface DailyConsumption {
  date: string;
  qty: number;
}

export interface ConsumptionSummary {
  topMaterials: TopMaterial[];
  dailyTrends: DailyConsumption[];
}

// ==================== Detail Rows ====================

export interface SalesDetailRow {
  contractId: number;
  orderNo: string;
  customerName: string;
  orderType: string;
  saler: string;
  deliveryDate: string;
  status: number;
  colorCount: number;
  totalAmount: number;
  createdTime: string;
}

export interface ProductionDetailRow {
  colorId: number;
  colorName: string;
  contractId: number;
  orderNo: string;
  customerName: string;
  demandQty: string;
  cumulativeTotal: number;
  cumulativeFirstGrade: number;
  completionStatus: string;
  schedulingStatus: string;
}

export interface ConsumptionDetailRow {
  id: number;
  colorId: number;
  colorName: string;
  contractId: number;
  orderNo: string;
  materialId: number;
  materialName: string;
  consumedQty: number;
  materialPrice: number;
  subtotal: number;
  operatorName: string;
  createdTime: string;
}

// ==================== Query Types ====================

export interface DashboardSummaryQuery {
  start?: string;
  end?: string;
  materialType?: number;
}

export interface DashboardDetailQuery extends PageQuery {
  start?: string;
  end?: string;
}
