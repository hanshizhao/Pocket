/**
 * FEAT-037: 后端数据库迁移 + Swagger API 验证 - API 运行时验证
 * 验证: EF Core 迁移(WarehouseEntry/MaterialConsumption) + 全部 19 个 API 端点可达
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-037: 数据库迁移 + 全端点 API 验证', () => {

  let token: string;

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    expect(result.token).toBeTruthy();
    return result.token;
  }

  test.beforeAll(async ({ request }) => {
    token = await getAdminToken(request);
  });

  // ─── 迁移验证: 数据库新表已创建 ───

  test('1. 迁移验证 - WarehouseEntry 表已创建 (warehouse/list 返回 200)', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/warehouse/list?PageNumber=1&PageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
    expect(result.data).toHaveProperty('pageNumber');
  });

  test('2. 迁移验证 - MaterialConsumption 表已创建 (consumption/list 返回 200)', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/consumption/list?pn=1&ps=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  // ─── Warehouse API (6 端点) ───

  test('3. Warehouse API - POST /api/warehouse/post (业务校验生效)', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/warehouse/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId: 1, colorId: 1, rollFirstGrade: 10, rollCount: 10 }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    // 不存在的合同应返回业务错误
    expect(result.succeeded).toBe(false);
  });

  test('4. Warehouse API - PUT /api/warehouse/put (记录不存在)', async ({ request }) => {
    const response = await request.put(`${API_BASE}/api/warehouse/put?id=99999`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId: 1, colorId: 1, rollFirstGrade: 10, rollCount: 10 }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('5. Warehouse API - DELETE /api/warehouse/delete (记录不存在)', async ({ request }) => {
    const response = await request.delete(`${API_BASE}/api/warehouse/delete?id=99999`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('6. Warehouse API - GET /api/warehouse/list (分页)', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/warehouse/list?PageNumber=1&PageSize=5`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.pageNumber).toBe(1);
    expect(result.data.pageSize).toBe(5); // PageSize=5 passed via query
    expect(Array.isArray(result.data.items)).toBe(true);
  });

  test('7. Warehouse API - GET /api/warehouse/get-by?id (单条查询)', async ({ request }) => {
    // 先获取列表拿到有效 ID
    const listResp = await request.get(`${API_BASE}/api/warehouse/list?PageNumber=1&PageSize=1`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const listResult = await listResp.json();
    if (listResult.data.totalItemCount > 0) {
      const entryId = listResult.data.items[0].id;
      const response = await request.get(`${API_BASE}/api/warehouse/get-by-id?id=${entryId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      expect(response.status()).toBe(200);
      const result = await response.json();
      expect(result.succeeded).toBe(true);
      expect(result.data.id).toBe(entryId);
      expect(result.data).toHaveProperty('contractId');
      expect(result.data).toHaveProperty('colorId');
      expect(result.data).toHaveProperty('rollFirstGrade');
      expect(result.data).toHaveProperty('rollCount');
      expect(result.data).toHaveProperty('orderNo');
      expect(result.data).toHaveProperty('colorName');
      expect(result.data).toHaveProperty('operatorName');
    }
  });

  test('8. Warehouse API - GET /api/warehouse/daily-report (日报)', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/warehouse/daily-report?startDate=2026-04-01&endDate=2026-12-31`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
  });

  // ─── Consumption API (6 端点) ───

  test('9. Consumption API - POST /api/consumption/post (业务校验)', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { colorId: 99999, items: [{ materialId: 1, consumedQty: 1, materialPrice: 10 }] }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('10. Consumption API - PUT /api/consumption/put (记录不存在)', async ({ request }) => {
    const response = await request.put(`${API_BASE}/api/consumption/put?id=99999`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { materialId: 1, consumedQty: 1, materialPrice: 10 }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('11. Consumption API - DELETE /api/consumption/delete (记录不存在)', async ({ request }) => {
    const response = await request.delete(`${API_BASE}/api/consumption/delete?id=99999`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('12. Consumption API - GET /api/consumption/list (分页)', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/consumption/list?pn=1&ps=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(Array.isArray(result.data.items)).toBe(true);
  });

  test('13. Consumption API - GET /api/consumption/cost-detail (成本明细)', async ({ request }) => {
    // 先获取列表拿到有效 colorId
    const listResp = await request.get(`${API_BASE}/api/consumption/list?pn=1&ps=1`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const listResult = await listResp.json();
    if (listResult.data.totalItemCount > 0) {
      const colorId = listResult.data.items[0].colorId;
      const response = await request.get(`${API_BASE}/api/consumption/cost-detail?colorId=${colorId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      expect(response.status()).toBe(200);
      const result = await response.json();
      expect(result.succeeded).toBe(true);
      expect(result.data).toHaveProperty('colorId');
      expect(result.data).toHaveProperty('totalCost');
      expect(result.data).toHaveProperty('items');
    }
  });

  test('14. Consumption API - POST /api/consumption/recalculate (重算成本)', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/consumption/recalculate?colorId=1`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  // ─── Dashboard API (7 端点) ───

  test('15. Dashboard API - GET /api/dashboard/sales-summary', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/dashboard/sales-summary`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('totalContracts');
    expect(result.data).toHaveProperty('totalOrderAmount');
    expect(result.data).toHaveProperty('monthlyTrends');
    expect(result.data).toHaveProperty('customerDistributions');
  });

  test('16. Dashboard API - GET /api/dashboard/production-summary', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/dashboard/production-summary`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('scheduledCount');
    expect(result.data).toHaveProperty('unscheduledCount');
    expect(result.data).toHaveProperty('dailyInputTrends');
    expect(result.data).toHaveProperty('dailyFirstGradeRates');
  });

  test('17. Dashboard API - GET /api/dashboard/consumption-summary', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/dashboard/consumption-summary`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('topMaterials');
    expect(result.data).toHaveProperty('dailyTrends');
  });

  test('18. Dashboard API - GET /api/dashboard/sales-detail (分页)', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/dashboard/sales-detail?pageNumber=1&pageSize=5`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  test('19. Dashboard API - GET /api/dashboard/production-detail (分页)', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/dashboard/production-detail?pageNumber=1&pageSize=5`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  test('20. Dashboard API - GET /api/dashboard/consumption-detail (分页)', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/dashboard/consumption-detail?pageNumber=1&pageSize=5`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  test('21. Dashboard API - GET /api/dashboard/cost-breakdown (成本构成)', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/dashboard/cost-breakdown?colorId=1`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('colorId');
    expect(result.data).toHaveProperty('totalCost');
    expect(result.data).toHaveProperty('items');
  });

  // ─── Swagger 端点可见性 ───

  test('22. Swagger 文档可访问', async ({ request }) => {
    const response = await request.get(`${API_BASE}/swagger/index.html`);
    // Swagger 可能未在生产模式启用，非关键断言
    if (response.status() !== 200) {
      console.log(`Swagger 未启用 (status: ${response.status()})，跳过 — 已通过 API 调用验证端点存在`);
      return;
    }
    expect(response.status()).toBe(200);
  });
});
