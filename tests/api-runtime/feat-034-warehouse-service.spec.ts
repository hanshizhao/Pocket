/**
 * FEAT-034: WarehouseService 质检入库服务 - API 运行时验证
 * 验证入库 CRUD + ContractColor 累计数据自动回写 + 完结状态自动判定
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-034: WarehouseService 质检入库服务', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  /** 创建已审核合同（Status=3），返回 { contractId, colorId, colorName } */
  async function createApprovedContract(request: any, token: string, demandQty = '1000'): Promise<{ contractId: number; colorId: number; colorName: string }> {
    const unique = Date.now().toString();
    // 创建合同
    const createResp = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        customerOrderNo: `CO-WH-${unique}`,
        orderNo: `CT-WH-${unique}`,
        customerName: '入库测试客户',
        orderType: '印染订单',
        colors: [
          { name: '测试红色', assessment: 'PANTONE 185C', demandQty, inputQty: '1100', preQuotePrice: 18.5, orderPrice: 20.0 }
        ]
      }
    });
    expect(createResp.status()).toBe(200);
    const contractId = (await createResp.json()).data;

    // 获取颜色 ID
    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = (await detailResp.json()).data;
    const colorId = detail.colors[0].id;
    const colorName = detail.colors[0].name;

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

    return { contractId, colorId, colorName };
  }

  /** 获取合同颜色详情（含 CumulativeTotal/CumulativeFirstGrade/CompletionStatus） */
  async function getContractColor(request: any, token: string, contractId: number): Promise<any> {
    const resp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const result = await resp.json();
    expect(result.succeeded).toBe(true);
    return result.data.colors[0];
  }

  test('1. 创建入库记录 - POST /api/warehouse/post', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token);

    const response = await request.post(`${API_BASE}/api/warehouse/post`, {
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
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeGreaterThan(0);
  });

  test('2. 获取入库详情 - GET /api/warehouse/get-by-id', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId, colorName } = await createApprovedContract(request, token);

    // 先创建
    const createResp = await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 50, rollCount: 60 }
    });
    const entryId = (await createResp.json()).data;

    const response = await request.get(`${API_BASE}/api/warehouse/get-by-id?id=${entryId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.id).toBe(entryId);
    expect(result.data.contractId).toBe(contractId);
    expect(result.data.colorId).toBe(colorId);
    expect(result.data.colorName).toBe(colorName);
    expect(result.data.rollFirstGrade).toBe(50);
    expect(result.data.rollCount).toBe(60);
    expect(result.data.operatorName).toBeTruthy();
    expect(result.data.entryDate).toBeTruthy();
  });

  test('3. 分页查询入库记录 - GET /api/warehouse/list', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token);

    await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 30, rollCount: 40 }
    });

    const response = await request.get(`${API_BASE}/api/warehouse/list?PageNumber=1&PageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.items).toBeInstanceOf(Array);
    expect(result.data.pageNumber).toBe(1);
    expect(result.data.totalItemCount).toBeGreaterThanOrEqual(1);
  });

  test('4. 按合同筛选入库记录 - GET /api/warehouse/list?ContractId=', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token);

    await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 20, rollCount: 30 }
    });

    const response = await request.get(`${API_BASE}/api/warehouse/list?PageNumber=1&PageSize=10&ContractId=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    const items = result.data.items as any[];
    expect(items.length).toBeGreaterThanOrEqual(1);
    items.forEach(item => {
      expect(item.contractId).toBe(contractId);
    });
  });

  test('5. 累计数据自动回写 - CumulativeTotal/CumulativeFirstGrade', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token, '200');

    // 创建第 1 条：RollFirstGrade=80, GradedProduct=10, SeparateFabric=5, InternalTransfer=5
    await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 80, rollCount: 100, gradedProduct: 10, separateFabric: 5, internalTransfer: 5 }
    });

    const color1 = await getContractColor(request, token, contractId);
    // CumulativeTotal = 80 + 10 + 5 + 5 = 100
    expect(color1.cumulativeTotal).toBe(100);
    // CumulativeFirstGrade = 80
    expect(color1.cumulativeFirstGrade).toBe(80);
    // 100 < 200 → 未完结
    expect(color1.completionStatus).toBe('未完结');

    // 创建第 2 条：RollFirstGrade=60, GradedProduct=20, EdgeFabric=20
    await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 60, rollCount: 100, gradedProduct: 20, edgeFabric: 20 }
    });

    const color2 = await getContractColor(request, token, contractId);
    // CumulativeTotal = 100 + 60 + 20 + 20 = 200
    expect(color2.cumulativeTotal).toBe(200);
    // CumulativeFirstGrade = 80 + 60 = 140
    expect(color2.cumulativeFirstGrade).toBe(140);
    // 200 >= 200 → 已完结
    expect(color2.completionStatus).toBe('已完结');
  });

  test('6. 修改入库记录后自动重算累计', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token, '500');

    const createResp = await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 200, rollCount: 250 }
    });
    const entryId = (await createResp.json()).data;

    const colorBefore = await getContractColor(request, token, contractId);
    expect(colorBefore.cumulativeTotal).toBe(200);
    expect(colorBefore.cumulativeFirstGrade).toBe(200);

    // 修改 RollFirstGrade 为 300
    await request.put(`${API_BASE}/api/warehouse/put?id=${entryId}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 300, rollCount: 350 }
    });

    const colorAfter = await getContractColor(request, token, contractId);
    expect(colorAfter.cumulativeTotal).toBe(300);
    expect(colorAfter.cumulativeFirstGrade).toBe(300);
  });

  test('7. 删除入库记录后自动重算累计', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token, '1000');

    const createResp = await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 500, rollCount: 600 }
    });
    const entryId = (await createResp.json()).data;

    const colorBefore = await getContractColor(request, token, contractId);
    expect(colorBefore.cumulativeTotal).toBe(500);

    // 删除
    await request.delete(`${API_BASE}/api/warehouse/delete?id=${entryId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    const colorAfter = await getContractColor(request, token, contractId);
    expect(colorAfter.cumulativeTotal).toBe(0);
    expect(colorAfter.cumulativeFirstGrade).toBe(0);
    expect(colorAfter.completionStatus).toBe('未完结');
  });

  test('8. 完结状态回退 - 删除记录后从已完结变未完结', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token, '100');

    // 创建第 1 条让总量 >= 100
    await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 60, rollCount: 70 }
    });

    // 创建第 2 条
    const createResp = await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 50, rollCount: 60 }
    });
    const entryId = (await createResp.json()).data;

    const colorBefore = await getContractColor(request, token, contractId);
    // 60 + 50 = 110 >= 100 → 已完结
    expect(colorBefore.completionStatus).toBe('已完结');

    // 删除第 2 条，总量变为 60 < 100
    await request.delete(`${API_BASE}/api/warehouse/delete?id=${entryId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    const colorAfter = await getContractColor(request, token, contractId);
    expect(colorAfter.completionStatus).toBe('未完结');
    expect(colorAfter.cumulativeTotal).toBe(60);
  });

  test('9. 未审核合同不允许入库', async ({ request }) => {
    const token = await getAdminToken(request);

    // 创建未审核合同
    const unique = Date.now().toString();
    const createResp = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        customerOrderNo: `CO-REJ-${unique}`,
        orderNo: `CT-REJ-${unique}`,
        customerName: '未审核测试',
        colors: [{ name: '灰色', assessment: 'TEST', demandQty: '100', inputQty: '110' }]
      }
    });
    const contractId = (await createResp.json()).data;

    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const colorId = (await detailResp.json()).data.colors[0].id;

    // 尝试入库（合同状态 0，应该失败）
    const response = await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 10, rollCount: 20 }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('10. 每日报告 - GET /api/warehouse/daily-report', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token);

    await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId, colorId, rollFirstGrade: 40, rollCount: 50 }
    });

    const today = new Date().toISOString().split('T')[0];
    const response = await request.get(`${API_BASE}/api/warehouse/daily-report?startDate=${today}&endDate=${today}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeInstanceOf(Array);
    if (result.data.length > 0) {
      const report = result.data[0];
      expect(report.date).toBeTruthy();
      expect(report.entries).toBeInstanceOf(Array);
      expect(report.totalFirstGrade).toBeGreaterThanOrEqual(0);
      expect(report.totalGraded).toBeGreaterThanOrEqual(0);
    }
  });

  test('11. 不存在的入库记录 - 返回错误', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/warehouse/get-by-id?id=999999`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });
});
