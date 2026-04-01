/**
 * FEAT-012: MaterialService / EquipmentService CRUD - API 运行时验证
 * 测试类型: api_runtime
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-012: 物料 + 设备 CRUD API', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  // ─── 物料 API ───

  test('1. 物料 - 分页列表接口', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/material/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { PageNumber: 1, PageSize: 10 }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
    expect(result.data).toHaveProperty('pageNumber');
    expect(result.data).toHaveProperty('pageSize');
  });

  test('2. 物料 - 获取全部（不分页）', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/material/all`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
  });

  test('3. 物料 - 新增 + 查询 + 编辑 + 删除 完整流程', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // 新增物料
    const code = `TEST-M-${Date.now()}`;
    const createResp = await request.post(`${API_BASE}/api/material/post`, {
      headers,
      data: {
        type: 1,
        code: code,
        name: '测试染料',
        origin: '测试产地',
        brand: '测试品牌',
        unit: 'kg',
        unitPrice: 100.50,
        remark: 'FEAT-012 测试'
      }
    });
    expect(createResp.status()).toBe(200);
    const createResult = await createResp.json();
    expect(createResult.succeeded).toBe(true);

    // 按 ID 查询
    const listResp = await request.get(`${API_BASE}/api/material/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { PageNumber: 1, PageSize: 1, Keyword: code }
    });
    const listResult = await listResp.json();
    expect(listResult.succeeded).toBe(true);
    expect(listResult.data.items.length).toBeGreaterThanOrEqual(1);
    const materialId = listResult.data.items[0].id;

    // getById
    const getResp = await request.get(`${API_BASE}/api/material/by-id`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: materialId }
    });
    expect(getResp.status()).toBe(200);
    const getResult = await getResp.json();
    expect(getResult.succeeded).toBe(true);
    expect(getResult.data.code).toBe(code);
    expect(getResult.data.type).toBe(1);
    expect(getResult.data.name).toBe('测试染料');

    // 编辑物料
    const updateResp = await request.put(`${API_BASE}/api/material/put`, {
      headers,
      data: {
        id: materialId,
        type: 2,
        code: code,
        name: '测试助剂-已编辑',
        origin: '编辑产地',
        brand: '编辑品牌',
        unit: 'L',
        unitPrice: 200.00,
        remark: 'FEAT-012 编辑测试'
      }
    });
    expect(updateResp.status()).toBe(200);
    const updateResult = await updateResp.json();
    expect(updateResult.succeeded).toBe(true);

    // 验证编辑结果
    const getAfterUpdate = await request.get(`${API_BASE}/api/material/by-id`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: materialId }
    });
    const updatedData = await getAfterUpdate.json();
    expect(updatedData.data.name).toBe('测试助剂-已编辑');
    expect(updatedData.data.type).toBe(2);

    // 删除物料（软删除）
    const deleteResp = await request.delete(`${API_BASE}/api/material/delete`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: materialId }
    });
    expect(deleteResp.status()).toBe(200);
    const deleteResult = await deleteResp.json();
    expect(deleteResult.succeeded).toBe(true);
  });

  test('4. 物料 - 类型筛选', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/material/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { PageNumber: 1, PageSize: 10, Type: 1 }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  test('5. 物料 - 编码唯一校验', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    const code = `DUP-M-${Date.now()}`;
    // 第一次创建
    await request.post(`${API_BASE}/api/material/post`, {
      headers,
      data: { type: 1, code, name: '唯一校验测试', unit: 'kg', unitPrice: 0 }
    });

    // 第二次创建同编码 → 应失败
    const dupResp = await request.post(`${API_BASE}/api/material/post`, {
      headers,
      data: { type: 1, code, name: '重复编码', unit: 'kg', unitPrice: 0 }
    });
    const dupResult = await dupResp.json();
    expect(dupResult.succeeded).toBe(false);

    // 清理
    const listResp = await request.get(`${API_BASE}/api/material/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { Keyword: code }
    });
    const listData = await listResp.json();
    if (listData.data.items.length > 0) {
      await request.delete(`${API_BASE}/api/material/delete`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { id: listData.data.items[0].id }
      });
    }
  });

  // ─── 设备 API ───

  test('6. 设备 - 分页列表接口', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/equipment/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { PageNumber: 1, PageSize: 10 }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  test('7. 设备 - 获取全部（不分页）', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/equipment/all`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
  });

  test('8. 设备 - 新增 + 查询 + 编辑 + 删除 完整流程', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // 新增设备
    const code = `EQ-${Date.now()}`;
    const createResp = await request.post(`${API_BASE}/api/equipment/post`, {
      headers,
      data: {
        code: code,
        name: `测试设备-${code}`,
        remark: 'FEAT-012 测试'
      }
    });
    expect(createResp.status()).toBe(200);
    const createResult = await createResp.json();
    expect(createResult.succeeded).toBe(true);

    // 按 ID 查询
    const listResp = await request.get(`${API_BASE}/api/equipment/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { PageNumber: 1, PageSize: 1, Keyword: code }
    });
    const listResult = await listResp.json();
    expect(listResult.data.items.length).toBeGreaterThanOrEqual(1);
    const equipId = listResult.data.items[0].id;

    // getById
    const getResp = await request.get(`${API_BASE}/api/equipment/by-id`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: equipId }
    });
    expect(getResp.status()).toBe(200);
    const getResult = await getResp.json();
    expect(getResult.succeeded).toBe(true);
    expect(getResult.data.code).toBe(code);

    // 编辑设备
    const updateResp = await request.put(`${API_BASE}/api/equipment/put`, {
      headers,
      data: {
        id: equipId,
        code: code,
        name: `测试设备-已编辑`,
        remark: 'FEAT-012 编辑'
      }
    });
    expect(updateResp.status()).toBe(200);

    // 验证编辑
    const getAfterUpdate = await request.get(`${API_BASE}/api/equipment/by-id`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: equipId }
    });
    const updatedData = await getAfterUpdate.json();
    expect(updatedData.data.name).toBe('测试设备-已编辑');

    // 删除设备
    const deleteResp = await request.delete(`${API_BASE}/api/equipment/delete`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { id: equipId }
    });
    expect(deleteResp.status()).toBe(200);
    expect((await deleteResp.json()).succeeded).toBe(true);
  });

  test('9. 设备 - 编码和名称唯一校验', async ({ request }) => {
    const token = await getAdminToken(request);
    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    const code = `DUP-EQ-${Date.now()}`;
    const name = `唯一设备-${Date.now()}`;
    // 第一次创建
    await request.post(`${API_BASE}/api/equipment/post`, {
      headers,
      data: { code, name, remark: '' }
    });

    // 重复编码
    const dupCodeResp = await request.post(`${API_BASE}/api/equipment/post`, {
      headers,
      data: { code, name: `其他名称-${Date.now()}`, remark: '' }
    });
    expect((await dupCodeResp.json()).succeeded).toBe(false);

    // 重复名称
    const dupNameResp = await request.post(`${API_BASE}/api/equipment/post`, {
      headers,
      data: { code: `OTHER-${Date.now()}`, name, remark: '' }
    });
    expect((await dupNameResp.json()).succeeded).toBe(false);

    // 清理
    const listResp = await request.get(`${API_BASE}/api/equipment/list`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { Keyword: code }
    });
    const listData = await listResp.json();
    if (listData.data.items.length > 0) {
      await request.delete(`${API_BASE}/api/equipment/delete`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { id: listData.data.items[0].id }
      });
    }
  });

  test('10. 未认证请求被拒绝', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/material/list`);
    expect(response.status()).toBe(401);

    const response2 = await request.get(`${API_BASE}/api/equipment/list`);
    expect(response2.status()).toBe(401);
  });
});
