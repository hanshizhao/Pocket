/**
 * FEAT-019: OfferService 6步审批状态机 - API 运行时验证
 * 验证报价单 CRUD + 完整审批流程（6步状态机 + 退审）
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-019: OfferService 审批状态机', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  async function createOffer(request: any, token: string): Promise<number> {
    const response = await request.post(`${API_BASE}/api/offer/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        orderNo: `OFFER-${Date.now()}`,
        customerName: '测试客户',
        breadth: '150cm',
        lightSource: 'D65',
        remark: 'FEAT-019 测试报价单',
        items: [
          { colorName: '红色', colorSpec: 'PANTONE 185C', colorQuantity: '1000', colorExample: 'SAMPLE-001' },
          { colorName: '蓝色', colorSpec: 'PANTONE 2945C', colorQuantity: '2000', colorExample: 'SAMPLE-002' }
        ]
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    return result.data;
  }

  test('1. 创建报价单 - POST /api/offer/post', async ({ request }) => {
    const token = await getAdminToken(request);
    const offerId = await createOffer(request, token);
    expect(offerId).toBeGreaterThan(0);
  });

  test('2. 获取报价单详情 - GET /api/offer/by-id', async ({ request }) => {
    const token = await getAdminToken(request);
    const offerId = await createOffer(request, token);

    const response = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.id).toBe(offerId);
    expect(result.data.status).toBe(0);
    expect(result.data.statusText).toBe('待化验室报价');
    expect(result.data.items).toHaveLength(2);
    expect(result.data.items[0].colorName).toBe('红色');
    expect(result.data.items[1].colorName).toBe('蓝色');
  });

  test('3. 分页查询报价单 - GET /api/offer/list', async ({ request }) => {
    const token = await getAdminToken(request);
    await createOffer(request, token);

    const response = await request.get(`${API_BASE}/api/offer/list?pageNumber=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data.items).toBeInstanceOf(Array);
    expect(result.data.pageNumber).toBe(1);
    expect(result.data.totalItemCount).toBeGreaterThanOrEqual(1);
  });

  test('4. 按状态筛选报价单 - GET /api/offer/list?status=0', async ({ request }) => {
    const token = await getAdminToken(request);
    await createOffer(request, token);

    const response = await request.get(`${API_BASE}/api/offer/list?pageNumber=1&pageSize=10&status=0`, {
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

  test('5. 关键词搜索报价单 - GET /api/offer/list?keyword=测试', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/offer/list?pageNumber=1&pageSize=10&keyword=测试客户`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  test('6. 化验室报价 - PUT /api/offer/lab-price (0→1)', async ({ request }) => {
    const token = await getAdminToken(request);
    const offerId = await createOffer(request, token);

    // 先获取详情拿到 item ids
    const detailResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    const itemIds = detail.data.items.map((i: any) => i.id);

    const response = await request.put(`${API_BASE}/api/offer/lab-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        offerId,
        items: [
          { itemId: itemIds[0], price: 15.5 },
          { itemId: itemIds[1], price: 20.0 }
        ]
      }
    });
    expect(response.status()).toBe(200);

    // 验证状态变为 1
    const updated = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const updatedData = await updated.json();
    expect(updatedData.data.status).toBe(1);
    expect(updatedData.data.statusText).toBe('待销售报价');
    expect(updatedData.data.items[0].labPrice).toBe(15.5);
  });

  test('7. 销售报价 - PUT /api/offer/saler-price (1→2)', async ({ request }) => {
    const token = await getAdminToken(request);
    const offerId = await createOffer(request, token);

    // 获取 item ids
    const detailResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    const itemIds = detail.data.items.map((i: any) => i.id);

    // 先做化验室报价
    await request.put(`${API_BASE}/api/offer/lab-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 15.5 }, { itemId: itemIds[1], price: 20.0 }] }
    });

    // 销售报价
    const response = await request.put(`${API_BASE}/api/offer/saler-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 18.0 }, { itemId: itemIds[1], price: 22.0 }] }
    });
    expect(response.status()).toBe(200);

    // 验证状态变为 2
    const updated = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const updatedData = await updated.json();
    expect(updatedData.data.status).toBe(2);
    expect(updatedData.data.statusText).toBe('待技术审核');
    expect(updatedData.data.items[0].salerPrice).toBe(18.0);
  });

  test('8. 完整审批流程 - 创建→化验室报价→销售报价→技术审核→销售审核→总经理审核→完成', async ({ request }) => {
    const token = await getAdminToken(request);
    const offerId = await createOffer(request, token);

    // 获取 item ids
    const detailResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    const itemIds = detail.data.items.map((i: any) => i.id);

    // 化验室报价 0→1
    await request.put(`${API_BASE}/api/offer/lab-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 15.5 }, { itemId: itemIds[1], price: 20.0 }] }
    });

    // 销售报价 1→2
    await request.put(`${API_BASE}/api/offer/saler-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 18.0 }, { itemId: itemIds[1], price: 22.0 }] }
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

    // 验证最终状态
    const finalResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const finalData = await finalResp.json();
    expect(finalData.data.status).toBe(5);
    expect(finalData.data.statusText).toBe('已完成');
  });

  test('9. 技术退审 - 退审回退 + Comment 记录 (2→0)', async ({ request }) => {
    const token = await getAdminToken(request);
    const offerId = await createOffer(request, token);

    // 获取 item ids
    const detailResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    const itemIds = detail.data.items.map((i: any) => i.id);

    // 推到状态 2
    await request.put(`${API_BASE}/api/offer/lab-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 15.5 }, { itemId: itemIds[1], price: 20.0 }] }
    });
    await request.put(`${API_BASE}/api/offer/saler-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 18.0 }, { itemId: itemIds[1], price: 22.0 }] }
    });

    // 技术退审
    const response = await request.put(`${API_BASE}/api/offer/tech-review`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, approved: false, comment: '颜色不符合要求，请重新化验室报价' }
    });
    expect(response.status()).toBe(200);

    // 验证状态回退到 0
    const updated = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const updatedData = await updated.json();
    expect(updatedData.data.status).toBe(0);
    expect(updatedData.data.comments).toHaveLength(1);
    expect(updatedData.data.comments[0].type).toBe(0);
    expect(updatedData.data.comments[0].typeText).toBe('技术退审');
    expect(updatedData.data.comments[0].content).toBe('颜色不符合要求，请重新化验室报价');
  });

  test('10. 销售退审 - 退审回退 (3→1)', async ({ request }) => {
    const token = await getAdminToken(request);
    const offerId = await createOffer(request, token);

    // 获取 item ids
    const detailResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    const itemIds = detail.data.items.map((i: any) => i.id);

    // 推到状态 3
    await request.put(`${API_BASE}/api/offer/lab-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 15.5 }, { itemId: itemIds[1], price: 20.0 }] }
    });
    await request.put(`${API_BASE}/api/offer/saler-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 18.0 }, { itemId: itemIds[1], price: 22.0 }] }
    });
    await request.put(`${API_BASE}/api/offer/tech-review`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, approved: true }
    });

    // 销售退审
    const response = await request.put(`${API_BASE}/api/offer/saler-review`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, approved: false, comment: '价格偏低，请重新报价' }
    });
    expect(response.status()).toBe(200);

    const updated = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const updatedData = await updated.json();
    expect(updatedData.data.status).toBe(1);
    expect(updatedData.data.comments.some((c: any) => c.type === 1)).toBe(true);
  });

  test('11. 总经理退审 - 退审回退 (4→3)', async ({ request }) => {
    const token = await getAdminToken(request);
    const offerId = await createOffer(request, token);

    // 获取 item ids
    const detailResp = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const detail = await detailResp.json();
    const itemIds = detail.data.items.map((i: any) => i.id);

    // 推到状态 4
    await request.put(`${API_BASE}/api/offer/lab-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 15.5 }, { itemId: itemIds[1], price: 20.0 }] }
    });
    await request.put(`${API_BASE}/api/offer/saler-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [{ itemId: itemIds[0], price: 18.0 }, { itemId: itemIds[1], price: 22.0 }] }
    });
    await request.put(`${API_BASE}/api/offer/tech-review`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, approved: true }
    });
    await request.put(`${API_BASE}/api/offer/saler-review`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, approved: true }
    });

    // 总经理退审
    const response = await request.put(`${API_BASE}/api/offer/boss-review`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, approved: false, comment: '利润率不足，需要重新审核' }
    });
    expect(response.status()).toBe(200);

    const updated = await request.get(`${API_BASE}/api/offer/by-id?id=${offerId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const updatedData = await updated.json();
    expect(updatedData.data.status).toBe(3);
    expect(updatedData.data.comments.some((c: any) => c.type === 2)).toBe(true);
  });

  test('12. 状态校验 - 不允许跳过步骤', async ({ request }) => {
    const token = await getAdminToken(request);
    const offerId = await createOffer(request, token);

    // 在状态 0 时直接尝试销售报价（应该失败）
    const response = await request.put(`${API_BASE}/api/offer/saler-price`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { offerId, items: [] }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });

  test('13. 不存在的报价单 - 返回错误', async ({ request }) => {
    const token = await getAdminToken(request);

    const response = await request.get(`${API_BASE}/api/offer/by-id?id=999999`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
  });
});
