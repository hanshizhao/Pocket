/**
 * FEAT-035: ConsumptionService 物料消耗服务 - API 运行时验证
 * 验证消耗批量录入 + 成本自动核算 + 单条更新/删除后重算
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-035: ConsumptionService 物料消耗服务', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  /** 创建已审核合同（Status=3），返回 { contractId, colorId } */
  async function createApprovedContract(request: any, token: string, demandQty = '1000'): Promise<{ contractId: number; colorId: number }> {
    const unique = Date.now().toString();
    const createResp = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        customerOrderNo: `CO-CS-${unique}`,
        orderNo: `CT-CS-${unique}`,
        customerName: '消耗测试客户',
        orderType: '印染订单',
        colors: [
          { name: '测试蓝色', assessment: 'PANTONE 200C', demandQty, inputQty: '1100', preQuotePrice: 18.5, orderPrice: 20.0 }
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

    return { contractId, colorId };
  }

  /** 获取合同颜色详情（含 Cost/OtherCost） */
  async function getContractColor(request: any, token: string, contractId: number): Promise<any> {
    const resp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const result = await resp.json();
    expect(result.succeeded).toBe(true);
    return result.data.colors[0];
  }

  /** 获取第一个可用物料 ID */
  async function getFirstMaterialId(request: any, token: string): Promise<number> {
    const resp = await request.get(`${API_BASE}/api/material/list?pn=1&ps=5`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const result = await resp.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.items.length).toBeGreaterThan(0);
    return result.data.items[0].id;
  }

  /** 获取两个可用物料 ID */
  async function getTwoMaterialIds(request: any, token: string): Promise<[number, number]> {
    const resp = await request.get(`${API_BASE}/api/material/list?pn=1&ps=5`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const result = await resp.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.items.length).toBeGreaterThanOrEqual(2);
    return [result.data.items[0].id, result.data.items[1].id];
  }

  test('1. 批量创建消耗记录 - POST /api/consumption/post', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);
    const [mat1, mat2] = await getTwoMaterialIds(request, token);

    const response = await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        items: [
          { materialId: mat1, consumedQty: 5, materialPrice: 10 },
          { materialId: mat2, consumedQty: 3, materialPrice: 20 }
        ]
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  test('2. 成本自动核算 - ContractColor.Cost 自动更新', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token);
    const [mat1, mat2] = await getTwoMaterialIds(request, token);

    // Cost = 5*10 + 3*20 = 50 + 60 = 110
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

    const color = await getContractColor(request, token, contractId);
    expect(color.cost).toBe(110);
  });

  test('3. 分页查询消耗记录 - GET /api/consumption/list', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);
    const mat1 = await getFirstMaterialId(request, token);

    await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { colorId, items: [{ materialId: mat1, consumedQty: 2, materialPrice: 15 }] }
    });

    const response = await request.get(`${API_BASE}/api/consumption/list?colorId=${colorId}&pn=1&ps=20`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.items).toBeInstanceOf(Array);
    expect(result.data.items.length).toBeGreaterThanOrEqual(1);

    const item = result.data.items[0];
    expect(item.colorId).toBe(colorId);
    expect(item.materialId).toBeTruthy();
    expect(item.materialName).toBeTruthy();
    expect(item.materialPrice).toBeGreaterThanOrEqual(0);
    expect(item.consumedQty).toBeGreaterThanOrEqual(0);
    expect(item.operatorName).toBeDefined();
    expect(item.createdTime).toBeTruthy();
  });

  test('4. 成本明细查询 - GET /api/consumption/cost-detail', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);
    const [mat1, mat2] = await getTwoMaterialIds(request, token);

    await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        items: [
          { materialId: mat1, consumedQty: 4, materialPrice: 10 },
          { materialId: mat2, consumedQty: 2, materialPrice: 30 }
        ]
      }
    });

    const response = await request.get(`${API_BASE}/api/consumption/cost-detail?colorId=${colorId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.colorId).toBe(colorId);
    expect(result.data.totalCost).toBe(100); // 4*10 + 2*30 = 40 + 60 = 100
    expect(result.data.items).toBeInstanceOf(Array);
    expect(result.data.items.length).toBeGreaterThanOrEqual(2);

    result.data.items.forEach((item: any) => {
      expect(item.materialName).toBeTruthy();
      expect(item.consumedQty).toBeGreaterThanOrEqual(0);
      expect(item.unitPrice).toBeGreaterThanOrEqual(0);
      expect(item.subtotal).toBeGreaterThanOrEqual(0);
    });
  });

  test('5. 修改消耗记录后自动重算成本 - PUT /api/consumption/put', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token);
    const mat1 = await getFirstMaterialId(request, token);

    // 创建：Cost = 5*10 = 50
    await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { colorId, items: [{ materialId: mat1, consumedQty: 5, materialPrice: 10 }] }
    });

    const colorBefore = await getContractColor(request, token, contractId);
    expect(colorBefore.cost).toBe(50);

    // 查找记录 ID
    const listResp = await request.get(`${API_BASE}/api/consumption/list?colorId=${colorId}&pn=1&ps=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const recordId = (await listResp.json()).data.items[0].id;

    // 修改：consumedQty=8, materialPrice=10 → Cost = 80
    await request.put(`${API_BASE}/api/consumption/put?id=${recordId}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { materialId: mat1, consumedQty: 8, materialPrice: 10 }
    });

    const colorAfter = await getContractColor(request, token, contractId);
    expect(colorAfter.cost).toBe(80);
  });

  test('6. 删除消耗记录后自动重算成本 - DELETE /api/consumption/delete', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token);
    const mat1 = await getFirstMaterialId(request, token);

    await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { colorId, items: [{ materialId: mat1, consumedQty: 10, materialPrice: 5 }] }
    });

    const colorBefore = await getContractColor(request, token, contractId);
    expect(colorBefore.cost).toBe(50);

    // 查找记录 ID
    const listResp = await request.get(`${API_BASE}/api/consumption/list?colorId=${colorId}&pn=1&ps=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const recordId = (await listResp.json()).data.items[0].id;

    // 删除
    await request.delete(`${API_BASE}/api/consumption/delete?id=${recordId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    const colorAfter = await getContractColor(request, token, contractId);
    expect(colorAfter.cost).toBe(0);
  });

  test('7. 手动重算成本 - POST /api/consumption/recalculate', async ({ request }) => {
    const token = await getAdminToken(request);
    const { contractId, colorId } = await createApprovedContract(request, token);
    const mat1 = await getFirstMaterialId(request, token);

    await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { colorId, items: [{ materialId: mat1, consumedQty: 6, materialPrice: 8 }] }
    });

    // 手动触发重算
    const response = await request.post(`${API_BASE}/api/consumption/recalculate?colorId=${colorId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);

    const color = await getContractColor(request, token, contractId);
    expect(color.cost).toBe(48); // 6*8 = 48
  });

  test('8. 未审核合同不允许录入消耗', async ({ request }) => {
    const token = await getAdminToken(request);
    const mat1 = await getFirstMaterialId(request, token);

    // 创建未审核合同
    const unique = Date.now().toString();
    const createResp = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        customerOrderNo: `CO-REJ2-${unique}`,
        orderNo: `CT-REJ2-${unique}`,
        customerName: '未审核消耗测试',
        colors: [{ name: '灰色', assessment: 'TEST', demandQty: '100', inputQty: '110' }]
      }
    });
    const contractId = (await createResp.json()).data;

    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const colorId = (await detailResp.json()).data.colors[0].id;

    // 尝试录入消耗（合同状态 0，应该失败）
    const response = await request.post(`${API_BASE}/api/consumption/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { colorId, items: [{ materialId: mat1, consumedQty: 1, materialPrice: 10 }] }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('9. 不存在的消耗记录 - 返回错误', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.delete(`${API_BASE}/api/consumption/delete?id=999999`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });
});
