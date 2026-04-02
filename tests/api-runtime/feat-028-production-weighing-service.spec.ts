/**
 * FEAT-028: ProductionPlanService + WeighingService - API 运行时验证
 * 验证排产（未排产颜色查询/批量创建/按日查询/取消）+ 称料（生成称料单/状态更新/助剂称量）
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-028: ProductionPlanService + WeighingService', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  /**
   * 创建已审核通过的合同，返回 { contractId, colorId, colorId2 }
   */
  async function createApprovedContract(request: any, token: string): Promise<{ contractId: number; colorId: number; colorId2: number }> {
    const ts = Date.now().toString();
    const createResp = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        customerOrderNo: `CO-F28-${ts}`,
        orderNo: `CT-F28-${ts}`,
        customerName: '排产称料测试客户',
        spec: 'T/C 80/20',
        colorLightSource: 'D65',
        colors: [
          { name: '排产测试红', assessment: 'PANTONE 185C', demandQty: '1000', inputQty: '1100', preQuotePrice: 18.5, orderPrice: 20.0 },
          { name: '排产测试蓝', assessment: 'PANTONE 2945C', demandQty: '2000', inputQty: '2200', preQuotePrice: 16.0, orderPrice: 17.5 }
        ]
      }
    });
    expect(createResp.status()).toBe(200);
    const contractId = (await createResp.json()).data;

    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    const colorId = detail.data.colors[0].id;
    const colorId2 = detail.data.colors[1].id;

    // 三步审核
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

    return { contractId, colorId, colorId2 };
  }

  /**
   * 创建已投入生产的处方（用于称料测试），返回 { formulaId, colorId }
   */
  async function createUsedFormula(request: any, token: string): Promise<{ formulaId: number; colorId: number }> {
    const { colorId } = await createApprovedContract(request, token);

    // 创建轧染处方
    const createResp = await request.post(`${API_BASE}/api/formula/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        type: 0,
        volume: 500,
        dyes: [
          { materialId: 1, concentration: 5.0 },
          { materialId: 2, concentration: 3.0 }
        ],
        auxiliaries: [
          { materialId: 3, usage: 10.0 }
        ]
      }
    });
    const formulaId = (await createResp.json()).data;

    // 完成 → 投入生产
    await request.put(`${API_BASE}/api/formula/complete?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    await request.put(`${API_BASE}/api/formula/use?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    return { formulaId, colorId };
  }

  // ==================== 生产计划 API ====================

  test('1. 获取未排产颜色 - GET /api/production-plan/unscheduled-colors', async ({ request }) => {
    const token = await getAdminToken(request);
    await createApprovedContract(request, token);

    const response = await request.get(`${API_BASE}/api/production-plan/unscheduled-colors`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeInstanceOf(Array);
    expect(result.data.length).toBeGreaterThanOrEqual(2);

    // 验证数据结构
    const item = result.data[0];
    expect(item).toHaveProperty('contractId');
    expect(item).toHaveProperty('colorId');
    expect(item).toHaveProperty('customerName');
    expect(item).toHaveProperty('orderNo');
    expect(item).toHaveProperty('colorName');
  });

  test('2. 批量创建生产计划 - POST /api/production-plan/post', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId, colorId2 } = await createApprovedContract(request, token);

    const response = await request.post(`${API_BASE}/api/production-plan/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        planDate: '2026-04-15T00:00:00Z',
        items: [
          { colorId, inputQty: 800, remark: '测试排产1' },
          { colorId: colorId2, inputQty: 1500, remark: '测试排产2' }
        ]
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  test('3. 分页查询生产计划 - GET /api/production-plan/list', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/production-plan/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.items).toBeInstanceOf(Array);
    expect(result.data.pageNumber).toBe(1);
    expect(result.data.totalItemCount).toBeGreaterThanOrEqual(0);
  });

  test('4. 按日期筛选生产计划 - GET /api/production-plan/list?planDate=...', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/production-plan/list?pageNumber=1&pageSize=10&planDate=2026-04-15T00:00:00Z`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  test('5. 取消生产计划 - DELETE /api/production-plan/delete', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);

    // 先创建计划
    const createResp = await request.post(`${API_BASE}/api/production-plan/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        planDate: '2026-04-16T00:00:00Z',
        items: [{ colorId, inputQty: 500, remark: '待取消' }]
      }
    });
    expect(createResp.status()).toBe(200);

    // 查询获取 ID
    const listResp = await request.get(`${API_BASE}/api/production-plan/list?pageNumber=1&pageSize=1`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const list = await listResp.json();
    const planId = list.data.items[0]?.id;
    if (planId) {
      const deleteResp = await request.delete(`${API_BASE}/api/production-plan/delete?id=${planId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      expect(deleteResp.status()).toBe(200);
      const deleteResult = await deleteResp.json();
      expect(deleteResult.succeeded).toBe(true);
    }
  });

  test('6. 空计划不能创建', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.post(`${API_BASE}/api/production-plan/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        planDate: '2026-04-15T00:00:00Z',
        items: []
      }
    });
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('7. 排产后不再出现在未排产列表', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);

    // 排产前查询
    const beforeResp = await request.get(`${API_BASE}/api/production-plan/unscheduled-colors`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const before = await beforeResp.json();
    const foundBefore = before.data.some((c: any) => c.colorId === colorId);
    expect(foundBefore).toBe(true);

    // 排产
    await request.post(`${API_BASE}/api/production-plan/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        planDate: '2026-04-17T00:00:00Z',
        items: [{ colorId, inputQty: 1000 }]
      }
    });

    // 排产后查询
    const afterResp = await request.get(`${API_BASE}/api/production-plan/unscheduled-colors`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const after = await afterResp.json();
    const foundAfter = after.data.some((c: any) => c.colorId === colorId);
    expect(foundAfter).toBe(false);
  });

  // ==================== 称料 API ====================

  test('8. 从处方生成称料单 - POST /api/weighing/generate/{formulaId}', async ({ request }) => {
    const token = await getAdminToken(request);
    const { formulaId } = await createUsedFormula(request, token);

    const response = await request.post(`${API_BASE}/api/weighing/generate/${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeGreaterThan(0);
  });

  test('9. 未投入生产的处方不能生成称料单', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);

    // 创建未投入生产的处方
    const createResp = await request.post(`${API_BASE}/api/formula/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        type: 0,
        volume: 500,
        dyes: [{ materialId: 1, concentration: 5.0 }],
        auxiliaries: []
      }
    });
    const formulaId = (await createResp.json()).data;

    // 尝试生成称料单应失败
    const response = await request.post(`${API_BASE}/api/weighing/generate/${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('10. 分页查询称料记录 - GET /api/weighing/list', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/weighing/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.items).toBeInstanceOf(Array);
    expect(result.data.pageNumber).toBe(1);
  });

  test('11. 获取称料记录详情 - GET /api/weighing/by-id', async ({ request }) => {
    const token = await getAdminToken(request);
    const { formulaId } = await createUsedFormula(request, token);

    // 生成称料单
    const genResp = await request.post(`${API_BASE}/api/weighing/generate/${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const recordId = (await genResp.json()).data;

    // 获取详情
    const response = await request.get(`${API_BASE}/api/weighing/by-id?id=${recordId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.id).toBe(recordId);
    expect(result.data.documentNo).toMatch(/^CL\d{11}$/);
    expect(result.data.status).toBe(0);
    expect(result.data.statusText).toBe('已发送');
    expect(result.data.details).toBeInstanceOf(Array);
    expect(result.data.details.length).toBeGreaterThanOrEqual(1);

    // 验证明细数据结构
    const detail = result.data.details[0];
    expect(detail).toHaveProperty('materialId');
    expect(detail).toHaveProperty('materialName');
    expect(detail).toHaveProperty('concentration');
    expect(detail).toHaveProperty('plannedQty');
  });

  test('12. 更新称料状态 - PUT /api/weighing/update-status', async ({ request }) => {
    const token = await getAdminToken(request);
    const { formulaId } = await createUsedFormula(request, token);

    const genResp = await request.post(`${API_BASE}/api/weighing/generate/${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const recordId = (await genResp.json()).data;

    // 更新为已接收（1）
    const response = await request.put(`${API_BASE}/api/weighing/update-status`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { id: recordId, status: 1 }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);

    // 验证状态已更新
    const detailResp = await request.get(`${API_BASE}/api/weighing/by-id?id=${recordId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.status).toBe(1);
    expect(detail.data.statusText).toBe('已接收');

    // 更新为已完成（2）
    const completeResp = await request.put(`${API_BASE}/api/weighing/update-status`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { id: recordId, status: 2 }
    });
    expect(completeResp.status()).toBe(200);

    const completedResp = await request.get(`${API_BASE}/api/weighing/by-id?id=${recordId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const completed = await completedResp.json();
    expect(completed.data.status).toBe(2);
    expect(completed.data.statusText).toBe('已完成');
    expect(completed.data.completeTime).not.toBeNull();
  });

  test('13. 按状态筛选称料记录 - GET /api/weighing/list?status=0', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/weighing/list?pageNumber=1&pageSize=10&status=0`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    const items = result.data.items as any[];
    items.forEach(item => {
      expect(item.status).toBe(0);
    });
  });

  // ==================== 助剂称量 API ====================

  test('14. 创建助剂称量任务 - POST /api/weighing/task', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);

    const response = await request.post(`${API_BASE}/api/weighing/task`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: 'ZZ-TEST-001',
        colorId,
        colorName: '助剂测试色',
        equipmentName: '1号称量机',
        planQty: 100.5,
        binQuantities: JSON.stringify({ bin1: 10, bin2: 20, bin3: 15, bin4: 25, bin5: 15, bin6: 15.5 })
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeGreaterThan(0);
  });

  test('15. 空订单号不能创建工单', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.post(`${API_BASE}/api/weighing/task`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: '',
        colorId: 1,
        colorName: '测试',
        equipmentName: '设备',
        planQty: 100
      }
    });
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('16. 获取最近工单 - GET /api/weighing/recent-tasks', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/weighing/recent-tasks?count=5`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toBeInstanceOf(Array);
    expect(result.data.length).toBeLessThanOrEqual(5);

    // 验证数据结构
    if (result.data.length > 0) {
      const task = result.data[0];
      expect(task).toHaveProperty('workId');
      expect(task.workId).toMatch(/^ZZ\d{11}$/);
      expect(task).toHaveProperty('orderNo');
      expect(task).toHaveProperty('colorName');
      expect(task).toHaveProperty('equipmentName');
      expect(task).toHaveProperty('binQuantities');
    }
  });

  test('17. 打印数据（含打印计数） - GET /api/weighing/print-data', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);

    // 创建工单
    const createResp = await request.post(`${API_BASE}/api/weighing/task`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: 'ZZ-PRINT-001',
        colorId,
        colorName: '打印测试色',
        equipmentName: '2号称量机',
        planQty: 200,
        binQuantities: JSON.stringify({ bin1: 30, bin2: 40, bin3: 30, bin4: 50, bin5: 25, bin6: 25 })
      }
    });
    const taskId = (await createResp.json()).data;

    // 第一次打印
    const resp1 = await request.get(`${API_BASE}/api/weighing/print-data?id=${taskId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(resp1.status()).toBe(200);
    const result1 = await resp1.json();
    expect(result1.succeeded).toBe(true);
    expect(result1.data.printCount).toBe(1);
    expect(result1.data.workId).toMatch(/^ZZ\d{11}$/);

    // 第二次打印
    const resp2 = await request.get(`${API_BASE}/api/weighing/print-data?id=${taskId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const result2 = await resp2.json();
    expect(result2.data.printCount).toBe(2);
  });
});
