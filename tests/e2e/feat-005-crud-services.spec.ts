/**
 * FEAT-005: 后端 User/Role/Permission CRUD 服务 - API 运行时验证
 * ✅ 适用于：后端 API、服务
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-005: 后端 CRUD 服务', () => {
  let adminToken: string;

  test.beforeAll(async ({ request }) => {
    // 获取管理员 token
    const loginRes = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    const loginData = await loginRes.json();
    adminToken = loginData.data.token;
  });

  // ---- User API ----
  test('1. User API - 获取用户列表', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/user/get-list`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      params: { pageNumber: 1, pageSize: 20 }
    });

    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
    expect(result.data).toHaveProperty('totalItemCount');
  });

  test('2. User API - 创建用户', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/user/post`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      },
      data: {
        username: `test_user_${Date.now()}`,
        password: 'Test@123',
        realName: '测试用户',
        department: '测试部',
        roleId: 1
      }
    });

    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  // ---- Role API ----
  test('3. Role API - 获取角色列表', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/role/get-list`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      params: { pageNumber: 1, pageSize: 20 }
    });

    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('items');
  });

  test('4. Role API - 获取所有角色（下拉）', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/role/all`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
  });

  test('5. Role API - 创建角色', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/role/post`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      },
      data: {
        name: `测试角色_${Date.now()}`,
        code: `TEST_${Date.now()}`,
        description: 'E2E 测试角色',
        permissionIds: []
      }
    });

    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
  });

  // ---- Permission API ----
  test('6. Permission API - 获取权限树', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/permission/tree`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
    // 权限树应有子节点
    if (result.data.length > 0) {
      expect(result.data[0]).toHaveProperty('children');
    }
  });

  test('7. Permission API - 获取用户权限码', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/permission/user-codes`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(Array.isArray(result.data)).toBe(true);
  });
});
