/**
 * FEAT-036: DashboardService 数据报表看板 - API 运行时验证
 * 验证 3 汇总 + 3 明细 + 成本构成 共 7 个端点
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-036: DashboardService 数据报表看板', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  /** 创建已审核合同+入库+消耗，准备报表数据 */
  async function prepareDashboardData(request: any, token: string): Promise<{ contractId: number; colorId: number }> {
    const unique = Date.now().toString();

    // 创建合同
    const createResp = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        customerOrderNo: `CO-DB-${unique}`,
        orderNo: `CT-DB-${unique}`,
        customerName: '报表测试客户',
        orderType: '印染订单',
        saler: '测试销售',
        colors: [
          { name: '报表蓝色', assessment: 'PANTONE 300C', demandQty: '100', inputQty: '110', preQuotePrice: 15, orderPrice: 20 }
        ]
      }
    });
    expect(createResp.status()).toBe(200);
    const contractId = (await createResp.json()).data;

    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = (await detailResp.json()).data;
    const colorId = detail.colors[0].id;

    // 3 步审核 0→1→2→3
    await request.put(`${API_BASE}/api/contract/sales-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });
    await request.put(`${API_BASE}/api/contract/chief-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });
    await request.put(`${API_BASE}/api/contract/production-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });

    // 创建入库记录
    await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        contractId,
        colorId,
        rollFirstGrade: 80,
        rollCount: 100,
        gradedProduct: 10,
        separateFabric: 5
      }
    });

    // 创建消耗记录
    const matResp = await request.get(`${API_BASE}/api/material/list?pn=1&ps=5`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const matResult = (await matResp.json()).data;
    const mat1 = matResult.items[0].id;
    const mat2 = matResult.items.length > 1 ? matResult.items[1].id : mat1;

    await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        items: [
          { materialId: mat1, consumedQty: 5, materialPrice: 10 },
          { materialId: mat2, consumedQty: 3, materialPrice: 20 }
        ]
      }
    });

    return { contractId, colorId };
  }

  test('1. 销售汇总 - GET /api/dashboard/sales-summary', async ({ request }) => {
    const token = await getAdminToken(request);
    await prepareDashboardData(request, token);

    const response = await request.get(`${API_BASE}/api/dashboard/sales-summary`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeDefined();

    const summary = result.data;
    expect(typeof summary.totalContracts).toBe('number');
    expect(typeof summary.totalOrderAmount).toBe('number');
    expect(summary.monthlyTrends).toBeInstanceOf(Array);
    expect(summary.customerDistributions).toBeInstanceOf(Array);

    // 有数据时应包含至少一条
    expect(summary.totalContracts).toBeGreaterThanOrEqual(1);
  });

  test('2. 生产汇总 - GET /api/dashboard/production-summary', async ({ request }) => {
    const token = await getAdminToken(request);
    await prepareDashboardData(request, token);

    const response = await request.get(`${API_BASE}/api/dashboard/production-summary`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeDefined();

    const summary = result.data;
    expect(typeof summary.scheduledCount).toBe('number');
    expect(typeof summary.unscheduledCount).toBe('number');
    expect(summary.dailyInputTrends).toBeInstanceOf(Array);
    expect(summary.dailyFirstGradeRates).toBeInstanceOf(Array);

    // 一等品率趋势数据结构
    if (summary.dailyFirstGradeRates.length > 0) {
      const rate = summary.dailyFirstGradeRates[0];
      expect(rate.date).toBeTruthy();
      expect(typeof rate.rate).toBe('number');
    }
  });

  test('3. 消耗汇总 - GET /api/dashboard/consumption-summary', async ({ request }) => {
    const token = await getAdminToken(request);
    await prepareDashboardData(request, token);

    const response = await request.get(`${API_BASE}/api/dashboard/consumption-summary`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeDefined();

    const summary = result.data;
    expect(summary.topMaterials).toBeInstanceOf(Array);
    expect(summary.dailyTrends).toBeInstanceOf(Array);

    // TOP10 物料数据结构
    if (summary.topMaterials.length > 0) {
      const top = summary.topMaterials[0];
      expect(top.materialName).toBeTruthy();
      expect(typeof top.totalQty).toBe('number');
    }
  });

  test('4. 销售明细 - GET /api/dashboard/sales-detail', async ({ request }) => {
    const token = await getAdminToken(request);
    await prepareDashboardData(request, token);

    const response = await request.get(`${API_BASE}/api/dashboard/sales-detail?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeDefined();

    expect(typeof result.data.pageNumber).toBe('number');
    expect(typeof result.data.pageSize).toBe('number');
    expect(typeof result.data.totalItemCount).toBe('number');
    expect(result.data.items).toBeInstanceOf(Array);

    if (result.data.items.length > 0) {
      const row = result.data.items[0];
      expect(row.contractId).toBeTruthy();
      expect(row.orderNo).toBeDefined();
      expect(row.customerName).toBeDefined();
      expect(row.orderType).toBeDefined();
      expect(row.saler).toBeDefined();
      expect(row.status).toBeDefined();
      expect(typeof row.totalAmount).toBe('number');
      expect(typeof row.colorCount).toBe('number');
    }
  });

  test('5. 生产明细 - GET /api/dashboard/production-detail', async ({ request }) => {
    const token = await getAdminToken(request);
    await prepareDashboardData(request, token);

    const response = await request.get(`${API_BASE}/api/dashboard/production-detail?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeDefined();

    expect(result.data.items).toBeInstanceOf(Array);

    if (result.data.items.length > 0) {
      const row = result.data.items[0];
      expect(row.colorId).toBeTruthy();
      expect(row.colorName).toBeDefined();
      expect(row.contractId).toBeDefined();
      expect(row.orderNo).toBeDefined();
      expect(row.customerName).toBeDefined();
      expect(row.demandQty).toBeDefined();
      expect(typeof row.cumulativeTotal).toBe('number');
      expect(typeof row.cumulativeFirstGrade).toBe('number');
      expect(row.completionStatus).toBeDefined();
      expect(row.schedulingStatus).toBeDefined();
    }
  });

  test('6. 消耗明细 - GET /api/dashboard/consumption-detail', async ({ request }) => {
    const token = await getAdminToken(request);
    await prepareDashboardData(request, token);

    const response = await request.get(`${API_BASE}/api/dashboard/consumption-detail?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeDefined();

    expect(result.data.items).toBeInstanceOf(Array);

    if (result.data.items.length > 0) {
      const row = result.data.items[0];
      expect(row.id).toBeTruthy();
      expect(row.colorId).toBeTruthy();
      expect(row.colorName).toBeDefined();
      expect(row.contractId).toBeDefined();
      expect(row.orderNo).toBeDefined();
      expect(row.materialId).toBeTruthy();
      expect(row.materialName).toBeTruthy();
      expect(typeof row.consumedQty).toBe('number');
      expect(typeof row.materialPrice).toBe('number');
      expect(typeof row.subtotal).toBe('number');
      expect(row.operatorName).toBeDefined();
      expect(row.createdTime).toBeTruthy();
    }
  });

  test('7. 成本构成 - GET /api/dashboard/cost-breakdown', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await prepareDashboardData(request, token);

    const response = await request.get(`${API_BASE}/api/dashboard/cost-breakdown?colorId=${colorId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeDefined();

    expect(result.data.colorId).toBe(colorId);
    expect(typeof result.data.totalCost).toBe('number');
    expect(result.data.items).toBeInstanceOf(Array);

    // 消耗数据：5*10 + 3*20 = 110
    expect(result.data.totalCost).toBe(110);

    result.data.items.forEach((item: any) => {
      expect(item.materialName).toBeTruthy();
      expect(typeof item.consumedQty).toBe('number');
      expect(typeof item.unitPrice).toBe('number');
      expect(typeof item.subtotal).toBe('number');
    });
  });

  test('8. 带日期筛选的销售汇总', async ({ request }) => {
    const token = await getAdminToken(request);

    const today = new Date().toISOString().split('T')[0];
    const response = await request.get(`${API_BASE}/api/dashboard/sales-summary?start=${today}&end=${today}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });
});
