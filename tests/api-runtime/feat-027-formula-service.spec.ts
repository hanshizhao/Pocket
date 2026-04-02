/**
 * FEAT-027: FormulaService 处方管理 - API 运行时验证
 * 验证处方 CRUD + 用量计算 + 导入模板 + 投入生产 + 工艺执行单
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-027: FormulaService 处方管理', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  /**
   * 创建一个已审核通过的合同（状态3）并返回合同ID和色位ID
   */
  async function createApprovedContract(request: any, token: string): Promise<{ contractId: number; colorId: number }> {
    const ts = Date.now().toString();
    // 创建合同
    const createResp = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        customerOrderNo: `CO-F27-${ts}`,
        orderNo: `CT-F27-${ts}`,
        customerName: '处方测试客户',
        spec: 'T/C 65/35',
        colorLightSource: 'D65',
        colors: [
          { name: '处方测试红', assessment: 'PANTONE 185C', demandQty: '1000', inputQty: '1100', preQuotePrice: 18.5, orderPrice: 20.0 },
          { name: '处方测试蓝', assessment: 'PANTONE 2945C', demandQty: '2000', inputQty: '2200', preQuotePrice: 16.0, orderPrice: 17.5 }
        ]
      }
    });
    expect(createResp.status()).toBe(200);
    const contractId = (await createResp.json()).data;

    // 获取色位 ID
    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    const colorId = detail.data.colors[0].id;

    // 三步审核：0→1→2→3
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

  /**
   * 创建轧染处方并返回处方 ID
   */
  async function createPadDyeFormula(request: any, token: string, colorId: number): Promise<number> {
    const response = await request.post(`${API_BASE}/api/formula/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        type: 0,           // 轧染
        volume: 500,       // 毫升数
        semiContinuous: '否',
        levelingAgentTime: '10min',
        motherAlkali: 'NaOH',
        dyes: [
          { materialId: 1, concentration: 5.0 },
          { materialId: 2, concentration: 3.0 }
        ],
        auxiliaries: [
          { materialId: 3, usage: 10.0 }
        ]
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    return result.data;
  }

  test('1. 创建处方（轧染） - POST /api/formula/post', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);

    const formulaId = await createPadDyeFormula(request, token, colorId);
    expect(formulaId).toBeGreaterThan(0);
  });

  test('2. 获取处方详情 - GET /api/formula/by-id', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);
    const formulaId = await createPadDyeFormula(request, token, colorId);

    const response = await request.get(`${API_BASE}/api/formula/by-id?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.id).toBe(formulaId);
    expect(result.data.status).toBe(0);
    expect(result.data.statusText).toBe('未完成');
    expect(result.data.type).toBe(0);
    expect(result.data.typeText).toBe('轧染');
    expect(result.data.volume).toBe(500);
    // 验证染料明细（轧染用量 = 浓度 × 毫升数 / 1000）
    expect(result.data.dyes).toHaveLength(2);
    expect(result.data.dyes[0].concentration).toBe(5.0);
    expect(result.data.dyes[0].usage).toBeCloseTo(2.5, 1);  // 5.0 * 500 / 1000 = 2.5
    expect(result.data.dyes[1].concentration).toBe(3.0);
    expect(result.data.dyes[1].usage).toBeCloseTo(1.5, 1);  // 3.0 * 500 / 1000 = 1.5
    // 验证化助料明细
    expect(result.data.auxiliaries).toHaveLength(1);
    expect(result.data.auxiliaries[0].usage).toBe(10.0);
  });

  test('3. 分页查询处方 - GET /api/formula/list', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);
    await createPadDyeFormula(request, token, colorId);

    const response = await request.get(`${API_BASE}/api/formula/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.items).toBeInstanceOf(Array);
    expect(result.data.pageNumber).toBe(1);
    expect(result.data.totalItemCount).toBeGreaterThanOrEqual(1);
  });

  test('4. 按状态筛选处方 - GET /api/formula/list?status=0', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);
    await createPadDyeFormula(request, token, colorId);

    const response = await request.get(`${API_BASE}/api/formula/list?pageNumber=1&pageSize=10&status=0`, {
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

  test('5. 更新处方 - PUT /api/formula/put', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);
    const formulaId = await createPadDyeFormula(request, token, colorId);

    const response = await request.put(`${API_BASE}/api/formula/put?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        type: 1,           // 改为卷染
        volume: null,      // 卷染无毫升数
        semiContinuous: '是',
        dyes: [
          { materialId: 1, concentration: 8.0 }
        ],
        auxiliaries: [
          { materialId: 3, usage: 15.0 }
        ]
      }
    });
    expect(response.status()).toBe(200);

    // 验证更新结果
    const detailResp = await request.get(`${API_BASE}/api/formula/by-id?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.type).toBe(1);
    expect(detail.data.typeText).toBe('卷染');
    expect(detail.data.semiContinuous).toBe('是');
    // 卷染：用量 = 浓度
    expect(detail.data.dyes).toHaveLength(1);
    expect(detail.data.dyes[0].concentration).toBe(8.0);
    expect(detail.data.dyes[0].usage).toBe(8.0);
  });

  test('6. 删除处方 - DELETE /api/formula/delete', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);
    const formulaId = await createPadDyeFormula(request, token, colorId);

    const response = await request.delete(`${API_BASE}/api/formula/delete?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);

    // 验证查询不到（已软删除）
    const detailResp = await request.get(`${API_BASE}/api/formula/by-id?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const result = await detailResp.json();
    expect(result.succeeded).toBe(false);
  });

  test('7. 导入模板 - POST /api/formula/import/{sourceId}', async ({ request }) => {
    const token = await getAdminToken(request);

    // 创建源处方（需要已审核合同）
    const { contractId: c1, colorId: sourceColorId } = await createApprovedContract(request, token);
    const sourceFormulaId = await createPadDyeFormula(request, token, sourceColorId);

    // 创建目标合同和色位
    const { colorId: targetColorId } = await createApprovedContract(request, token);

    // 导入模板
    const response = await request.post(`${API_BASE}/api/formula/import/${sourceFormulaId}?targetColorId=${targetColorId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    const newFormulaId = result.data;
    expect(newFormulaId).toBeGreaterThan(0);

    // 验证导入后的处方数据
    const detailResp = await request.get(`${API_BASE}/api/formula/by-id?id=${newFormulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.colorId).toBe(targetColorId);
    expect(detail.data.type).toBe(0);  // 继承源处方类型
    expect(detail.data.volume).toBe(500);  // 继承源处方毫升数
    expect(detail.data.dyes).toHaveLength(2);
    expect(detail.data.auxiliaries).toHaveLength(1);
    // 轧染用量应自动计算
    expect(detail.data.dyes[0].originalConc).toBe(5.0);  // 记录原始浓度
  });

  test('8. 完成处方 + 投入生产 - PUT /api/formula/complete + /api/formula/use', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);
    const formulaId = await createPadDyeFormula(request, token, colorId);

    // 未完成状态不能投入生产
    const failResp = await request.put(`${API_BASE}/api/formula/use?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const failResult = await failResp.json();
    expect(failResult.succeeded).toBe(false);

    // 标记为已完成
    const completeResp = await request.put(`${API_BASE}/api/formula/complete?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(completeResp.status()).toBe(200);
    const completeResult = await completeResp.json();
    expect(completeResult.succeeded).toBe(true);

    // 验证状态已变为已完成
    const detailResp = await request.get(`${API_BASE}/api/formula/by-id?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.status).toBe(1);
    expect(detail.data.statusText).toBe('已完成');

    // 投入生产
    const useResp = await request.put(`${API_BASE}/api/formula/use?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(useResp.status()).toBe(200);
    const useResult = await useResp.json();
    expect(useResult.succeeded).toBe(true);

    // 验证状态已变为已使用
    const usedResp = await request.get(`${API_BASE}/api/formula/by-id?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const used = await usedResp.json();
    expect(used.data.status).toBe(2);
    expect(used.data.statusText).toBe('已使用');
  });

  test('9. 工艺执行单 - PUT /api/formula/execution-sheet', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);
    const formulaId = await createPadDyeFormula(request, token, colorId);

    // 未完成状态不能创建工艺执行单
    const failResp = await request.put(`${API_BASE}/api/formula/execution-sheet?formulaId=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        vacuumTemp: '120℃',
        pHValue: '6.5',
        materialQty: 100,
        combinedQty: 50,
        liquidQty: 200,
        postTreat1: '水洗',
        postTreat2: '皂洗',
        postTreat3: '烘干',
        emptyMethod: '常温空洗',
        level: '3',
        waterPressure: '2.0MPa',
        operatorName: '测试操作员'
      }
    });
    const failResult = await failResp.json();
    expect(failResult.succeeded).toBe(false);

    // 标记为已完成
    await request.put(`${API_BASE}/api/formula/complete?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    // 创建工艺执行单
    const response = await request.put(`${API_BASE}/api/formula/execution-sheet?formulaId=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        vacuumTemp: '120℃',
        pHValue: '6.5',
        materialQty: 100,
        combinedQty: 50,
        liquidQty: 200,
        postTreat1: '水洗',
        postTreat2: '皂洗',
        postTreat3: '烘干',
        emptyMethod: '常温空洗',
        level: '3',
        waterPressure: '2.0MPa',
        operatorName: '测试操作员'
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);

    // 验证工艺执行单已保存
    const detailResp = await request.get(`${API_BASE}/api/formula/by-id?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.executionSheet).not.toBeNull();
    expect(detail.data.executionSheet.vacuumTemp).toBe('120℃');
    expect(detail.data.executionSheet.phValue).toBe('6.5');
    expect(detail.data.executionSheet.operatorName).toBe('测试操作员');
  });

  test('10. 合同未审核不能创建处方', async ({ request }) => {
    const token = await getAdminToken(request);

    // 创建合同但不审核
    const ts = Date.now().toString();
    const createResp = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: `CT-NOAPPR-${ts}`,
        customerName: '未审核合同',
        colors: [{ name: '测试色', demandQty: '100', inputQty: '110' }]
      }
    });
    const contractId = (await createResp.json()).data;
    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const colorId = (await detailResp.json()).data.colors[0].id;

    // 尝试创建处方应失败
    const formulaResp = await request.post(`${API_BASE}/api/formula/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        type: 0,
        volume: 500,
        dyes: [{ materialId: 1, concentration: 5.0 }]
      }
    });
    const result = await formulaResp.json();
    expect(result.succeeded).toBe(false);
  });

  test('11. 轧染用量自动计算验证', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);

    // 轧染：浓度 × 毫升数 / 1000
    const response = await request.post(`${API_BASE}/api/formula/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        type: 0,
        volume: 1000,    // 1000ml
        dyes: [
          { materialId: 1, concentration: 10.0 }  // 用量应为 10.0 * 1000 / 1000 = 10.0
        ],
        auxiliaries: []
      }
    });
    expect(response.status()).toBe(200);
    const formulaId = (await response.json()).data;

    const detailResp = await request.get(`${API_BASE}/api/formula/by-id?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.dyes[0].usage).toBeCloseTo(10.0, 2);
  });

  test('12. 卷染用量等于浓度', async ({ request }) => {
    const token = await getAdminToken(request);
    const { colorId } = await createApprovedContract(request, token);

    // 卷染：用量 = 浓度
    const response = await request.post(`${API_BASE}/api/formula/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        colorId,
        type: 1,          // 卷染
        volume: null,
        dyes: [
          { materialId: 1, concentration: 7.5 }
        ],
        auxiliaries: []
      }
    });
    expect(response.status()).toBe(200);
    const formulaId = (await response.json()).data;

    const detailResp = await request.get(`${API_BASE}/api/formula/by-id?id=${formulaId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.dyes[0].usage).toBe(7.5);  // 卷染用量 = 浓度
  });

  test('13. 不存在的处方 - 返回错误', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/formula/by-id?id=999999`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });
});
