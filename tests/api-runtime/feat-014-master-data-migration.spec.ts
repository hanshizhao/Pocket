/**
 * FEAT-014: 数据库迁移 + 种子数据 - API 运行时验证
 * 验证 MasterData 迁移已应用、种子数据（系统参数 + 称量槽配置）已初始化、
 * 所有主数据 API 端点可通过 Swagger 访问
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-014: 数据库迁移 + 种子数据', () => {

  async function getAdminToken(request: any): Promise<string> {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginResponse.status()).toBe(200);
    const result = await loginResponse.json();
    return result.token;
  }

  // ===== 迁移验证 — 主数据表已创建 =====

  test('1. Material 表 — 列表接口可访问', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/material/list`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
  });

  test('2. Equipment 表 — 列表接口可访问', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/equipment/list`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
  });

  test('3. ProcessNode 表 — 列表接口可访问', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/process-node/list`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
  });

  test('4. ProcessGroup 表 — 列表接口可访问', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/process-group/list`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
  });

  // ===== 种子数据验证 — 系统参数 =====

  test('5. 系统参数种子数据 — 包含 MaxWeighingCapacity', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/system-config/parameters`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);

    const maxCapacity = result.data.find((p: any) => p.key === 'MaxWeighingCapacity');
    expect(maxCapacity).toBeDefined();
    expect(maxCapacity.value).toBe('50');
    expect(maxCapacity.description).toBe('最大称量容量(kg)');
  });

  // ===== 种子数据验证 — 称量槽配置 =====

  test('6. 称量槽种子数据 — 6 个槽位（助剂1~助剂6）', async ({ request }) => {
    const token = await getAdminToken(request);
    const response = await request.get(`${API_BASE}/api/system-config/bins`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
    expect(result.data.length).toBeGreaterThanOrEqual(6);

    // 验证 6 个默认槽位
    for (let i = 1; i <= 6; i++) {
      const bin = result.data.find((b: any) => b.binNumber === i);
      expect(bin).toBeDefined();
      expect(bin.name).toBe(`助剂${i}`);
    }
  });

  // ===== Swagger 端点验证 =====

  test('7. Swagger 文档 — 包含所有主数据 API 端点', async ({ request }) => {
    // Furion Swagger JSON spec endpoint
    const response = await request.get(`${API_BASE}/swagger/Default/swagger.json`);
    expect(response.status()).toBe(200);
    const spec = await response.json();

    // 验证主数据相关端点出现在 Swagger paths 中
    const expectedPrefixes = [
      '/api/material',
      '/api/equipment',
      '/api/process-node',
      '/api/process-group',
      '/api/system-config'
    ];
    const paths = Object.keys(spec.paths || {});
    for (const prefix of expectedPrefixes) {
      const found = paths.some(p => p.startsWith(prefix));
      expect(found).toBeTruthy();
    }
  });

  // ===== 种子数据更新验证 =====

  test('8. 系统参数 — 更新后可查询新值', async ({ request }) => {
    const token = await getAdminToken(request);

    // 获取参数列表
    const listResp = await request.get(`${API_BASE}/api/system-config/parameters`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const listResult = await listResp.json();
    const param = listResult.data.find((p: any) => p.key === 'MaxWeighingCapacity');
    expect(param).toBeDefined();

    // 更新参数值
    const updateResp = await request.put(`${API_BASE}/api/system-config/update-parameter?id=${param.id}&value=100`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(updateResp.status()).toBe(200);
    const updateResult = await updateResp.json();
    expect(updateResult.succeeded).toBe(true);

    // 验证更新后的值
    const verifyResp = await request.get(`${API_BASE}/api/system-config/parameters`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const verifyResult = await verifyResp.json();
    const updated = verifyResult.data.find((p: any) => p.key === 'MaxWeighingCapacity');
    expect(updated.value).toBe('100');

    // 恢复原始值
    await request.put(`${API_BASE}/api/system-config/update-parameter?id=${param.id}&value=50`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  });

  test('9. 称量槽配置 — 更新后可查询新名称', async ({ request }) => {
    const token = await getAdminToken(request);

    // 获取称量槽列表
    const listResp = await request.get(`${API_BASE}/api/system-config/bins`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const listResult = await listResp.json();
    const bin = listResult.data.find((b: any) => b.binNumber === 1);
    expect(bin).toBeDefined();

    // 更新槽名
    const updateResp = await request.put(`${API_BASE}/api/system-config/update-bin`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { id: bin.id, name: '测试助剂' }
    });
    expect(updateResp.status()).toBe(200);
    const updateResult = await updateResp.json();
    expect(updateResult.succeeded).toBe(true);

    // 验证更新后的值
    const verifyResp = await request.get(`${API_BASE}/api/system-config/bins`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const verifyResult = await verifyResp.json();
    const updated = verifyResult.data.find((b: any) => b.binNumber === 1);
    expect(updated.name).toBe('测试助剂');

    // 恢复原始值
    await request.put(`${API_BASE}/api/system-config/update-bin`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: { id: bin.id, name: '助剂1' }
    });
  });
});
