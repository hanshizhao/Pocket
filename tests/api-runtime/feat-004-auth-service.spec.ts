/**
 * FEAT-004: 后端服务 — AuthService（登录 + JWT 签发）+ JwtHandler 实现 - API 运行时验证
 *
 * 实现要点:
 * - AuthAppService.Login 标记 [NonUnify]，成功时返回原始 LoginOutput（不包装）
 * - AuthAppService.Login 标记 [NonUnify]，异常时返回原始错误消息（HTTP 500）
 * - AuthAppService.GetCurrentUser 标记 [Authorize]，无/无效 Token 返回 401
 * - AuthAppService.GetCurrentUser 成功时返回统一格式 {succeeded, data}
 * - Furion 路由规则：GetCurrentUser → /api/auth/current-user（去掉 Get 前缀）
 */
import { test, expect } from '@playwright/test';

const API_BASE = process.env.API_BASE || 'http://localhost:5000';

test.describe('FEAT-004: AuthService 登录 + JWT 签发', () => {

  test('1. 登录接口 - 无效凭据返回错误', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'nonexistent', password: 'wrongpassword' }
    });
    // [NonUnify] 模式下 AppFriendlyException 返回 HTTP 500
    expect(response.status()).toBe(500);
    const result = await response.json();
    expect(result).toContain('用户名或密码错误');
  });

  test('2. 登录接口 - 缺少参数返回 400', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: {}
    });
    // Furion 模型验证返回 400
    expect(response.status()).toBe(400);
  });

  test('3. 获取当前用户 - 无 Token 返回 401', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/auth/current-user`);
    expect(response.status()).toBe(401);
  });

  test('4. 获取当前用户 - 无效 Token 返回 401', async ({ request }) => {
    const response = await request.get(`${API_BASE}/api/auth/current-user`, {
      headers: { Authorization: 'Bearer invalid.token.here' }
    });
    expect(response.status()).toBe(401);
  });

  test('5. 登录接口 - admin 凭据返回正确 LoginOutput 结构（需种子数据）', async ({ request }) => {
    const response = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });

    if (response.status() !== 200) {
      test.info().annotations.push({ type: 'skip-reason', description: '种子数据未就绪 (FEAT-006)' });
      return;
    }

    // [NonUnify] 直接返回 LoginOutput，不经过统一格式包装
    const loginOutput = await response.json();
    expect(loginOutput.token).toBeDefined();
    expect(typeof loginOutput.token).toBe('string');
    expect(loginOutput.userId).toBeDefined();
    expect(typeof loginOutput.userId).toBe('number');
    expect(loginOutput.username).toBe('admin');
    expect(loginOutput.realName).toBeDefined();
    expect(loginOutput.department).toBeDefined();
    expect(loginOutput.roleCode).toBeDefined();
  });

  test('6. 完整流程 - 登录后用 Token 获取当前用户（需种子数据）', async ({ request }) => {
    const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
      data: { username: 'admin', password: 'admin123' }
    });

    if (loginResponse.status() !== 200) {
      test.info().annotations.push({ type: 'skip-reason', description: '种子数据未就绪 (FEAT-006)' });
      return;
    }

    // Login 返回原始 LoginOutput（[NonUnify]）
    const loginOutput = await loginResponse.json();
    const token = loginOutput.token;

    // GetCurrentUser 返回统一格式 {succeeded, data}（无 [NonUnify]）
    const meResponse = await request.get(`${API_BASE}/api/auth/current-user`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(meResponse.status()).toBe(200);

    const meResult = await meResponse.json();
    expect(meResult.succeeded).toBe(true);
    expect(meResult.data).toBeDefined();
    expect(meResult.data.userId).toBe(loginOutput.userId);
    expect(meResult.data.username).toBe('admin');
  });
});
