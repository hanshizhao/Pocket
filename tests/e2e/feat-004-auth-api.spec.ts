/**
 * FEAT-004: 后端 Auth API - API 运行时验证
 * ✅ 适用于：后端 API、服务
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-004: 后端 Auth API', () => {

  test('1. 登录接口 - 正确凭据', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });

    expect(response.status()).toBe(200);

    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('token');
    expect(result.data).toHaveProperty('userId');
    expect(result.data).toHaveProperty('username');
    expect(result.data).toHaveProperty('realName');
    expect(result.data).toHaveProperty('roleCode');
  });

  test('2. 登录接口 - 错误密码', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'wrongpassword' }
    });

    // 应该返回 400 业务错误
    expect(response.status()).toBe(400);
  });

  test('3. 登录接口 - 不存在的用户', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'nonexistent', password: 'password' }
    });

    expect(response.status()).toBe(400);
  });

  test('4. 获取当前用户 - 带 Token', async ({ request }) => {
    // 先登录获取 token
    const loginRes = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });
    const loginData = await loginRes.json();
    const token = loginData.data.token;

    // 使用 token 获取当前用户
    const response = await request.get(`${API_BASE}/api/auth/get-current-user`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.succeeded).toBe(true);
    expect(result.data).toHaveProperty('userId');
    expect(result.data).toHaveProperty('username');
  });

  test('5. 获取当前用户 - 无 Token', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/auth/get-current-user`);

    expect(response.status()).toBe(401);
  });
});
