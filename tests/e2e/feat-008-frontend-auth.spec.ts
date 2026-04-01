/**
 * FEAT-008: 前端认证 API + Store 对接真实后端 + 登录页面对接 - E2E 测试
 *
 * 测试范围:
 * - authModel.ts 类型定义
 * - auth.ts API (login, getCurrentUser)
 * - user store 对接真实登录 API
 * - permission store 对接真实权限 API
 * - request 拦截器正确附加 Bearer Token
 * - 登录页面调用真实 API
 */
import { test, expect } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3002';
const API_BASE = process.env.API_BASE || 'http://localhost:3000';

test.describe('FEAT-008: 前端认证 API + Store 对接', () => {

  test.describe.configure({ mode: 'serial' });

  /**
   * 登录功能测试
   */
  test.describe('登录功能', () => {
    test('1. 页面可访问 - 无报错加载', async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on('console', msg => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

      // 验证登录表单核心元素存在
      const accountInput = page.locator('input[placeholder*="admin"]').first();
      const passwordInput = page.locator('input[type="password"]').first();
      const submitButton = page.locator('button[type="submit"]').first();

      await expect(accountInput).toBeVisible({ timeout: 5000 });
      await expect(passwordInput).toBeVisible({ timeout: 5000 });
      await expect(submitButton).toBeVisible({ timeout: 5000 });

      // 检查无严重 console 错误
      const criticalErrors = consoleErrors.filter(e =>
        !e.includes('favicon') &&
        !e.includes('Warning:') &&
        !e.includes('[Vue warn]')
      );
      expect(criticalErrors).toHaveLength(0);
    });

    test('2. 登录成功 - admin/admin123', async ({ page }) => {
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

      // 填写登录表单
      await page.fill('input[placeholder*="admin"]', 'admin');
      await page.fill('input[type="password"]', 'admin123');
      await page.click('button[type="submit"]');

      // 验证跳转到首页（登录成功的核心证据）
      await page.waitForURL(/dashboard/, { timeout: 15000 });

      // 验证 localStorage 存储 token（登录成功的额外证据）
      const token = await page.evaluate(() => {
        const userData = localStorage.getItem('user');
        return userData ? JSON.parse(userData).token : null;
      });
      expect(token).toBeTruthy();
    });

    test('3. 登录失败 - 错误密码', async ({ page }) => {
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });

      // 填写错误的登录信息
      await page.fill('input[placeholder*="admin"]', 'admin');
      await page.fill('input[type="password"]', 'wrongpassword');
      await page.click('button[type="submit"]');

      // 验证未跳转（仍在登录页）
      await page.waitForTimeout(2000);
      expect(page.url()).toContain('/login');
    });

    test('4. Token 持久化 - localStorage 存储', async ({ page, context }) => {
      // 先登录
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
      await page.fill('input[placeholder*="admin"]', 'admin');
      await page.fill('input[type="password"]', 'admin123');
      await page.click('button[type="submit"]');
      await page.waitForURL(/dashboard/, { timeout: 15000 });

      // 检查 localStorage 中的 token
      const token = await page.evaluate(() => {
        return localStorage.getItem('user');
      });

      expect(token).toBeTruthy();
      const parsedToken = JSON.parse(token);
      expect(parsedToken.token).toBeTruthy();
      expect(parsedToken.token.length).toBeGreaterThan(0);
    });
  });

  /**
   * API 对接验证
   */
  test.describe('API 对接验证', () => {
    test('5. 登录 API 返回正确数据结构', async ({ request }) => {
      const response = await request.post(`${API_BASE}/api/auth/login`, {
        data: { username: 'admin', password: 'admin123' },
        headers: { 'Content-Type': 'application/json' }
      });

      // 后端 [NonUnify] 返回原始 LoginOutput
      const data = await response.json();

      // 验证响应包含必要字段
      expect(data).toHaveProperty('token');
      expect(data).toHaveProperty('userId');
      expect(data).toHaveProperty('username');
      expect(data).toHaveProperty('realName');
      expect(data).toHaveProperty('department');
      expect(data).toHaveProperty('roleCode');
      expect(typeof data.token).toBe('string');
      expect(data.token.length).toBeGreaterThan(0);
    });

    test('6. 登录 API 失败返回错误信息', async ({ request }) => {
      const response = await request.post(`${API_BASE}/api/auth/login`, {
        data: { username: 'admin', password: 'wrongpassword' },
        headers: { 'Content-Type': 'application/json' }
      });

      // 后端验证失败会抛出异常（Furion 框架返回 500）
      const status = response.status();
      expect([400, 401, 500]).toContain(status);
    });

    test('7. 权限树 API 需要认证', async ({ request }) => {
      // 不带 token 请求
      const response = await request.get(`${API_BASE}/api/permission/tree`);

      // 应该返回 401 未授权
      expect(response.status()).toBe(401);
    });

    test('8. 权限树 API 带 Token 可正常访问', async ({ request }) => {
      // 先登录获取 token
      const loginResponse = await request.post(`${API_BASE}/api/auth/login`, {
        data: { username: 'admin', password: 'admin123' },
        headers: { 'Content-Type': 'application/json' }
      });
      const loginData = await loginResponse.json();
      const token = loginData.token;

      // 带 token 请求权限树
      const response = await request.get(`${API_BASE}/api/permission/tree`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      expect(response.status()).toBe(200);
      const result = await response.json();

      // Furion 统一响应格式: { statusCode, data, succeeded }
      const treeData = result.data || result;
      expect(Array.isArray(treeData)).toBe(true);
      if (treeData.length > 0) {
        expect(treeData[0]).toHaveProperty('id');
        expect(treeData[0]).toHaveProperty('name');
        expect(treeData[0]).toHaveProperty('code');
        expect(treeData[0]).toHaveProperty('type');
      }
    });
  });

  /**
   * Store 状态验证
   */
  test.describe('Store 状态验证', () => {
    test('9. 登录后 user store 状态正确', async ({ page }) => {
      // 登录
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
      await page.fill('input[placeholder*="admin"]', 'admin');
      await page.fill('input[type="password"]', 'admin123');
      await page.click('button[type="submit"]');
      await page.waitForURL(/dashboard/, { timeout: 15000 });

      // 检查 store 状态（通过 localStorage 验证持久化）
      const storedUser = await page.evaluate(() => {
        const userData = localStorage.getItem('user');
        return userData ? JSON.parse(userData) : null;
      });

      expect(storedUser).toBeTruthy();
      expect(storedUser.token).toBeTruthy();
    });
  });
});
