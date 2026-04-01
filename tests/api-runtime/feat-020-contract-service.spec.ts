/**
 * FEAT-020: Contract/ContractColor 实体+服务 - API 运行时验证
 * 验证合同 CRUD + 从报价导入 + 3步审核状态机
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-020: ContractService 合同管理', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  async function createContract(request: any, token: string, suffix?: string): Promise<number> {
    const unique = suffix ?? Date.now().toString();
    const response = await request.post(`${API_BASE}/api/contract/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        customerOrderNo: `CO-${unique}`,
        orderNo: `CT-${unique}`,
        customerName: '合同测试客户',
        deliveryDate: '2026-06-30',
        orderType: '印染订单',
        saler: '张三',
        spec: 'T/C 65/35 45x45 110x76',
        greyFabricOrigin: '江苏',
        greyFabricWeight: '200g',
        finishedWeight: '180g',
        greyInputQty: '5000',
        finishedPackageQty: '4500',
        safetyStandard: 'GB 18401-2010 B类',
        dyeingProcess: '活性染色',
        finishedWidth: '150cm',
        colorLightSource: 'D65',
        breakingStrength: '≥800N',
        tearStrength: '≥25N',
        washFastness: '≥3-4级',
        shrinkage: '≤3%',
        rubbing: '干摩≥3-4级 湿摩≥3级',
        drying: '合格',
        pHValue: '4.0-7.5',
        edgeDiff: '≤0.5级',
        packageMethod: '卷筒包装',
        paperTubeThickness: '3mm',
        tubeInnerDiameter: '50mm',
        plasticFilm: 'PE薄膜',
        packageRollQty: '800m/卷',
        markContent: '客户唛头内容',
        markAttachment: '唛头附件.pdf',
        labelInfo: '成品标签',
        cutGrade: '一等品',
        remark: 'FEAT-020 测试合同',
        colors: [
          { name: '红色', assessment: 'PANTONE 185C', demandQty: '1000', inputQty: '1100', preQuotePrice: 18.5, orderPrice: 20.0 },
          { name: '蓝色', assessment: 'PANTONE 2945C', demandQty: '2000', inputQty: '2200', preQuotePrice: 16.0, orderPrice: 17.5 }
        ]
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    return result.data;
  }

  // 需要先创建一个完成的报价单用于导入测试
  async function createCompletedOffer(request: any, token: string): Promise<number> {
    // 创建报价单
    const createResp = await request.post(`${API_BASE}/api/offer/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: `OFFER-IMP-${Date.now()}`,
        customerName: '导入测试客户',
        breadth: '150cm',
        lightSource: 'D65',
        items: [
          { colorName: '绿色', colorSpec: 'PANTONE 356C', colorQuantity: '3000', colorExample: 'SAMPLE-G' }
        ]
      }
    });
    const offerId = createResp.json().then ? (await createResp.json()).data : 0;

    // 获取 item ids
    const detailResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    const itemIds = detail.data.items.map((i: any) => i.id);

    // 化验室报价 0→1
    await request.put(`${API_BASE}/api/offer/lab-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 15.0 }] }
    });

    // 销售报价 1→2
    await request.put(`${API_BASE}/api/offer/saler-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 18.0 }] }
    });

    // 技术审核 2→3
    await request.put(`${API_BASE}/api/offer/tech-review`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, approved: true }
    });

    // 销售审核 3→4
    await request.put(`${API_BASE}/api/offer/saler-review`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, approved: true }
    });

    // 总经理审核 4→5
    await request.put(`${API_BASE}/api/offer/boss-review`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, approved: true }
    });

    return offerId;
  }

  test('1. 创建合同 - POST /api/contract/post', async ({ request }) => {
    const token = await getAdminToken(request);
    const contractId = await createContract(request, token);
    expect(contractId).toBeGreaterThan(0);
  });

  test('2. 获取合同详情 - GET /api/contract/by-id', async ({ request }) => {
    const token = await getAdminToken(request);
    const contractId = await createContract(request, token);

    const response = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.id).toBe(contractId);
    expect(result.data.status).toBe(0);
    expect(result.data.statusText).toBe('未审核');
    expect(result.data.customerName).toBe('合同测试客户');
    expect(result.data.orderType).toBe('印染订单');
    expect(result.data.spec).toBe('T/C 65/35 45x45 110x76');
    expect(result.data.saler).toBe('张三');
    expect(result.data.colors).toHaveLength(2);
    expect(result.data.colors[0].name).toBe('红色');
    expect(result.data.colors[0].orderPrice).toBe(20.0);
    expect(result.data.colors[1].name).toBe('蓝色');
    expect(result.data.colors[1].preQuotePrice).toBe(16.0);
  });

  test('3. 分页查询合同 - GET /api/contract/list', async ({ request }) => {
    const token = await getAdminToken(request);
    await createContract(request, token);

    const response = await request.get(`${API_BASE}/api/contract/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.items).toBeInstanceOf(Array);
    expect(result.data.pageNumber).toBe(1);
    expect(result.data.totalItemCount).toBeGreaterThanOrEqual(1);
  });

  test('4. 按状态筛选合同 - GET /api/contract/list?status=0', async ({ request }) => {
    const token = await getAdminToken(request);
    await createContract(request, token);

    const response = await request.get(`${API_BASE}/api/contract/list?pageNumber=1&pageSize=10&status=0`, {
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

  test('5. 关键词搜索合同 - GET /api/contract/list?keyword=测试', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/contract/list?pageNumber=1&pageSize=10&keyword=合同测试`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  test('6. 更新合同 - PUT /api/contract/put', async ({ request }) => {
    const token = await getAdminToken(request);
    const contractId = await createContract(request, token);

    const response = await request.put(`${API_BASE}/api/contract/put?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        customerOrderNo: 'CO-UPD',
        orderNo: `CT-UPD-${Date.now()}`,
        customerName: '更新后客户',
        orderType: '染色订单',
        saler: '李四',
        remark: '更新后备注',
        colors: [
          { name: '黑色', assessment: 'PANTONE Black 6C', demandQty: '500', inputQty: '550', preQuotePrice: 22.0, orderPrice: 25.0 }
        ]
      }
    });
    expect(response.status()).toBe(200);

    // 验证更新结果
    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.customerName).toBe('更新后客户');
    expect(detail.data.saler).toBe('李四');
    expect(detail.data.remark).toBe('更新后备注');
    expect(detail.data.colors).toHaveLength(1);
    expect(detail.data.colors[0].name).toBe('黑色');
  });

  test('7. 删除合同 - DELETE /api/contract/delete', async ({ request }) => {
    const token = await getAdminToken(request);
    const contractId = await createContract(request, token);

    const response = await request.delete(`${API_BASE}/api/contract/delete?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);

    // 验证查询不到（软删除）
    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const result = await detailResp.json();
    expect(result.succeeded).toBe(false);
  });

  test('8. 销售审核 - PUT /api/contract/sales-approve (0→1)', async ({ request }) => {
    const token = await getAdminToken(request);
    const contractId = await createContract(request, token);

    const response = await request.put(`${API_BASE}/api/contract/sales-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });
    expect(response.status()).toBe(200);

    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.status).toBe(1);
    expect(detail.data.statusText).toBe('销售已审核');
    expect(detail.data.salesApproveUser).toBeTruthy();
    expect(detail.data.salesApproveTime).toBeTruthy();
  });

  test('9. 总工审核 - PUT /api/contract/chief-approve (1→2)', async ({ request }) => {
    const token = await getAdminToken(request);
    const contractId = await createContract(request, token);

    // 先销售审核
    await request.put(`${API_BASE}/api/contract/sales-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });

    const response = await request.put(`${API_BASE}/api/contract/chief-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });
    expect(response.status()).toBe(200);

    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.status).toBe(2);
    expect(detail.data.statusText).toBe('总工已审核');
    expect(detail.data.chiefApproveUser).toBeTruthy();
  });

  test('10. 生产审核 - PUT /api/contract/production-approve (2→3)', async ({ request }) => {
    const token = await getAdminToken(request);
    const contractId = await createContract(request, token);

    // 推到状态 2
    await request.put(`${API_BASE}/api/contract/sales-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });
    await request.put(`${API_BASE}/api/contract/chief-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });

    const response = await request.put(`${API_BASE}/api/contract/production-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });
    expect(response.status()).toBe(200);

    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.status).toBe(3);
    expect(detail.data.statusText).toBe('生产已审核');
    expect(detail.data.productionApproveUser).toBeTruthy();
  });

  test('11. 完整审核流程 - 创建→销售审核→总工审核→生产审核', async ({ request }) => {
    const token = await getAdminToken(request);
    const contractId = await createContract(request, token);

    // 销售审核 0→1
    await request.put(`${API_BASE}/api/contract/sales-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });

    // 总工审核 1→2
    await request.put(`${API_BASE}/api/contract/chief-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });

    // 生产审核 2→3
    await request.put(`${API_BASE}/api/contract/production-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });

    // 验证最终状态
    const finalResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const finalData = await finalResp.json();
    expect(finalData.data.status).toBe(3);
    expect(finalData.data.statusText).toBe('生产已审核');
    expect(finalData.data.salesApproveTime).toBeTruthy();
    expect(finalData.data.chiefApproveTime).toBeTruthy();
    expect(finalData.data.productionApproveTime).toBeTruthy();
  });

  test('12. 从报价导入 - POST /api/contract/import-offer/{offerId}', async ({ request }) => {
    const token = await getAdminToken(request);
    const offerId = await createCompletedOffer(request, token);

    const response = await request.post(`${API_BASE}/api/contract/import-offer/${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    const contractId = result.data;
    expect(contractId).toBeGreaterThan(0);

    // 验证导入后的合同数据
    const detailResp = await request.get(`${API_BASE}/api/contract/by-id?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    expect(detail.data.status).toBe(0);
    expect(detail.data.customerName).toBe('导入测试客户');
    expect(detail.data.colorLightSource).toBe('D65');
    expect(detail.data.colors).toHaveLength(1);
    expect(detail.data.colors[0].name).toBe('绿色');
    expect(detail.data.colors[0].preQuotePrice).toBe(18.0);
  });

  test('13. 状态校验 - 不允许跳过审核步骤', async ({ request }) => {
    const token = await getAdminToken(request);
    const contractId = await createContract(request, token);

    // 在状态 0 时直接尝试总工审核（应该失败）
    const response = await request.put(`${API_BASE}/api/contract/chief-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('14. 不允许修改已审核的合同', async ({ request }) => {
    const token = await getAdminToken(request);
    const contractId = await createContract(request, token);

    // 先销售审核
    await request.put(`${API_BASE}/api/contract/sales-approve`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { contractId }
    });

    // 尝试修改已审核的合同
    const response = await request.put(`${API_BASE}/api/contract/put?id=${contractId}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: `CT-FAIL-${Date.now()}`,
        customerName: '不应成功'
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('15. 不存在的合同 - 返回错误', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/contract/by-id?id=999999`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });
});
