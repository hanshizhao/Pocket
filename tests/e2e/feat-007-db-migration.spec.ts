/**
 * FEAT-007: 后端数据库迁移 + Swagger 验证 - API 运行时验证
 * ✅ 适用于：后端 API 启动验证
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-007: 数据库迁移 + Swagger 验证', () => {

  test('1. Swagger 文档可访问', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api`);

    expect(response.status()).toBe(200);
  });

  test('2. Auth API 路由存在', async ({ request }) => {
    // 验证 login 接口可访问（POST 请求不带 body 应返回 400 而非 404）
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: {}
    });

    expect(response.status()).not.toBe(404);
  });

  test('3. User API 路由存在', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/user/get-list`);

    // 401 (未授权) 说明路由存在，404 说明路由不存在
    expect(response.status()).not.toBe(404);
  });

  test('4. Role API 路由存在', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/role/get-list`);

    expect(response.status()).not.toBe(404);
  });

  test('5. Permission API 路由存在', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/permission/tree`);

    expect(response.status()).not.toBe(404);
  });

  test('6. 登录 + 获取数据完整流程', async ({ request }) => {
    // 登录
    const loginRes = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    expect(loginRes.status()).toBe(200);
    const { data } = await loginRes.json();
    expect(data.token).toBeTruthy();

    // 使用 token 获取用户列表
    const userRes = await request.get(`${API_BASE}/api/user/get-list`, {
      headers: { Authorization: `Bearer ${data.token}` },
      params: { pageNumber: 1, pageSize: 10 }
    });
    expect(userRes.status()).toBe(200);

    // 使用 token 获取角色列表
    const roleRes = await request.get(`${API_BASE}/api/role/get-list`, {
      headers: { Authorization: `Bearer ${data.token}` },
      params: { pageNumber: 1, pageSize: 10 }
    });
    expect(roleRes.status()).toBe(200);

    // 使用 token 获取权限树
    const permRes = await request.get(`${API_BASE}/api/permission/tree`, {
      headers: { Authorization: `Bearer ${data.token}` }
    });
    expect(permRes.status()).toBe(200);
    const permData = await permRes.json();
    expect(permData.data.length).toBeGreaterThan(0);
  });
});
