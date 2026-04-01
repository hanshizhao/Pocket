/**
 * FEAT-013: ProcessService + SystemConfigService - API 运行时验证
 * 验证工艺节点、工艺路线、系统参数、称量槽配置的 API 端点
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-013: ProcessService + SystemConfigService API', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  // ===== 工艺节点 API =====

  test('1. 工艺节点 - 分页列表接口', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/process-node/list`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
    expect(result.data).toHaveProperty('pageNumber');
    expect(result.data).toHaveProperty('pageSize');
  });

  test('2. 工艺节点 - 获取全部节点', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/process-node/all`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
  });

  test('3. 工艺节点 - 创建节点', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.post(`${API_BASE}/api/process-node/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        sequence: 1,
        code: `TEST-NODE-${Date.now()}`,
        name: '测试工艺节点',
        remark: 'FEAT-013 测试',
        equipmentIds: []
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  test('4. 工艺节点 - 创建重复编码应失败', async ({ request }) => {
    const token = await getAdminToken(request);
    const code = `DUP-NODE-${Date.now()}`;
    // 第一次创建
    await request.post(`${API_BASE}/api/process-node/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { sequence: 1, code, name: '节点A', remark: '', equipmentIds: [] }
    });
    // 第二次创建同编码
    const response = await request.post(`${API_BASE}/api/process-node/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { sequence: 2, code, name: '节点B', remark: '', equipmentIds: [] }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(false);
    expect(result.errors).toContain('编码');
  });

  test('5. 工艺节点 - 更新节点', async ({ request }) => {
    const token = await getAdminToken(request);
    // 先创建
    const createResp = await request.post(`${API_BASE}/api/process-node/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { sequence: 1, code: `UPD-NODE-${Date.now()}`, name: '更新前', remark: '', equipmentIds: [] }
    });
    expect(createResp.status()).toBe(200);

    // 从列表获取节点 ID
    const listResp = await request.get(`${API_BASE}/api/process-node/list?PageSize=1`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const listData = await listResp.json();
    const nodeId = listData.data.items[0]?.id;
    if (!nodeId) return;

    // 更新
    const updateResp = await request.put(`${API_BASE}/api/process-node/put`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { id: nodeId, sequence: 10, code: `UPD-NODE-${Date.now()}-v2`, name: '更新后', remark: '已更新', equipmentIds: [] }
    });
    expect(updateResp.status()).toBe(200);
    const updateResult = await updateResp.json();
    expect(updateResult.succeeded).toBe(true);
  });

  test('6. 工艺节点 - 删除节点', async ({ request }) => {
    const token = await getAdminToken(request);
    // 创建后删除
    const code = `DEL-NODE-${Date.now()}`;
    await request.post(`${API_BASE}/api/process-node/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { sequence: 1, code, name: '待删除', remark: '', equipmentIds: [] }
    });

    const listResp = await request.get(`${API_BASE}/api/process-node/list?Keyword=DEL-NODE`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const listData = await listResp.json();
    const nodeId = listData.data.items[0]?.id;
    if (!nodeId) return;

    const deleteResp = await request.delete(`${API_BASE}/api/process-node/delete?id=${nodeId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(deleteResp.status()).toBe(200);
  });

  // ===== 工艺路线 API =====

  test('7. 工艺路线 - 分页列表接口', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/process-group/list`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  test('8. 工艺路线 - 创建路线', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.post(`${API_BASE}/api/process-group/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: {
        code: `TEST-GROUP-${Date.now()}`,
        name: '测试工艺路线',
        remark: 'FEAT-013 测试',
        nodeMappings: []
      }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  test('9. 工艺路线 - 获取路线详情', async ({ request }) => {
    const token = await getAdminToken(request);
    // 创建路线
    const code = `DETAIL-GROUP-${Date.now()}`;
    await request.post(`${API_BASE}/api/process-group/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { code, name: '详情测试路线', remark: '', nodeMappings: [] }
    });

    const listResp = await request.get(`${API_BASE}/api/process-group/list?Keyword=DETAIL-GROUP`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const listData = await listResp.json();
    const groupId = listData.data.items[0]?.id;
    if (!groupId) return;

    const detailResp = await request.get(`${API_BASE}/api/process-group/by-id?id=${groupId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(detailResp.status()).toBe(200);
    const detail = await detailResp.json();
    expect(detail.succeeded).toBe(true);
    expect(detail.data).toHaveProperty('id');
    expect(detail.data).toHaveProperty('code');
    expect(detail.data).toHaveProperty('name');
    expect(detail.data).toHaveProperty('nodes');
    expect(Array.isArray(detail.data.nodes)).toBe(true);
  });

  test('10. 工艺路线 - 更新路线', async ({ request }) => {
    const token = await getAdminToken(request);
    // 创建路线
    await request.post(`${API_BASE}/api/process-group/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { code: `UPD-GROUP-${Date.now()}`, name: '更新前路线', remark: '', nodeMappings: [] }
    });

    const listResp = await request.get(`${API_BASE}/api/process-group/list?Keyword=UPD-GROUP`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const listData = await listResp.json();
    const groupId = listData.data.items[0]?.id;
    if (!groupId) return;

    const updateResp = await request.put(`${API_BASE}/api/process-group/put`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { id: groupId, code: `UPD-GROUP-${Date.now()}-v2`, name: '更新后路线', remark: '已更新', nodeMappings: [] }
    });
    expect(updateResp.status()).toBe(200);
  });

  test('11. 工艺路线 - 删除路线', async ({ request }) => {
    const token = await getAdminToken(request);
    const code = `DEL-GROUP-${Date.now()}`;
    await request.post(`${API_BASE}/api/process-group/post`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { code, name: '待删除路线', remark: '', nodeMappings: [] }
    });

    const listResp = await request.get(`${API_BASE}/api/process-group/list?Keyword=DEL-GROUP`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const listData = await listResp.json();
    const groupId = listData.data.items[0]?.id;
    if (!groupId) return;

    const deleteResp = await request.delete(`${API_BASE}/api/process-group/delete?id=${groupId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(deleteResp.status()).toBe(200);
  });

  // ===== 系统配置 API =====

  test('12. 系统参数 - 获取全部参数', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/system-config/parameters`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
  });

  test('13. 称量槽配置 - 获取全部配置', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/system-config/bins`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
  });
});
